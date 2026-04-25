"""Currency & Bitcoin rates aggregator with short in-memory cache."""

from __future__ import annotations

import asyncio
import time
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, HTTPException, status

from ..schemas import RatesResponse

router = APIRouter(prefix="/api/rates", tags=["rates"])


_DEFAULT_SYMBOLS = ["USD", "EUR", "UAH", "RUB", "GBP", "PLN", "TRY", "KZT", "JPY", "CNY", "BYN"]
_CACHE_TTL = 60.0


class _Cache:
    def __init__(self) -> None:
        self.data: RatesResponse | None = None
        self.expires_at: float = 0.0
        self.lock = asyncio.Lock()


_cache = _Cache()


async def _fetch_fiat(base: str, client: httpx.AsyncClient) -> dict[str, float]:
    """Pull FX rates from Frankfurter (ECB), then top up with open.er-api.com for non-ECB currencies."""
    rates: dict[str, float] = {base: 1.0}
    try:
        r = await client.get(
            "https://api.frankfurter.app/latest",
            params={"from": base},
            timeout=10,
        )
        if r.status_code == 200:
            data = r.json().get("rates") or {}
            for k, v in data.items():
                rates[k] = float(v)
    except httpx.HTTPError:
        pass

    missing = [s for s in _DEFAULT_SYMBOLS if s not in rates]
    if missing:
        try:
            r = await client.get(f"https://open.er-api.com/v6/latest/{base}", timeout=10)
            if r.status_code == 200:
                payload = r.json()
                if payload.get("result") == "success":
                    for k, v in (payload.get("rates") or {}).items():
                        rates.setdefault(k, float(v))
        except httpx.HTTPError:
            pass
    return rates


async def _fetch_btc(client: httpx.AsyncClient) -> float | None:
    try:
        r = await client.get(
            "https://api.coingecko.com/api/v3/simple/price",
            params={"ids": "bitcoin", "vs_currencies": "usd"},
            timeout=10,
        )
        if r.status_code == 200:
            return float(r.json().get("bitcoin", {}).get("usd", 0.0)) or None
    except httpx.HTTPError:
        return None
    return None


@router.get("", response_model=RatesResponse)
async def get_rates(base: str = "USD") -> RatesResponse:
    base = base.upper()
    now = time.time()

    if _cache.data and _cache.data.base == base and _cache.expires_at > now:
        return _cache.data

    async with _cache.lock:
        if _cache.data and _cache.data.base == base and _cache.expires_at > time.time():
            return _cache.data

        async with httpx.AsyncClient() as client:
            fiat_task = asyncio.create_task(_fetch_fiat(base, client))
            btc_task = asyncio.create_task(_fetch_btc(client))
            rates, btc_usd = await asyncio.gather(fiat_task, btc_task)

        if not rates:
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Не удалось получить курсы")

        response = RatesResponse(
            base=base,
            updated_at=datetime.now(timezone.utc),
            rates={k: round(v, 6) for k, v in sorted(rates.items())},
            btc_usd=round(btc_usd, 2) if btc_usd else None,
        )
        _cache.data = response
        _cache.expires_at = time.time() + _CACHE_TTL
        return response


@router.get("/symbols")
async def list_symbols() -> dict:
    return {"symbols": _DEFAULT_SYMBOLS}
