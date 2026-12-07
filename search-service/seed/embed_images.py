"""Embed every seed image with the clip-ViT-B-32 image encoder."""

import json
from pathlib import Path

import numpy as np
from PIL import Image
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[2]
SEED_DIR = Path(__file__).resolve().parent
IMAGE_DIR = ROOT / "go-services/services/post-service/internal/seed-images"
MODEL = "clip-ViT-B-32"
BATCH = 32


def embed_seed_images() -> np.ndarray:
    files = [m["file"] for m in json.loads((SEED_DIR / "seed-images.json").read_text(encoding="utf-8"))]
    model = SentenceTransformer(MODEL)
    out = []
    for i in range(0, len(files), BATCH):
        batch = [Image.open(IMAGE_DIR / f).convert("RGB") for f in files[i:i + BATCH]]
        out.append(model.encode(batch, normalize_embeddings=True))
        print(f"embedded {min(i + BATCH, len(files))}/{len(files)}")
    return np.vstack(out).astype(np.float32)
