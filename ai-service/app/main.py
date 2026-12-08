from datetime import date
from threading import BoundedSemaphore
from typing import Annotated, Literal
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, ConfigDict
from .forecasting import forecast, MODEL_VERSION

app = FastAPI(title="CommerceIQ local forecasting service", version="1.0")
slots = BoundedSemaphore(2)

class ForecastRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    start: date
    values: Annotated[list[Annotated[int, Field(ge=0, le=1_000_000_000, strict=True)]], Field(max_length=365)]
    horizon: Literal[7, 14, 30]

@app.get("/health")
def health():
    return {"status": "ok", "modelVersion": MODEL_VERSION}

@app.post("/forecast")
def predict(request: ForecastRequest):
    if not slots.acquire(blocking=False):
        raise HTTPException(503, "Forecast service busy. Try again.")
    try:
        return forecast(request.values, request.start, request.horizon)
    finally:
        slots.release()


from uuid import UUID
from io import BytesIO
import qrcode
from fastapi.responses import Response

@app.get("/qr/{product_id}")
def product_qr(product_id: UUID):
    code = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=8, border=4)
    code.add_data("CommerceIQ:product:" + str(product_id))
    code.make(fit=True)
    output = BytesIO()
    code.make_image(fill_color="black", back_color="white").save(output, format="PNG")
    return Response(output.getvalue(), media_type="image/png")

# Content-based recommendations; score only text sent by the authorized NestJS service.
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

class RecommendationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    query: Annotated[str, Field(min_length=1, max_length=1000)]
    documents: Annotated[list[Annotated[str, Field(max_length=1000)]], Field(min_length=1, max_length=500)]

def rank_documents(query: str, documents: list[str]) -> list[float]:
    try:
        matrix = TfidfVectorizer(ngram_range=(1, 2), max_features=10000, token_pattern=r"(?u)\b\w+\b").fit_transform([query, *documents])
    except ValueError:
        return [0.0] * len(documents)
    return [float(min(1.0, max(0.0, score))) for score in cosine_similarity(matrix[0:1], matrix[1:]).ravel()]

@app.post("/recommend")
def recommend(request: RecommendationRequest):
    if not slots.acquire(blocking=False):
        raise HTTPException(503, "AI service busy")
    try:
        return rank_documents(request.query, request.documents)
    finally:
        slots.release()
