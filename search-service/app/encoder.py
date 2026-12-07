import numpy as np
from sentence_transformers import SentenceTransformer


class TextEncoder:
    """Multilingual CLIP text encoder; vectors share the clip-ViT-B-32 image space."""

    def __init__(self, model_name: str):
        self._model = SentenceTransformer(model_name, device="cpu")

    def encode(self, text: str) -> np.ndarray:
        return self._model.encode([text], normalize_embeddings=True, show_progress_bar=False)[0].astype(np.float32)
