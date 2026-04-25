"""Algebra & geometry solver using sympy."""

from __future__ import annotations

import math
import re

from fastapi import APIRouter, HTTPException, status
from sympy import (
    Eq,
    Rational,
    diff,
    expand,
    factor,
    integrate,
    latex,
    pi,
    simplify,
    solve,
    sqrt,
    sympify,
    symbols,
)
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

from ..schemas import SolveRequest, SolveResponse, SolveStep

router = APIRouter(prefix="/api/solve", tags=["solver"])

_TRANSFORMS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)


def _parse(text: str):
    return parse_expr(text, transformations=_TRANSFORMS, evaluate=False)


def _detect_kind(text: str) -> str:
    lowered = text.lower()
    if any(k in lowered for k in ("treuhgolnik", "треуг", "triangle", "пифагор", "гипоте")):
        return "geometry.triangle"
    if any(k in lowered for k in ("круг", "окруж", "circle", "радиус", "radius", "диамет")):
        return "geometry.circle"
    if any(k in lowered for k in ("прямоуголь", "rectangle", "квадрат", "square", "длина", "ширина")):
        return "geometry.rectangle"
    if "интегр" in lowered or "integrate" in lowered or "∫" in lowered:
        return "algebra.integrate"
    if "производ" in lowered or "differentiate" in lowered or "d/dx" in lowered:
        return "algebra.differentiate"
    if "упрост" in lowered or "simplify" in lowered:
        return "algebra.simplify"
    if "разлож" in lowered or "factor" in lowered:
        return "algebra.factor"
    if "=" in text:
        return "algebra.equation"
    return "algebra.evaluate"


_NUMBER_PATTERN = re.compile(r"-?\d+(?:[.,]\d+)?")


def _extract_numbers(text: str) -> list[float]:
    return [float(m.replace(",", ".")) for m in _NUMBER_PATTERN.findall(text)]


def _solve_equation(text: str) -> SolveResponse:
    if text.count("=") != 1:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Уравнение должно содержать один знак =")
    left, right = (part.strip() for part in text.split("="))
    lhs = _parse(left)
    rhs = _parse(right)
    free_vars = sorted((lhs - rhs).free_symbols, key=lambda s: s.name)
    if not free_vars:
        value = simplify(lhs - rhs)
        steps = [
            SolveStep(title="Упрощаем", detail=f"{left} − ({right}) = {value}"),
            SolveStep(title="Проверка", detail="Уравнение без переменных, проверяем тождество."),
        ]
        answer = "Тождество верно" if value == 0 else "Тождество неверно"
        return SolveResponse(kind="algebra.equation", input=text, answer=answer, steps=steps,
                             latex=latex(Eq(lhs, rhs)))
    var = free_vars[0]
    expression = simplify(lhs - rhs)
    factored = factor(expression)
    roots = solve(Eq(lhs, rhs), var, dict=False)
    steps: list[SolveStep] = [
        SolveStep(title="Переносим всё влево", detail=f"{left} − ({right}) = 0  ⇒  {expression} = 0"),
    ]
    if factored != expression:
        steps.append(SolveStep(title="Раскладываем на множители", detail=f"{factored} = 0"))
    if not roots:
        answer = "Решений нет"
    else:
        formatted = ", ".join(f"{var}={r}" for r in roots)
        answer = formatted
        steps.append(SolveStep(title="Корни", detail=formatted))
    return SolveResponse(
        kind="algebra.equation",
        input=text,
        answer=answer,
        steps=steps,
        latex=latex(Eq(lhs, rhs)),
    )


def _solve_simplify(text: str) -> SolveResponse:
    cleaned = re.sub(r"^(упрост(?:и(?:ть)?|и)?|simplify)[:\s]*", "", text, flags=re.IGNORECASE).strip()
    expr = _parse(cleaned or text)
    simplified = simplify(expr)
    expanded = expand(expr)
    steps = [
        SolveStep(title="Исходное", detail=str(expr)),
        SolveStep(title="Раскрываем скобки", detail=str(expanded)),
        SolveStep(title="Упрощаем", detail=str(simplified)),
    ]
    return SolveResponse(
        kind="algebra.simplify",
        input=text,
        answer=str(simplified),
        steps=steps,
        latex=latex(simplified),
    )


def _solve_factor(text: str) -> SolveResponse:
    cleaned = re.sub(r"^(разлож(?:и(?:ть)?)?|factor)[:\s]*", "", text, flags=re.IGNORECASE).strip()
    expr = _parse(cleaned or text)
    factored = factor(expr)
    return SolveResponse(
        kind="algebra.factor",
        input=text,
        answer=str(factored),
        steps=[SolveStep(title="Раскладываем на множители", detail=f"{expr} = {factored}")],
        latex=latex(factored),
    )


def _solve_derivative(text: str) -> SolveResponse:
    cleaned = re.sub(
        r"^(производн(?:ая|ой)?|differentiate|d/dx)[:\s]*", "", text, flags=re.IGNORECASE
    ).strip()
    expr = _parse(cleaned or text)
    free_vars = sorted(expr.free_symbols, key=lambda s: s.name)
    var = free_vars[0] if free_vars else symbols("x")
    derivative = diff(expr, var)
    return SolveResponse(
        kind="algebra.differentiate",
        input=text,
        answer=str(derivative),
        steps=[
            SolveStep(title="Берём производную", detail=f"d/d{var}({expr}) = {derivative}"),
            SolveStep(title="Упрощённый вид", detail=str(simplify(derivative))),
        ],
        latex=latex(derivative),
    )


def _solve_integral(text: str) -> SolveResponse:
    cleaned = re.sub(r"^(интеграл|integrate|∫)[:\s]*", "", text, flags=re.IGNORECASE).strip()
    expr = _parse(cleaned or text)
    free_vars = sorted(expr.free_symbols, key=lambda s: s.name)
    var = free_vars[0] if free_vars else symbols("x")
    antider = integrate(expr, var)
    return SolveResponse(
        kind="algebra.integrate",
        input=text,
        answer=f"{antider} + C",
        steps=[
            SolveStep(title="Находим первообразную", detail=f"∫({expr})d{var} = {antider} + C"),
        ],
        latex=latex(antider),
    )


def _solve_evaluate(text: str) -> SolveResponse:
    expr = _parse(text)
    value = simplify(expr)
    return SolveResponse(
        kind="algebra.evaluate",
        input=text,
        answer=str(value),
        steps=[SolveStep(title="Вычисляем", detail=f"{expr} = {value}")],
        latex=latex(value),
    )


def _solve_triangle(text: str) -> SolveResponse:
    nums = _extract_numbers(text)
    lowered = text.lower()
    steps: list[SolveStep] = []
    if "пифагор" in lowered or "hypoten" in lowered or "гипоте" in lowered:
        if len(nums) < 2:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Укажи два катета: 'пифагор 3 4'")
        a, b = nums[:2]
        c = math.hypot(a, b)
        steps = [
            SolveStep(title="Теорема Пифагора", detail="c² = a² + b²"),
            SolveStep(title="Подставляем", detail=f"c² = {a}² + {b}² = {a**2 + b**2}"),
            SolveStep(title="Извлекаем корень", detail=f"c = √{a**2 + b**2} ≈ {c:.6g}"),
        ]
        return SolveResponse(
            kind="geometry.triangle.pythagoras",
            input=text,
            answer=f"гипотенуза c ≈ {c:.6g}",
            steps=steps,
            latex=rf"c = \\sqrt{{{a}^2 + {b}^2}} = {sympify(a*a + b*b)}^{{1/2}}",
        )
    if len(nums) >= 3:
        a, b, c = nums[:3]
        if a + b <= c or a + c <= b or b + c <= a:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Стороны не образуют треугольник")
        s = (a + b + c) / 2
        area = math.sqrt(s * (s - a) * (s - b) * (s - c))
        perimeter = a + b + c
        steps = [
            SolveStep(title="Стороны", detail=f"a={a}, b={b}, c={c}"),
            SolveStep(title="Полупериметр", detail=f"s = (a+b+c)/2 = {s:.6g}"),
            SolveStep(title="Формула Герона", detail="S = √(s(s−a)(s−b)(s−c))"),
            SolveStep(title="Подставляем", detail=f"S ≈ {area:.6g}"),
            SolveStep(title="Периметр", detail=f"P = a+b+c = {perimeter:.6g}"),
        ]
        return SolveResponse(
            kind="geometry.triangle",
            input=text,
            answer=f"S ≈ {area:.6g}; P = {perimeter:.6g}",
            steps=steps,
        )
    raise HTTPException(
        status.HTTP_400_BAD_REQUEST,
        "Для треугольника укажи 3 стороны (Герон) или используй слово 'пифагор' с 2 катетами.",
    )


def _solve_circle(text: str) -> SolveResponse:
    nums = _extract_numbers(text)
    if not nums:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Укажи радиус или диаметр")
    lowered = text.lower()
    if "диамет" in lowered or "diameter" in lowered:
        d = nums[0]
        r = Rational(d) / 2
    else:
        r = Rational(nums[0])
    area = pi * r * r
    circumference = 2 * pi * r
    return SolveResponse(
        kind="geometry.circle",
        input=text,
        answer=f"S = {area} ≈ {float(area):.6g}; L = {circumference} ≈ {float(circumference):.6g}",
        steps=[
            SolveStep(title="Радиус", detail=f"r = {r}"),
            SolveStep(title="Площадь", detail=f"S = πr² = {area}"),
            SolveStep(title="Длина окружности", detail=f"L = 2πr = {circumference}"),
        ],
        latex=rf"S = \\pi \\cdot {r}^2,\\; L = 2\\pi\\cdot {r}",
    )


def _solve_rectangle(text: str) -> SolveResponse:
    nums = _extract_numbers(text)
    if len(nums) < 1:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Укажи длину и ширину")
    if len(nums) == 1 or "квадрат" in text.lower() or "square" in text.lower():
        a = nums[0]
        area = a * a
        perim = 4 * a
        return SolveResponse(
            kind="geometry.square",
            input=text,
            answer=f"S = {area:.6g}; P = {perim:.6g}",
            steps=[
                SolveStep(title="Сторона", detail=f"a = {a}"),
                SolveStep(title="Площадь", detail=f"S = a² = {area:.6g}"),
                SolveStep(title="Периметр", detail=f"P = 4a = {perim:.6g}"),
            ],
        )
    a, b = nums[:2]
    area = a * b
    perim = 2 * (a + b)
    diag = math.hypot(a, b)
    return SolveResponse(
        kind="geometry.rectangle",
        input=text,
        answer=f"S = {area:.6g}; P = {perim:.6g}; d ≈ {diag:.6g}",
        steps=[
            SolveStep(title="Стороны", detail=f"a = {a}, b = {b}"),
            SolveStep(title="Площадь", detail=f"S = a·b = {area:.6g}"),
            SolveStep(title="Периметр", detail=f"P = 2(a+b) = {perim:.6g}"),
            SolveStep(title="Диагональ", detail=f"d = √(a²+b²) ≈ {diag:.6g}"),
        ],
    )


_HANDLERS = {
    "algebra.equation": _solve_equation,
    "algebra.simplify": _solve_simplify,
    "algebra.factor": _solve_factor,
    "algebra.differentiate": _solve_derivative,
    "algebra.integrate": _solve_integral,
    "algebra.evaluate": _solve_evaluate,
    "geometry.triangle": _solve_triangle,
    "geometry.circle": _solve_circle,
    "geometry.rectangle": _solve_rectangle,
}


@router.post("", response_model=SolveResponse)
async def solve_problem(payload: SolveRequest) -> SolveResponse:
    text = payload.problem.strip()
    if not text:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Пустой запрос")
    kind = payload.kind if payload.kind and payload.kind != "auto" else _detect_kind(text)
    handler = _HANDLERS.get(kind)
    if not handler:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Неизвестный тип задачи: {kind}")
    try:
        return handler(text)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Не удалось решить: {exc}") from exc


# unused imports for type-checkers / future expansion
_ = sqrt
