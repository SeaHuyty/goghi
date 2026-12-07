"""Regenerate all seed data from the WebP seed images."""

import sys
from pathlib import Path

import numpy as np

from build_seed import build
from embed_images import embed_seed_images
from export_embeddings import export

CACHE = Path(__file__).resolve().parent / ".cache/image-embeddings.npy"


def main() -> None:
    if CACHE.exists() and "--reembed" not in sys.argv:
        emb = np.load(CACHE)
        print(f"using cached embeddings ({CACHE})")
    else:
        emb = embed_seed_images()
        CACHE.parent.mkdir(exist_ok=True)
        np.save(CACHE, emb)
    build(emb)
    export(emb)


if __name__ == "__main__":
    main()
