"""FastAPI entrypoint."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import init_db
from .routers import auth, calculator, rates, solver, translator

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="Smart Tools API",
    version="0.1.0",
    description=(
        "Backend для калькулятора, переводчика, решателя задач по алгебре и геометрии, "
        "и курсов валют + Bitcoin в реальном времени."
    ),
    lifespan=lifespan,
)


origins = ["*"] if settings.frontend_origin == "*" else [
    o.strip() for o in settings.frontend_origin.split(",") if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=settings.frontend_origin != "*",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root() -> dict:
    return {
        "name": "Smart Tools API",
        "version": "0.1.0",
        "docs": "/docs",
        "endpoints": {
            "auth": "/api/auth/*",
            "calculator": "/api/calc",
            "translator": "/api/translate",
            "solver": "/api/solve",
            "rates": "/api/rates",
        },
    }


@app.get("/health")
async def healthcheck() -> dict:
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(calculator.router)
app.include_router(translator.router)
app.include_router(solver.router)
app.include_router(rates.router)
