FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/opt/hf

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

# Bake both encoders into the image so nothing is downloaded at runtime.
RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('clip-ViT-B-32-multilingual-v1')"
RUN python -c "from transformers import CLIPImageProcessor as P, CLIPVisionModelWithProjection as M; a = ('sentence-transformers/clip-ViT-B-32',); P.from_pretrained(*a, subfolder='0_CLIPModel'); M.from_pretrained(*a, subfolder='0_CLIPModel')"

ENV HF_HUB_OFFLINE=1 \
    TRANSFORMERS_OFFLINE=1

COPY app ./app

RUN useradd --system --uid 10001 search && chmod -R a+rX /opt/hf
USER search

EXPOSE 8086

CMD ["uvicorn", "app.main:build", "--factory", "--host", "0.0.0.0", "--port", "8086", "--workers", "1", "--no-access-log"]
