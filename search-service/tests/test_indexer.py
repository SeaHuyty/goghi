import asyncio
import io
import json

import numpy as np
import pytest
from PIL import Image

from app.images import BadImage, check_url, decode
from app.indexer import Indexer, handle_message

BASE = "https://photos.example"
NAME = "A" * 26 + ".jpg"


class FakeStore:
    def __init__(self):
        self.rows = {}

    def has(self, image_id):
        return image_id in self.rows

    def add(self, image_id, post_id, embedding):
        self.rows[image_id] = post_id


class FakeEncoder:
    def encode(self, img):
        return np.ones(512, dtype=np.float32)


class FakeMsg:
    def __init__(self, data):
        self.data = data
        self.outcome = None

    async def ack(self):
        self.outcome = "ack"

    async def term(self):
        self.outcome = "term"

    async def nak(self, delay=None):
        self.outcome = "nak"


def event(*ids):
    return json.dumps({"post_id": "p", "images": [{"id": i, "url": f"{BASE}/uploads/{NAME}"} for i in ids]}).encode()


def run(data, fetch=lambda url, base: "img"):
    store, msg = FakeStore(), FakeMsg(data)
    asyncio.run(handle_message(Indexer(store, BASE, FakeEncoder, fetch), msg))
    return store.rows, msg.outcome


def test_event_indexes_every_image():
    assert run(event("a", "b")) == ({"a": "p", "b": "p"}, "ack")


def test_indexed_image_is_not_fetched_again():
    store = FakeStore()
    store.add("a", "p", None)
    assert Indexer(store, BASE, FakeEncoder, lambda *a: pytest.fail("fetched")).index("a", "p", "u") is False


@pytest.mark.parametrize("data", [b"nope", b"[]", b"{}", b'{"post_id": "p", "images": [1]}'])
def test_malformed_event_is_dropped(data):
    assert run(data) == ({}, "term")


def test_bad_image_is_skipped_but_others_index():
    calls = iter([BadImage("gone"), None])

    def fetch(url, base):
        if e := next(calls):
            raise e

    assert run(event("a", "b"), fetch) == ({"b": "p"}, "ack")


@pytest.mark.parametrize("exc", [OSError("network"), ValueError("bad value")])
def test_failure_is_retried(exc):
    def fetch(url, base):
        raise exc

    assert run(event("a"), fetch) == ({}, "nak")


@pytest.mark.parametrize("url", [
    f"http://169.254.169.254/uploads/{NAME}",
    f"{BASE}.evil.com/uploads/{NAME}",
    f"{BASE}@evil.com/uploads/{NAME}",
    f"{BASE}/uploads/../{NAME}",
    f"{BASE}/uploads/{NAME}?x=1",
    f"{BASE}/other/{NAME}",
])
def test_only_our_uploads_are_fetched(url):
    with pytest.raises(BadImage):
        check_url(url, BASE)


def test_our_upload_is_allowed():
    check_url(f"{BASE}/uploads/{NAME}", BASE + "/")


def test_decode():
    buf = io.BytesIO()
    Image.new("RGBA", (4, 4)).save(buf, "PNG")
    assert decode(buf.getvalue()).mode == "RGB"
    with pytest.raises(BadImage):
        decode(b"not an image")
