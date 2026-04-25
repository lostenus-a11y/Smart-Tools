# Smart Tools

Полнофункциональный веб-сервис: умный калькулятор, переводчик,
решатель задач по алгебре и геометрии, и курсы валют + Bitcoin
в реальном времени. Регистрация — только с подтверждением кода
на реальную почту, чтобы исключить выдуманные аккаунты.

## Стек

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + framer-motion + react-router
- **Backend:** FastAPI + SQLAlchemy 2.0 (async) + SQLite + sympy
- **Email:** Gmail SMTP (через App Password). Без креденшелов работает в DEV-режиме (код выводится в логи).
- **Курсы валют:** Frankfurter (ECB) + open.er-api.com
- **Bitcoin:** CoinGecko
- **Перевод:** MyMemory API

## Быстрый старт

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -e .
export GMAIL_USER="you@gmail.com"          # опционально
export GMAIL_APP_PASSWORD="xxxx xxxx ..."   # опционально
export JWT_SECRET="$(openssl rand -hex 32)" # опционально
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173 (proxy /api -> :8000)
```

## Структура

```
smart-tools/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI entrypoint
│   │   ├── config.py         # env config
│   │   ├── database.py       # async SQLAlchemy
│   │   ├── models.py         # User, VerificationCode
│   │   ├── schemas.py        # Pydantic models
│   │   ├── security.py       # bcrypt, JWT
│   │   ├── deps.py           # auth dependency
│   │   ├── email_service.py  # SMTP
│   │   └── routers/
│   │       ├── auth.py       # /api/auth/{register,verify,login,resend,me}
│   │       ├── calculator.py # /api/calc
│   │       ├── translator.py # /api/translate
│   │       ├── solver.py     # /api/solve  (algebra + geometry)
│   │       └── rates.py      # /api/rates  (FX + BTC)
│   └── pyproject.toml
└── frontend/
    ├── src/
    │   ├── api.ts
    │   ├── App.tsx
    │   ├── context/AuthContext.tsx
    │   ├── components/{Layout,ProtectedRoute}.tsx
    │   └── pages/
    │       ├── LandingPage.tsx
    │       ├── LoginPage.tsx
    │       ├── RegisterPage.tsx
    │       ├── CalculatorPage.tsx
    │       ├── TranslatorPage.tsx
    │       ├── SolverPage.tsx
    │       └── RatesPage.tsx
    └── package.json
```

## Деплой

- **Frontend** — статический Vite-билд (`npm run build` → `dist/`)
- **Backend** — FastAPI; деплоится как Docker-контейнер на Fly.io
  (или любой ASGI-хост: Railway, Render, Heroku и т. п.)

При деплое задай переменные окружения:

| Переменная           | Назначение                                    |
| -------------------- | ---------------------------------------------- |
| `GMAIL_USER`         | Gmail-адрес отправителя                        |
| `GMAIL_APP_PASSWORD` | Gmail App Password (16 символов)               |
| `JWT_SECRET`         | Секрет для подписи токенов                     |
| `FRONTEND_ORIGIN`    | Origin фронтенда (для CORS), напр. `https://…` |

Для frontend нужно собрать с `VITE_API_BASE_URL=https://your-backend.example.com`.

## Безопасность

- Пароли хешируются `bcrypt`.
- JWT с алгоритмом HS256, дефолтный TTL — 7 дней.
- Email подтверждается 6-значным кодом, действительным 15 минут.
- Без подтверждения email вход блокируется.
