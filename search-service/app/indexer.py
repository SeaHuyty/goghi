import asyncio
import json
import logging
from collections.abc import Callable
from contextlib import suppress
from typing import Any, Protocol

import nats
import nats.errors
import numpy as np
from nats.js.api import AckPolicy, ConsumerConfig

from app import logs
from app.images import BadImage, ImageEncoder, fetch

STREAM = "GOGHI_EVENTS"
SUBJECT = "events.image.added"
DURABLE = "search-service"
RETRY_SECONDS = 10

log = logging.getLogger(logs.SERVICE)


class ImageStore(Protocol):
    def has(self, image_id: str) -> bool: ...
    def add(self, image_id: str, post_id: str, embedding: np.ndarray) -> None: ...


class BadEvent(Exception):
    pass


class Indexer:
    """Embeds images and stores the vectors. The model loads on first use."""

    def __init__(
        self,
        store: ImageStore,
        base_url: str,
        make_encoder: Callable[[], ImageEncoder],
        fetch_image: Callable[[str, str], Any] = fetch,
    ):
        self._store = store
        self._base_url = base_url
        self._make_encoder = make_encoder
        self._fetch = fetch_image
        self._encoder: ImageEncoder | None = None

    def index(self, image_id: str, post_id: str, url: str) -> bool:
        """Returns False when the image was already indexed or can't be."""
        if self._store.has(image_id):
            return False
        try:
            img = self._fetch(url, self._base_url)
        except BadImage as e:
            log.warning("image skipped", extra={"fields": {"image_id": image_id, "reason": str(e)}})
            return False
        if self._encoder is None:
            self._encoder = self._make_encoder()
        self._store.add(image_id, post_id, self._encoder.encode(img))
        log.info("image indexed", extra={"fields": {"image_id": image_id, "post_id": post_id}})
        return True

    def handle(self, data: bytes) -> None:
        """Indexes every image of one image.added event. Raises BadEvent if it is malformed."""
        try:
            event = json.loads(data)
            post_id = event["post_id"]
            images = [(i["id"], i["url"]) for i in event["images"]]
        except (KeyError, TypeError, ValueError) as e:
            raise BadEvent("malformed event") from e
        for image_id, url in images:
            self.index(image_id, post_id, url)


async def handle_message(indexer: Indexer, msg) -> None:
    try:
        await asyncio.to_thread(indexer.handle, msg.data)
    except BadEvent:
        log.exception("dropping malformed event")
        await msg.term()
    except Exception:
        log.exception("indexing failed, will retry")
        await msg.nak(delay=RETRY_SECONDS)
    else:
        await msg.ack()


async def _consume(nats_url: str, indexer: Indexer) -> None:
    nc = await nats.connect(nats_url, name=DURABLE, max_reconnect_attempts=-1)
    try:
        sub = await nc.jetstream().pull_subscribe(
            SUBJECT,
            durable=DURABLE,
            stream=STREAM,
            config=ConsumerConfig(ack_policy=AckPolicy.EXPLICIT, ack_wait=300, max_deliver=10),
        )
        log.info("consuming events", extra={"fields": {"subject": SUBJECT}})
        while True:
            try:
                msgs = await sub.fetch(1, timeout=30)
            except (TimeoutError, nats.errors.TimeoutError):
                continue
            for msg in msgs:
                await handle_message(indexer, msg)
    finally:
        with suppress(Exception):
            await nc.close()


async def run(nats_url: str, indexer: Indexer) -> None:
    """Consumes until cancelled. Search keeps working while NATS is down."""
    while True:
        try:
            await _consume(nats_url, indexer)
        except Exception as e:
            # The error text could hold the URL, which carries the token.
            log.error("event consumer stopped, will retry", extra={"fields": {"reason": type(e).__name__}})
        await asyncio.sleep(RETRY_SECONDS)
