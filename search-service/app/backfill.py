"""Embed every post image that search doesn't know yet. Safe to run again.

    python -m app.backfill --env ../go-services/.env [--dry-run]
"""

import argparse
import os
from pathlib import Path

import psycopg

from app import logs
from app.config import IMAGE_MODEL
from app.images import ImageEncoder
from app.indexer import Indexer
from app.store import Store


def load_env(path: str) -> None:
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        key, sep, value = line.strip().partition("=")
        if sep and not key.startswith("#"):
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--env", help="file with the database URLs and R2_PUBLIC_URL")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.env:
        load_env(args.env)
    logs.setup()

    with psycopg.connect(os.environ["POST_SERVICE_DATABASE"]) as conn:
        images = conn.execute("SELECT id::text, post_id::text, image_url FROM post_images").fetchall()

    store = Store(os.environ["SEARCH_SERVICE_VECTOR_DATABASE"])
    try:
        known = store.image_ids()
        missing = [i for i in images if i[0] not in known]
        print(f"{len(images)} images, {len(missing)} not indexed")
        if args.dry_run:
            return
        indexer = Indexer(store, os.environ["R2_PUBLIC_URL"], lambda: ImageEncoder(IMAGE_MODEL))
        failed = 0
        for image in missing:
            try:
                indexer.index(*image)
            except Exception as e:
                failed += 1
                print(f"failed {image[0]}: {type(e).__name__}")
    finally:
        store.close()
    if failed:
        raise SystemExit(f"{failed} images failed")


if __name__ == "__main__":
    main()
