"""Runtime configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    jwt_secret: str
    jwt_algorithm: str
    access_token_expire_minutes: int
    database_url: str
    gmail_user: str | None
    gmail_app_password: str | None
    smtp_host: str
    smtp_port: int
    frontend_origin: str
    code_ttl_minutes: int


def _get(name: str, default: str | None = None) -> str | None:
    value = os.environ.get(name)
    if value is None or value == "":
        return default
    return value


def _default_database_url() -> str:
    """Prefer the persistent /data volume on Fly.io if it exists and is writable."""
    if os.path.isdir("/data") and os.access("/data", os.W_OK):
        return "sqlite+aiosqlite:////data/app.db"
    return "sqlite+aiosqlite:///./smart_tools.db"


def load_settings() -> Settings:
    return Settings(
        jwt_secret=_get("JWT_SECRET", "dev-insecure-change-me") or "dev-insecure-change-me",
        jwt_algorithm="HS256",
        access_token_expire_minutes=int(_get("JWT_EXPIRE_MINUTES", "10080") or 10080),
        database_url=_get("DATABASE_URL", _default_database_url()) or _default_database_url(),
        gmail_user=_get("GMAIL_USER"),
        gmail_app_password=_get("GMAIL_APP_PASSWORD"),
        smtp_host=_get("SMTP_HOST", "smtp.gmail.com") or "smtp.gmail.com",
        smtp_port=int(_get("SMTP_PORT", "587") or 587),
        frontend_origin=_get("FRONTEND_ORIGIN", "*") or "*",
        code_ttl_minutes=int(_get("CODE_TTL_MINUTES", "15") or 15),
    )


settings = load_settings()
