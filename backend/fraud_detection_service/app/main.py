import os
import json
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, Integer, Float, String, DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from joblib import load
from .logging import configure_logging

configure_logging(os.getenv("LOG_LEVEL", "INFO"))
app = FastAPI(title="Fraud Detection Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://appuser:applocalpwd@localhost:5432/adfraud")
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


class Event(Base):
    __tablename__ = "events"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    campaign_id: Mapped[int] = mapped_column(Integer, index=True)
    impressions: Mapped[int] = mapped_column(Integer)
    clicks: Mapped[int] = mapped_column(Integer)
    conversions: Mapped[int] = mapped_column(Integer)
    user_ip: Mapped[str] = mapped_column(String(64))
    user_agent: Mapped[str] = mapped_column(String(256))
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class FraudLog(Base):
    __tablename__ = "fraud_logs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    event_id: Mapped[int] = mapped_column(Integer, index=True)
    campaign_id: Mapped[int] = mapped_column(Integer, index=True)
    probability: Mapped[Float] = mapped_column(Float)
    model_version: Mapped[str] = mapped_column(String(32))
    baseline_score: Mapped[Float] = mapped_column(Float)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class PredictIn(BaseModel):
    campaign_id: int
    impressions: int = Field(ge=0)
    clicks: int = Field(ge=0)
    conversions: int = Field(ge=0)
    user_ip: Optional[String] = None
    user_agent: Optional[String] = None


MODEL_PATH = os.getenv("MODEL_PATH", "/app/models/fraud_model.pkl")


def load_model():
    try:
        return load(MODEL_PATH)
    except Exception:
        return None


def rule_based_baseline(impressions: int, clicks: int, conversions: int) -> float:
    ctr = (clicks / impressions) if impressions else 0.0
    cvr = (conversions / clicks) if clicks else 0.0
    score = 0.0
    if ctr > 0.5:  # abnormally high CTR
        score += 0.6
    if clicks > impressions:
        score += 0.5
    if cvr > 0.9 and clicks > 10:
        score += 0.4
    return min(score, 1.0)


@app.post("/api/fraud/predict")
async def predict(payload: PredictIn):
    with SessionLocal() as db:
        event = Event(
            campaign_id=payload.campaign_id,
            impressions=payload.impressions,
            clicks=payload.clicks,
            conversions=payload.conversions,
            user_ip=str(payload.user_ip) if payload.user_ip else "",
            user_agent=str(payload.user_agent) if payload.user_agent else "",
        )
        db.add(event)
        db.commit()
        db.refresh(event)

        model = load_model()
        if model is not None:
            import numpy as np
            X = np.array([[payload.impressions, payload.clicks, payload.conversions]], dtype=float)
            prob = float(model.predict_proba(X)[0][1])
            model_version = getattr(model, "_model_version", "xgb")
        else:
            prob = rule_based_baseline(payload.impressions, payload.clicks, payload.conversions)
            model_version = "baseline"

        flog = FraudLog(
            event_id=event.id,
            campaign_id=payload.campaign_id,
            probability=prob,
            model_version=model_version,
            baseline_score=rule_based_baseline(payload.impressions, payload.clicks, payload.conversions),
        )
        db.add(flog)
        db.commit()
        return {"event_id": event.id, "fraud_probability": prob, "model": model_version}


