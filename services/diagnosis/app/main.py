"""Servicio de diagnóstico por foto de Raíz Viva."""

from __future__ import annotations

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from PIL import UnidentifiedImageError
from pydantic import BaseModel

from .model import get_model, load_image

MAX_BYTES = 10 * 1024 * 1024  # 10 MB, igual que la API

app = FastAPI(title="Raíz Viva · Diagnóstico", version="0.1.0")


class PredictionOut(BaseModel):
    label: str
    confidence: float


class PredictResponse(BaseModel):
    label: str
    confidence: float
    alternatives: list[PredictionOut]
    model_version: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "model_version": get_model().version}


@app.post("/predict", response_model=PredictResponse)
async def predict(
    file: UploadFile = File(...),
    species: str | None = Form(default=None),
) -> PredictResponse:
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="La imagen está vacía")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="La imagen supera 10 MB")

    try:
        image = load_image(data)
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=400, detail="El archivo no es una imagen válida") from exc

    model = get_model()
    ranked = model.predict(image, species)
    top, rest = ranked[0], ranked[1:4]
    return PredictResponse(
        label=top.label,
        confidence=top.confidence,
        alternatives=[PredictionOut(label=p.label, confidence=p.confidence) for p in rest],
        model_version=model.version,
    )
