import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
from sqlalchemy import create_engine, String, Integer, Text, DateTime, func, Index
from sqlalchemy.orm import sessionmaker, DeclarativeBase, Mapped, mapped_column
import redis
from .logging import configure_logging

configure_logging(os.getenv("LOG_LEVEL", "INFO"))
app = FastAPI(title="Campaign Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://appuser:applocalpwd@localhost:5432/adfraud")
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

r = redis.Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379/0"), decode_responses=True)


class Base(DeclarativeBase):
    pass


class Campaign(Base):
    __tablename__ = "campaigns"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    advertiser_id: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str] = mapped_column(String(255), index=True)
    budget: Mapped[int] = mapped_column(Integer)
    targeting: Mapped[str] = mapped_column(Text)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

Index("ix_campaign_advertiser_name", Campaign.advertiser_id, Campaign.name)


class CampaignIn(BaseModel):
    advertiser_id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    budget: int = Field(ge=0)
    targeting: str


class CampaignOut(CampaignIn):
    id: int

    class Config:
        from_attributes = True


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/api/campaigns", response_model=List[CampaignOut])
async def list_campaigns():
    cache_key = "campaigns:all"
    cached = r.get(cache_key)
    if cached:
        import json
        return json.loads(cached)
    with SessionLocal() as db:
        campaigns = db.query(Campaign).order_by(Campaign.created_at.desc()).limit(200).all()
        result = [CampaignOut.model_validate(c).__dict__ for c in campaigns]
        import json
        r.set(cache_key, json.dumps(result), ex=60)
        return result


@app.post("/api/campaigns", response_model=CampaignOut)
async def create_campaign(payload: CampaignIn):
    with SessionLocal() as db:
        obj = Campaign(**payload.model_dump())
        db.add(obj)
        db.commit()
        db.refresh(obj)
        # Invalidate cache
        r.delete("campaigns:all")
        return CampaignOut.model_validate(obj)


@app.put("/api/campaigns/{campaign_id}", response_model=CampaignOut)
async def update_campaign(campaign_id: int, payload: CampaignIn):
    with SessionLocal() as db:
        obj = db.get(Campaign, campaign_id)
        if not obj:
            raise HTTPException(status_code=404, detail="Not found")
        for k, v in payload.model_dump().items():
            setattr(obj, k, v)
        db.add(obj)
        db.commit()
        db.refresh(obj)
        r.delete("campaigns:all")
        r.delete(f"campaign:{campaign_id}")
        return CampaignOut.model_validate(obj)


@app.get("/api/campaigns/{campaign_id}", response_model=CampaignOut)
async def get_campaign(campaign_id: int):
    cache_key = f"campaign:{campaign_id}"
    cached = r.get(cache_key)
    if cached:
        import json
        return json.loads(cached)
    with SessionLocal() as db:
        obj = db.get(Campaign, campaign_id)
        if not obj:
            raise HTTPException(status_code=404, detail="Not found")
        out = CampaignOut.model_validate(obj)
        import json
        r.set(cache_key, out.model_dump_json(), ex=300)
        return out


