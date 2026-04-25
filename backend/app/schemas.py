"""Pydantic models exposed via the API."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=6, max_length=128)


class VerifyRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=4, max_length=12)


class ResendRequest(BaseModel):
    email: EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserPublic"


class UserPublic(BaseModel):
    id: int
    email: EmailStr
    name: str
    is_verified: bool
    created_at: datetime


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    source: str = Field(default="auto", min_length=2, max_length=10)
    target: str = Field(min_length=2, max_length=10)


class TranslateResponse(BaseModel):
    translated: str
    detected_source: str | None = None


class CalculateRequest(BaseModel):
    expression: str = Field(min_length=1, max_length=500)


class CalculateResponse(BaseModel):
    expression: str
    result: str
    pretty: str | None = None


class SolveRequest(BaseModel):
    problem: str = Field(min_length=1, max_length=2000)
    kind: str = Field(default="auto", max_length=24)


class SolveStep(BaseModel):
    title: str
    detail: str


class SolveResponse(BaseModel):
    kind: str
    input: str
    answer: str
    steps: list[SolveStep] = []
    latex: str | None = None


class RatesResponse(BaseModel):
    base: str
    updated_at: datetime
    rates: dict[str, float]
    btc_usd: float | None = None


TokenResponse.model_rebuild()
