"""Translator router proxying MyMemory's free API."""

from __future__ import annotations

import httpx
from fastapi import APIRouter, HTTPException, status

from ..schemas import TranslateRequest, TranslateResponse

router = APIRouter(prefix="/api/translate", tags=["translator"])


_LANG_NORMALISE = {
    "ua": "uk",
    "ukr": "uk",
    "uk": "uk",
    "ru": "ru",
    "rus": "ru",
    "en": "en",
    "eng": "en",
    "auto": "auto",
}


def _normalise(lang: str) -> str:
    key = lang.strip().lower()
    return _LANG_NORMALISE.get(key, key)


@router.post("", response_model=TranslateResponse)
async def translate(payload: TranslateRequest) -> TranslateResponse:
    source = _normalise(payload.source)
    target = _normalise(payload.target)
    if source == target and source != "auto":
        return TranslateResponse(translated=payload.text, detected_source=source)

    langpair_source = source if source != "auto" else "autodetect"
    params = {
        "q": payload.text,
        "langpair": f"{langpair_source}|{target}",
    }

    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get("https://api.mymemory.translated.net/get", params=params)
            r.raise_for_status()
        except httpx.HTTPError as exc:
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Translation upstream error: {exc}") from exc

    data = r.json()
    response_data = data.get("responseData") or {}
    translated_text = response_data.get("translatedText") or ""
    if not translated_text:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Empty translation response")

    detected = None
    matches = data.get("matches") or []
    if matches and isinstance(matches, list):
        detected = matches[0].get("source") or None

    return TranslateResponse(translated=translated_text, detected_source=detected)
