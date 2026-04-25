"""Safe symbolic calculator using sympy."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, status
from sympy import Float, Integer, Rational, latex, nsimplify, pretty
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

from ..schemas import CalculateRequest, CalculateResponse

router = APIRouter(prefix="/api/calc", tags=["calculator"])

_TRANSFORMS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)


@router.post("", response_model=CalculateResponse)
async def calculate(payload: CalculateRequest) -> CalculateResponse:
    raw = payload.expression.strip()
    if not raw:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Пустое выражение")
    try:
        expr = parse_expr(raw, transformations=_TRANSFORMS, evaluate=True)
    except (SyntaxError, ValueError, TypeError) as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Не удалось распарсить выражение: {exc}") from exc

    try:
        evaluated = expr.evalf()
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Ошибка вычисления: {exc}") from exc

    if isinstance(evaluated, Float):
        result_str = f"{float(evaluated):.10g}"
    elif isinstance(evaluated, (Integer, Rational)):
        result_str = str(evaluated)
    else:
        try:
            result_str = str(nsimplify(evaluated, rational=False))
        except Exception:  # noqa: BLE001
            result_str = str(evaluated)

    pretty_str: str | None
    try:
        pretty_str = pretty(expr, use_unicode=True)
    except Exception:  # noqa: BLE001
        pretty_str = None

    return CalculateResponse(expression=str(expr), result=result_str, pretty=pretty_str)


@router.get("/latex")
async def calc_latex(expression: str) -> dict[str, str]:
    try:
        expr = parse_expr(expression, transformations=_TRANSFORMS, evaluate=False)
    except (SyntaxError, ValueError, TypeError) as exc:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(exc)) from exc
    return {"latex": latex(expr)}
