#!/usr/bin/env python3
"""Reference inbox triage. Classifies unseen mail and saves drafts. Never sends.

Environment:
  GMAIL_EMAIL, GMAIL_APP_PASS
  HOSTINGER_EMAIL, HOSTINGER_PASS
  OUTLOOK_ACCESS_TOKEN
"""

from __future__ import annotations

import imaplib
import os
from email.message import EmailMessage

LABELS = ("RECRUITER", "INVESTOR", "RFP_LEAD", "CLIENT", "NEWSLETTER", "SPAM")


def classify(subject: str, sender: str) -> str:
    text = f"{subject} {sender}".lower()
    if "unsubscribe" in text or "newsletter" in text:
        return "NEWSLETTER"
    if "rfp" in text or "proposal" in text:
        return "RFP_LEAD"
    if "invest" in text:
        return "INVESTOR"
    if "hiring" in text or "interview" in text or "application" in text:
        return "RECRUITER"
    if "invoice" in text or "client" in text:
        return "CLIENT"
    return "SPAM"


def save_draft(imap: imaplib.IMAP4_SSL, draft: EmailMessage) -> None:
    imap.append("Drafts", "\\Draft", None, draft.as_bytes())


def check_imap(host: str, user: str, password: str) -> list[dict[str, str]]:
    found: list[dict[str, str]] = []
    with imaplib.IMAP4_SSL(host, 993) as imap:
        imap.login(user, password)
        imap.select("INBOX")
        _, data = imap.search(None, "UNSEEN")
        for message_id in (data[0] or b"").split():
            _, fetched = imap.fetch(message_id, "(BODY.PEEK[HEADER.FIELDS (FROM SUBJECT)])")
            header = fetched[0][1].decode("utf-8", "replace") if fetched and fetched[0] else ""
            label = classify(header, header)
            found.append({"id": message_id.decode(), "label": label, "sent": "false"})
            if label == "RECRUITER":
                draft = EmailMessage()
                draft["Subject"] = "Re: application"
                draft.set_content("Thank you for the reply. I am happy to continue the conversation.")
                save_draft(imap, draft)
    return found


def main() -> None:
    print("Dry triage only. Replies are saved as drafts and are never sent.")
    print({"outlook_configured": bool(os.environ.get("OUTLOOK_ACCESS_TOKEN")), "labels": LABELS})
    gmail_user = os.environ.get("GMAIL_EMAIL")
    gmail_pass = os.environ.get("GMAIL_APP_PASS")
    if gmail_user and gmail_pass and os.environ.get("JOBCAPTAIN_IMAP_LIVE") == "true":
        print(check_imap("imap.gmail.com", gmail_user, gmail_pass))
    hostinger_user = os.environ.get("HOSTINGER_EMAIL")
    hostinger_pass = os.environ.get("HOSTINGER_PASS")
    if hostinger_user and hostinger_pass and os.environ.get("JOBCAPTAIN_IMAP_LIVE") == "true":
        print(check_imap("imap.hostinger.com", hostinger_user, hostinger_pass))


if __name__ == "__main__":
    main()
