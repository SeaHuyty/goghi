import os
from dataclasses import dataclass

TEXT_MODEL = "clip-ViT-B-32-multilingual-v1"


@dataclass(frozen=True)
class Settings:
    database_url: str
    jwt_secret: str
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
            text_model=os.environ.get("TEXT_MODEL", TEXT_MODEL),
            min_margin=float(os.environ.get("MIN_MARGIN", cls.min_margin)),
        )
