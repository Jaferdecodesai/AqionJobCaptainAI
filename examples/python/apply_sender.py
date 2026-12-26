#!/usr/bin/env python3
"""Reference sender for a local cron or VPS. Dry-run is the default.

Credentials and model settings come from the environment:
  LLM_API_KEY, LLM_MODEL,
  GMAIL_EMAIL, GMAIL_APP_PASS,
  HOSTINGER_EMAIL, HOSTINGER_PASS

This script never logs in to LinkedIn and never fetches linkedin.com.
"""

from __future__ import annotations

import os
import random
import re
import smtplib
import ssl
from email.message import EmailMessage

EMAIL_RE = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.I)
DAILY_CAP = min(20, max(1, int(os.environ.get("JOBCAPTAIN_DAILY_SEND_CAP", "15"))))


def extract_emails(text: str) -> list[str]:
    seen: set[str] = set()
    found: list[str] = []
    for match in EMAIL_RE.findall(text):
        email = match.lower()
        if email not in seen:
            seen.add(email)
            found.append(email)
    return found


def tailor_bullets(master_lines: list[str], keywords: list[str]) -> list[str]:
    bullets: list[str] = []
    for line in master_lines:
        clean = line.strip().lstrip("- ").strip()
        if not clean:
            continue
        if any(keyword.lower() in clean.lower() for keyword in keywords) or not keywords:
            bullets.append(f"- {clean} [source: {clean}]")
    return bullets


def cover_letter(role: str, company: str, bullets: list[str]) -> str:
    proofs = " ".join(bullet.split(" [source:")[0].lstrip("- ") for bullet in bullets[:3])
    body = (
        f"Hello, I am writing about the {role} role at {company}. "
        f"{proofs} "
        "I would welcome a short conversation about the role."
    )
    words = body.split()
    if len(words) > 170:
        body = " ".join(words[:170])
    return body


def send_mail(message: EmailMessage, dry_run: bool = True) -> str:
    if dry_run or os.environ.get("JOBCAPTAIN_SEND_ENABLED") != "true":
        return "dry_run"
    host = "smtp.gmail.com" if os.environ.get("GMAIL_EMAIL") else "smtp.hostinger.com"
    user = os.environ.get("GMAIL_EMAIL") or os.environ.get("HOSTINGER_EMAIL")
    password = os.environ.get("GMAIL_APP_PASS") or os.environ.get("HOSTINGER_PASS")
    if not user or not password:
        raise SystemExit("Set Gmail or Hostinger environment variables before a real send.")
    context = ssl.create_default_context()
    with smtplib.SMTP_SSL(host, 465, context=context) as smtp:
        smtp.login(user, password)
        smtp.send_message(message)
    return "sent"


def spacing_seconds() -> int:
    return random.randint(180, 420)


def main() -> None:
    sample = "Hiring a Platform Engineer. Contact recruiter@example.com"
    print({"emails": extract_emails(sample), "daily_cap": DAILY_CAP, "dry_run": True, "spacing": spacing_seconds()})
    print("LLM_MODEL is read from the environment and is not hardcoded.")
    _ = os.environ.get("LLM_API_KEY"), os.environ.get("LLM_MODEL")


if __name__ == "__main__":
    main()
