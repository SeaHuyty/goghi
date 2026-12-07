"""Convert seed images to WebP and write a manifest."""

import base64
import hashlib
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image

MAX_SIDE = 1080
QUALITY = 80


def to_webp(data: bytes) -> bytes:
    img = Image.open(io.BytesIO(data))
    img = img.convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    out = io.BytesIO()
    img.save(out, "WEBP", quality=QUALITY, method=6)
    return out.getvalue()


def name_for(data: bytes) -> str:
    digest = hashlib.sha256(data).digest()
    return base64.b32encode(digest).decode()[:26] + ".webp"


def main() -> None:
    src_dir, seed_sql, out_dir = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    out_dir.mkdir(parents=True, exist_ok=True)

    sources: list[tuple[str, bytes]] = []
    urls = re.findall(r"https://i\.pinimg\.com[^']+", seed_sql.read_text(encoding="utf-8"))
    for url in urls:
        req = urllib.request.Request(url, headers={"User-Agent": "goghi-seed"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            sources.append((url, resp.read()))
    for path in sorted(src_dir.iterdir()):
        if path.suffix.lower() in {".jpg", ".jpeg", ".png"}:
            sources.append((path.name, path.read_bytes()))

    manifest, seen = [], {}
    before = after = 0
    for source, raw in sources:
        webp = to_webp(raw)
        name = name_for(webp)
        if name in seen:
            print(f"duplicate: {source} == {seen[name]}")
            continue
        seen[name] = source
        (out_dir / name).write_bytes(webp)
        manifest.append({"file": name, "source": source})
        before += len(raw)
        after += len(webp)

    (Path(__file__).parent / "seed-images.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    print(f"{len(sources)} sources -> {len(manifest)} files, {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
