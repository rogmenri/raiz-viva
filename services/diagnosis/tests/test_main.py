from io import BytesIO

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.model import LABELS

client = TestClient(app)


def image_bytes(color: tuple[int, int, int]) -> bytes:
    buf = BytesIO()
    Image.new("RGB", (32, 32), color).save(buf, format="PNG")
    return buf.getvalue()


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_predict_devuelve_etiqueta_conocida():
    res = client.post("/predict", files={"file": ("hoja.png", image_bytes((40, 140, 50)), "image/png")})
    assert res.status_code == 200
    body = res.json()
    assert body["label"] in LABELS
    assert 0 <= body["confidence"] <= 1
    assert len(body["alternatives"]) == 3


def test_hoja_verde_se_ve_sana():
    res = client.post("/predict", files={"file": ("hoja.png", image_bytes((40, 140, 50)), "image/png")})
    assert res.json()["label"] == "sano"


def test_rechaza_archivo_que_no_es_imagen():
    res = client.post("/predict", files={"file": ("nota.txt", b"hola", "text/plain")})
    assert res.status_code == 400
