"""Send verification emails via Gmail SMTP, or log in dev mode."""

from __future__ import annotations

import logging
import smtplib
import ssl
from email.message import EmailMessage

from .config import settings

log = logging.getLogger("email")


_TEMPLATE_HTML = """\
<!doctype html>
<html lang="ru">
  <body style="margin:0;padding:32px;background:#0b0d12;font-family:'Segoe UI',Roboto,sans-serif;color:#e8eaf2;">
    <div style="max-width:480px;margin:0 auto;background:linear-gradient(160deg,#1a1d29,#101218);border-radius:20px;padding:32px;border:1px solid #2a2f40;">
      <h1 style="margin:0 0 8px;font-size:22px;background:linear-gradient(90deg,#7c5cff,#22d3ee);-webkit-background-clip:text;color:transparent;">Smart Tools</h1>
      <p style="opacity:.8;margin:0 0 20px;">Подтверждение регистрации</p>
      <p style="margin:0 0 16px;">Привет, {name}!</p>
      <p style="margin:0 0 16px;">Твой код подтверждения:</p>
      <div style="font-size:32px;letter-spacing:8px;font-weight:700;text-align:center;padding:16px;border-radius:12px;background:#0e1018;border:1px solid #2a2f40;color:#22d3ee;">{code}</div>
      <p style="margin:20px 0 0;font-size:13px;opacity:.6;">Код действителен {ttl} минут. Если ты не запрашивал регистрацию — просто проигнорируй это письмо.</p>
    </div>
  </body>
</html>
"""


def send_verification_code(*, to_email: str, code: str, name: str = "") -> bool:
    """Returns True if a real email was sent. False = dev mode (logged)."""

    subject = f"Smart Tools — код подтверждения {code}"
    body_text = (
        f"Привет, {name or to_email}!\n\n"
        f"Твой код подтверждения: {code}\n"
        f"Код действителен {settings.code_ttl_minutes} минут.\n\n"
        "Если ты не запрашивал регистрацию — просто проигнорируй это письмо."
    )
    body_html = _TEMPLATE_HTML.format(
        name=name or "друг",
        code=code,
        ttl=settings.code_ttl_minutes,
    )

    if not settings.gmail_user or not settings.gmail_app_password:
        log.warning(
            "[DEV MODE] SMTP credentials missing; verification code for %s = %s",
            to_email,
            code,
        )
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"Smart Tools <{settings.gmail_user}>"
    msg["To"] = to_email
    msg.set_content(body_text)
    msg.add_alternative(body_html, subtype="html")

    context = ssl.create_default_context()
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=20) as smtp:
        smtp.ehlo()
        smtp.starttls(context=context)
        smtp.ehlo()
        smtp.login(settings.gmail_user, settings.gmail_app_password)
        smtp.send_message(msg)
    log.info("Verification email sent to %s", to_email)
    return True
