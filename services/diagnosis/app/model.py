"""Modelo de diagnóstico de plagas y enfermedades.

Este archivo define el contrato que usa la API. La clase `HeuristicModel` es un
reemplazo temporal: analiza colores de la imagen para dar un resultado de
ejemplo y permitir el desarrollo de punta a punta.

Para el modelo real (fase "Diagnóstico por foto" del plan):
1. Reunir y etiquetar fotos con viveros y clubes (las etiquetas de LABELS).
2. Entrenar un clasificador de visión (p. ej. EfficientNet o ViT afinado).
3. Implementar `DiagnosisModel.predict` cargando esos pesos y cambiar
   `get_model()` para devolverlo.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from io import BytesIO
from typing import Protocol

from PIL import Image

# Deben coincidir con `pests.slug` en la base de datos de la API.
HEALTHY = "sano"
LABELS = [
    HEALTHY,
    "arana-roja",
    "pulgon",
    "cochinilla",
    "oidio",
    "exceso-riego",
    "baja-humedad",
]


@dataclass(frozen=True)
class Prediction:
    label: str
    confidence: float


class DiagnosisModel(Protocol):
    version: str

    def predict(self, image: Image.Image, species: str | None = None) -> list[Prediction]:
        """Devuelve las predicciones ordenadas de mayor a menor confianza."""
        ...


class HeuristicModel:
    """Modelo provisional basado en la proporción de verde, amarillo, café y blanco."""

    version = "heuristic-0.1"

    def predict(self, image: Image.Image, species: str | None = None) -> list[Prediction]:
        small = image.convert("RGB").resize((64, 64))
        raw = small.tobytes()
        pixels = [tuple(raw[i : i + 3]) for i in range(0, len(raw), 3)]
        total = len(pixels)

        green = yellow = brown = white = 0
        for r, g, b in pixels:
            if r > 200 and g > 200 and b > 200:
                white += 1
            elif g > r and g > b:
                green += 1
            elif r > 150 and g > 130 and b < 100:
                yellow += 1
            elif r > g > b and r < 160:
                brown += 1

        scores = {
            HEALTHY: green / total,
            "arana-roja": yellow / total * 0.9,
            "exceso-riego": yellow / total * 0.6,
            "baja-humedad": brown / total,
            "oidio": white / total * 0.8,
            "cochinilla": white / total * 0.4,
            "pulgon": 0.02,
        }
        norm = sum(scores.values()) or 1.0
        ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
        return [Prediction(label, round(score / norm, 4)) for label, score in ranked]


@lru_cache
def get_model() -> DiagnosisModel:
    return HeuristicModel()


def load_image(data: bytes) -> Image.Image:
    image = Image.open(BytesIO(data))
    image.load()
    return image
