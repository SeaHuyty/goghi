from dataclasses import dataclass

import numpy as np
from pgvector.psycopg import register_vector
from psycopg_pool import ConnectionPool

# Exact scan over every image. A result must beat the query's mean score over
# all images by min_margin: CLIP scores sit in a narrow band (about 0.2-0.3),
# so a fixed score cut keeps junk for nonsense queries and drops real matches.
SEARCH_SQL = """
SELECT image_id, post_id, score FROM (
    SELECT image_id, post_id, score, score - avg(score) OVER () AS margin
    FROM (
        SELECT image_id, post_id, 1 - (embedding <=> %(q)s) AS score
        FROM image_embeddings
    ) s
) m
WHERE margin >= %(min_margin)s
ORDER BY score DESC
LIMIT %(limit)s
"""


@dataclass(frozen=True)
class Match:
    image_id: str
    post_id: str
    score: float


class Store:
    def __init__(self, database_url: str):
        self._pool = ConnectionPool(
            database_url, min_size=1, max_size=4, configure=register_vector, open=True
        )

    def close(self) -> None:
        self._pool.close()

    def ping(self) -> None:
        with self._pool.connection() as conn:
            conn.execute("SELECT 1")

    def has(self, image_id: str) -> bool:
        with self._pool.connection() as conn:
            row = conn.execute("SELECT 1 FROM image_embeddings WHERE image_id = %s", (image_id,)).fetchone()
        return row is not None

    def image_ids(self) -> set[str]:
        with self._pool.connection() as conn:
            return {r[0] for r in conn.execute("SELECT image_id::text FROM image_embeddings")}

    def add(self, image_id: str, post_id: str, embedding: np.ndarray) -> None:
        with self._pool.connection() as conn:
            conn.execute(
                "INSERT INTO image_embeddings (image_id, post_id, embedding) VALUES (%s, %s, %s)"
                " ON CONFLICT (image_id) DO NOTHING",
                (image_id, post_id, embedding),
            )

    def search(self, query: np.ndarray, limit: int, min_margin: float) -> list[Match]:
        with self._pool.connection() as conn:
            rows = conn.execute(
                SEARCH_SQL, {"q": query, "min_margin": min_margin, "limit": limit}
            ).fetchall()
        return [Match(str(r[0]), str(r[1]), float(r[2])) for r in rows]
