import io
import re
import urllib.error
import urllib.request

import numpy as np
import torch
from PIL import Image, ImageOps
from transformers import CLIPImageProcessor, CLIPVisionModelWithProjection

MAX_BYTES = 6 << 20
MAX_PIXELS = 50_000_000
TIMEOUT = 20

_NAME_RE = re.compile(r"[A-Z2-7]{26}\.(jpg|png|gif|webp)")


class BadImage(Exception):
    """The image can never be indexed, so retrying is pointless."""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def check_url(url: str, base_url: str) -> None:
    """Image URLs come from users. Only our own uploads are fetched, or a post could
    make this server call internal addresses."""
    prefix = base_url.rstrip("/") + "/uploads/"
    if not url.startswith(prefix) or not _NAME_RE.fullmatch(url[len(prefix):]):
        raise BadImage("not an uploaded image")


def fetch(url: str, base_url: str) -> Image.Image:
    check_url(url, base_url)
    req = urllib.request.Request(url, headers={"User-Agent": "image-indexer/1.0"})
    try:
        with _opener.open(req, timeout=TIMEOUT) as res:
            data = res.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        if e.code in (404, 410):
            raise BadImage("image is gone") from e
        raise
    if len(data) > MAX_BYTES:
        raise BadImage("image is too large")
    return decode(data)


def decode(data: bytes) -> Image.Image:
    try:
        img = Image.open(io.BytesIO(data))
        if img.width * img.height > MAX_PIXELS:
            raise BadImage("image has too many pixels")
        return ImageOps.exif_transpose(img).convert("RGB")
    except BadImage:
        raise
    except Exception as e:
        raise BadImage("not a readable image") from e


class ImageEncoder:
    """Vision half of clip-ViT-B-32, the model behind the seeded embeddings."""

    def __init__(self, model_name: str):
        self._processor = CLIPImageProcessor.from_pretrained(model_name, subfolder="0_CLIPModel")
        self._model = CLIPVisionModelWithProjection.from_pretrained(model_name, subfolder="0_CLIPModel").eval()

    def encode(self, img: Image.Image) -> np.ndarray:
        with torch.inference_mode():
            out = self._model(**self._processor(images=img, return_tensors="pt")).image_embeds[0]
        vec = out.numpy().astype(np.float32)
        return vec / np.linalg.norm(vec)
