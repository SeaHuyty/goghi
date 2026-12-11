import time

import jwt
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.store import Match

SECRET = "test-secret-that-is-at-least-32-bytes-long"
SETTINGS = Settings(database_url="postgres://unused", jwt_secret=SECRET)


class FakeEncoder:
    def __init__(self):
        self.calls: list[str] = []

    def encode(self, text: str) -> np.ndarray:
        self.calls.append(text)
        return np.ones(512, dtype=np.float32) / np.sqrt(512)


class FakeStore:
    def __init__(self):
        self.calls: list[tuple] = []
        self.closed = False

    def search(self, query, limit, min_margin):
        self.calls.append((query.shape, limit, min_margin))
        return [Match("img-1", "post-1", 0.31234), Match("img-2", "post-1", 0.29)][:limit]

    def close(self):
        self.closed = True


@pytest.fixture
def fakes():
    encoder, store = FakeEncoder(), FakeStore()
    app = create_app(SETTINGS, lambda: encoder, lambda: store)
    with TestClient(app) as client:
        yield client, encoder, store
    assert store.closed


def token():
    now = int(time.time())
    return jwt.encode({"sub": "user-1", "iss": "goghi-auth", "iat": now, "exp": now + 60}, SECRET, algorithm="HS256")


def test_health(fakes):
    client, _, _ = fakes
    r = client.get("/health")
    assert r.status_code == 200
    assert r.headers["X-Request-ID"]


def test_search_returns_ranked_ids(fakes):
    client, encoder, store = fakes
    r = client.get("/search", params={"q": "  beach sunset  "})
    assert r.status_code == 200
    assert r.json() == {"results": [
        {"post_id": "post-1", "image_id": "img-1", "score": 0.3123},
        {"post_id": "post-1", "image_id": "img-2", "score": 0.29},
    ]}
    assert encoder.calls == ["beach sunset"]
    assert store.calls == [((512,), 20, SETTINGS.min_margin)]


def test_search_limit(fakes):
    client, _, store = fakes
    assert len(client.get("/search", params={"q": "dog", "limit": 1}).json()["results"]) == 1
    assert store.calls[-1][1] == 1


@pytest.mark.parametrize("params", [{}, {"q": "   "}, {"q": "x" * 201}, {"q": "dog", "limit": 0},
                                    {"q": "dog", "limit": 21}, {"q": "dog", "limit": "abc"}])
def test_search_rejects_bad_input(fakes, params):
    client, encoder, _ = fakes
    r = client.get("/search", params=params)
    assert r.status_code == 400
    assert "error" in r.json()
    assert encoder.calls == []


def test_valid_token_is_accepted(fakes):
    client, _, _ = fakes
    r = client.get("/search", params={"q": "dog"}, headers={"Authorization": f"Bearer {token()}"})
    assert r.status_code == 200


def signed(secret=SECRET, **claims):
    base = {"sub": "u", "iss": "goghi-auth", "exp": int(time.time()) + 3600}
    base.update(claims)
    return "Bearer " + jwt.encode({k: v for k, v in base.items() if v is not None}, secret, algorithm="HS256")


@pytest.mark.parametrize("header,msg", [
    ("Bearer not-a-jwt", "invalid access token"),
    ("Basic abc", "invalid access token"),
    (signed(secret="x" * 40), "invalid access token"),
    (signed(iss="someone-else"), "invalid access token"),
    (signed(sub=None), "invalid access token"),
    (signed(exp=int(time.time()) - 5), "access token expired"),
])
def test_bad_token_is_rejected(fakes, header, msg):
    client, encoder, _ = fakes
    r = client.get("/search", params={"q": "dog"}, headers={"Authorization": header})
    assert r.status_code == 401
    assert r.json() == {"error": msg}
    assert encoder.calls == []


def test_request_id_is_echoed(fakes):
    client, _, _ = fakes
    assert client.get("/health", headers={"X-Request-ID": "abc-123"}).headers["X-Request-ID"] == "abc-123"
    assert client.get("/health", headers={"X-Request-ID": "bad id!"}).headers["X-Request-ID"] != "bad id!"


def test_settings_require_secret(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgres://x")
    monkeypatch.setenv("JWT_SECRET", "short")
    with pytest.raises(RuntimeError):
        Settings.from_env()
