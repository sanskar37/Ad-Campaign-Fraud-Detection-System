from fastapi import FastAPI, Request, Depends, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
import os
import httpx
from datetime import datetime, timedelta
from jose import jwt, JWTError
from prometheus_fastapi_instrumentator import Instrumentator
from .logging import configure_logging

SECRET_KEY = os.getenv("SECRET_KEY", "devsecretkey_change_me")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

configure_logging(os.getenv("LOG_LEVEL", "INFO"))
app = FastAPI(title="API Gateway", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CAMPAIGN_URL = os.getenv("SERVICES_CAMPAIGN_URL", "http://localhost:8001")
FRAUD_URL = os.getenv("SERVICES_FRAUD_URL", "http://localhost:8002")

Instrumentator().instrument(app).expose(app)

def create_access_token(subject: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = subject.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=JWT_ALGORITHM)

def verify_token(authorization: str | None = None):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


@app.get("/health")
async def health():
    return {"status": "ok"}

@app.post("/auth/login")
async def login(body: dict):
    username = body.get("username")
    password = body.get("password")
    # Demo-only: accept any non-empty credentials
    if not username or not password:
        raise HTTPException(status_code=400, detail="Invalid credentials")
    token = create_access_token({"sub": username})
    return {"access_token": token, "token_type": "bearer"}


@app.api_route("/api/campaigns/{path:path}", methods=["GET", "POST", "PUT", "DELETE"]) 
async def proxy_campaigns(request: Request, path: str, _user=Depends(verify_token)):
    url = f"{CAMPAIGN_URL}/api/campaigns/{path}".rstrip("/")
    async with httpx.AsyncClient() as client:
        body = await request.body()
        headers = dict(request.headers)
        method = request.method.lower()
        resp = await client.request(method, url, content=body, headers=headers, params=request.query_params)
        return JSONResponse(status_code=resp.status_code, content=resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {"raw": resp.text})


@app.api_route("/api/fraud/{path:path}", methods=["GET", "POST", "PUT", "DELETE"]) 
async def proxy_fraud(request: Request, path: str, _user=Depends(verify_token)):
    url = f"{FRAUD_URL}/api/fraud/{path}".rstrip("/")
    async with httpx.AsyncClient() as client:
        body = await request.body()
        headers = dict(request.headers)
        method = request.method.lower()
        resp = await client.request(method, url, content=body, headers=headers, params=request.query_params)
        return JSONResponse(status_code=resp.status_code, content=resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {"raw": resp.text})


