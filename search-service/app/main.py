import asyncio
import logging
import re
import time
import uuid
from collections.abc import Callable, Coroutine
from contextlib import asynccontextmanager, suppress
from typing import Protocol

import numpy as np
from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, PlainTextResponse

from app import auth, logs
from app.config import Settings
from app.store import Match

REQUEST_ID_HEADER = "X-Request-ID"
_REQUEST_ID_RE = re.compile(r"^[A-Za-z0-9._-]{1,64}$")

log = logging.getLogger(logs.SERVICE)


class Encoder(Protocol):
    def encode(self, text: str) -> np.ndarray: ...


class Searcher(Protocol):
    def search(self, query: np.ndarray, limit: int, min_margin: float) -> list[Match]: ...
    def close(self) -> None: ...


def error(status: int, msg: str, headers: dict[str, str] | None = None) -> JSONResponse:
    return JSONResponse({"error": msg}, status_code=status, headers=headers)


def create_app(
    settings: Settings,
    make_encoder: Callable[[], Encoder],
    make_store: Callable[[], Searcher],
    run_indexer: Callable[[Searcher], Coroutine] | None = None,
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        started = time.perf_counter()
        app.state.encoder = make_encoder()
        app.state.store = make_store()
        log.info("ready", extra={"fields": {
            "model": settings.text_model,
            "startup_ms": round((time.perf_counter() - started) * 1000),
        }})
        indexer = asyncio.create_task(run_indexer(app.state.store)) if run_indexer else None
        yield
        if indexer:
            indexer.cancel()
            with suppress(asyncio.CancelledError):
                await indexer
        app.state.store.close()

    app = FastAPI(title="search-service", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.exception_handler(RequestValidationError)
    async def bad_request(request: Request, exc: RequestValidationError):
        first = exc.errors()[0] if exc.errors() else {}
        field = ".".join(str(p) for p in first.get("loc", ())[1:]) or "request"
        return error(400, f"invalid {field}")

    @app.middleware("http")
    async def observe(request: Request, call_next):
        started = time.perf_counter()
        incoming = request.headers.get(REQUEST_ID_HEADER, "")
        request_id = incoming if _REQUEST_ID_RE.match(incoming) else uuid.uuid4().hex
        request.state.request_id = request_id

        token = auth.bearer_token(request.headers.get("Authorization"))
        request.state.user_id = ""
        if token is not None:
            try:
                request.state.user_id = auth.verify(token, settings.jwt_secret)
            except auth.InvalidToken as e:
                response = error(401, str(e), {"WWW-Authenticate": 'Bearer realm="goghi"'})
                return _finish(request, response, request_id, started)

        try:
            response = await call_next(request)
        except Exception:
            log.exception("unhandled error", extra={"fields": {"request_id": request_id}})
            response = error(500, "internal error")
        return _finish(request, response, request_id, started)

    @app.get("/health", response_class=PlainTextResponse)
    def health() -> str:
        return "Search Service is up!"

    @app.get("/search")
    async def search(request: Request, q: str = "", limit: int = settings.max_results):
        q = q.strip()
        if not q:
            return error(400, "q is required")
        if len(q) > settings.max_query_len:
            return error(400, f"q must be at most {settings.max_query_len} characters")
        if not 1 <= limit <= settings.max_results:
            return error(400, f"limit must be between 1 and {settings.max_results}")

        vec = await run_in_threadpool(request.app.state.encoder.encode, q)
        matches = await run_in_threadpool(request.app.state.store.search, vec, limit, settings.min_margin)
        return {"results": [
            {"post_id": m.post_id, "image_id": m.image_id, "score": round(m.score, 4)}
            for m in matches
        ]}

    return app


def _finish(request: Request, response, request_id: str, started: float):
    response.headers[REQUEST_ID_HEADER] = request_id
    path = request.url.path
    if path not in ("/health", "/metrics"):
        status = response.status_code
        level = logging.ERROR if status >= 500 else logging.WARNING if status >= 400 else logging.INFO
        log.log(level, "request", extra={"fields": {
            "request_id": request_id,
            "method": request.method,
            "path": path,
            "status": status,
            "duration_ms": round((time.perf_counter() - started) * 1000, 3),
            "remote_ip": request.client.host if request.client else "",
            "user_agent": request.headers.get("User-Agent", ""),
        }})
    return response


def build() -> FastAPI:
    """Entry point for uvicorn: `uvicorn app.main:build --factory`."""
    logs.setup()
    settings = Settings.from_env()

    from app.encoder import TextEncoder
    from app.store import Store

    run_indexer = None
    if settings.nats_url and settings.image_base_url:
        from app import indexer
        from app.config import IMAGE_MODEL
        from app.images import ImageEncoder

        def run_indexer(store: Store):
            return indexer.run(
                settings.nats_url,
                indexer.Indexer(store, settings.image_base_url, lambda: ImageEncoder(IMAGE_MODEL)),
            )
    else:
        log.warning("NATS_URL or R2_PUBLIC_URL not set: new images will not be indexed")

    return create_app(
        settings,
        make_encoder=lambda: TextEncoder(settings.text_model),
        make_store=lambda: Store(settings.database_url),
        run_indexer=run_indexer,
    )
