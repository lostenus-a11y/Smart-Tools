# Smart Tools Backend

FastAPI backend providing:

- Email-verified user registration & JWT auth
- Calculator history
- Translator proxy (MyMemory)
- Algebra & geometry solver (sympy)
- Real-time currency & Bitcoin rates

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

Environment:

- `GMAIL_USER`, `GMAIL_APP_PASSWORD` — SMTP credentials. If unset, codes are printed to logs (dev mode).
- `JWT_SECRET` — secret key for tokens (defaults to dev key).
- `DATABASE_URL` — SQLAlchemy URL (defaults to `sqlite+aiosqlite:///./smart_tools.db`).
- `FRONTEND_ORIGIN` — CORS origin (defaults to `*`).
