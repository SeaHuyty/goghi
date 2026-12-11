import os
from dataclasses import dataclass

TEXT_MODEL = "clip-ViT-B-32-multilingual-v1"
IMAGE_MODEL = "sentence-transformers/clip-ViT-B-32"


@dataclass(frozen=True)
class Settings:
    database_url: str
    jwt_secret: str
    nats_url: str = ""
    image_base_url: str = ""
    text_model: str = TEXT_MODEL
    max_results: int = 20
    min_margin: float = 0.045
    max_query_len: int = 200

    @classmethod
    def from_env(cls) -> "Settings":
        database_url = os.environ.get("DATABASE_URL", "")
        if not database_url:
            raise RuntimeError("DATABASE_URL is not set")
        jwt_secret = os.environ.get("JWT_SECRET", "")
        if len(jwt_secret) < 32:
            raise RuntimeError("JWT_SECRET must be at least 32 bytes")
        return cls(
            database_url=database_url,
            jwt_secret=jwt_secret,
            nats_url=os.environ.get("NATS_URL", ""),
            image_base_url=os.environ.get("R2_PUBLIC_URL", ""),
            text_model=os.environ.get("TEXT_MODEL", TEXT_MODEL),
            min_margin=float(os.environ.get("MIN_MARGIN", cls.min_margin)),
        )
