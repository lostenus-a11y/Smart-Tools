"""Auth router: register with email-verification and login."""

from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..deps import get_current_user
from ..email_service import send_verification_code
from ..models import User, VerificationCode
from ..schemas import (
    LoginRequest,
    RegisterRequest,
    ResendRequest,
    TokenResponse,
    UserPublic,
    VerifyRequest,
)
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _generate_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def _to_public(user: User) -> UserPublic:
    return UserPublic(
        id=user.id,
        email=user.email,
        name=user.name,
        is_verified=user.is_verified,
        created_at=user.created_at,
    )


async def _issue_code(db: AsyncSession, *, email: str, name: str, purpose: str) -> str:
    code = _generate_code()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.code_ttl_minutes)
    db.add(
        VerificationCode(
            email=email.lower(),
            code_hash=hash_password(code),
            purpose=purpose,
            expires_at=expires_at,
        )
    )
    await db.commit()
    send_verification_code(to_email=email, code=code, name=name)
    return code


@router.post("/register", status_code=status.HTTP_202_ACCEPTED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> dict:
    email = payload.email.lower()
    existing = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if existing and existing.is_verified:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email уже зарегистрирован")
    if existing:
        existing.name = payload.name
        existing.hashed_password = hash_password(payload.password)
        await db.commit()
    else:
        db.add(
            User(
                email=email,
                name=payload.name,
                hashed_password=hash_password(payload.password),
                is_verified=False,
            )
        )
        await db.commit()
    await _issue_code(db, email=email, name=payload.name, purpose="register")
    sent = bool(settings.gmail_user and settings.gmail_app_password)
    return {
        "status": "verification_sent",
        "email": email,
        "delivery": "smtp" if sent else "log",
        "ttl_minutes": settings.code_ttl_minutes,
    }


@router.post("/resend")
async def resend(payload: ResendRequest, db: AsyncSession = Depends(get_db)) -> dict:
    email = payload.email.lower()
    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    if user.is_verified:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Email уже подтверждён")
    await _issue_code(db, email=email, name=user.name, purpose="register")
    return {"status": "verification_sent", "email": email}


@router.post("/verify", response_model=TokenResponse)
async def verify(payload: VerifyRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    email = payload.email.lower()
    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    now = datetime.now(timezone.utc)
    rows = (
        await db.execute(
            select(VerificationCode)
            .where(
                VerificationCode.email == email,
                VerificationCode.purpose == "register",
                VerificationCode.consumed.is_(False),
            )
            .order_by(VerificationCode.created_at.desc())
        )
    ).scalars().all()
    matched: VerificationCode | None = None
    for row in rows:
        expires = row.expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < now:
            continue
        if verify_password(payload.code, row.code_hash):
            matched = row
            break
    if not matched:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Неверный или просроченный код")
    matched.consumed = True
    user.is_verified = True
    await db.commit()
    token = create_access_token(user.email)
    return TokenResponse(access_token=token, user=_to_public(user))


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    email = payload.email.lower()
    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Неверный email или пароль")
    if not user.is_verified:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Email не подтверждён. Проверь почту или запроси код заново.",
        )
    token = create_access_token(user.email)
    return TokenResponse(access_token=token, user=_to_public(user))


@router.get("/me", response_model=UserPublic)
async def me(user: User = Depends(get_current_user)) -> UserPublic:
    return _to_public(user)
