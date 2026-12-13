# Mailbox drafts

Aqion JobHunter AI saves an approved cover letter and the tailored CV PDF into the customer's own Gmail or Outlook Drafts folder. It does not send that message.

## Customer flow

1. Connect Gmail or Outlook. The browser goes to the provider. The server stores the refresh token encrypted.
2. Create a local application email from a match or hiring post.
3. Choose **Save to Gmail Drafts** or **Save to Outlook Drafts**.
4. Open the mailbox drafts folder and send it yourself, or mark **I sent this** after you do.

Statuses stay separate:

| Stage | Meaning |
| --- | --- |
| Local draft | Only in Aqion JobHunter AI. |
| Provider draft | In Gmail or Outlook Drafts. Not sent. |
| Submitted | You confirmed you sent it. Aqion JobHunter AI did not send it. |
| Sent by Aqion JobHunter AI | The older Aqion JobHunter AI address send, only if Resend is configured and you press Send now. |

A second save updates the same provider draft instead of creating another one. A failed save stays failed, records an audit line, and queues a retry for provider outages. Tokens are deleted on disconnect. Drafts already in the mailbox are left there.

## Server settings

See `.env.example`. Redirect URIs:

- `https://<api-host>/api/mailboxes/gmail/callback`
- `https://<api-host>/api/mailboxes/outlook/callback`

Google Cloud: OAuth client, consent screen, scope `https://www.googleapis.com/auth/gmail.compose` plus email. This scope needs Google verification before unknown users can connect.

Microsoft Entra: application registration, redirect URI, delegated `Mail.ReadWrite`, `User.Read`, and `offline_access`.

`TOKEN_ENCRYPTION_KEY` must be 32 bytes, base64. Without it the API reports the mailbox as not configured and refuses to store tokens.

## Not live until you test it

Unit tests mock the provider HTTP calls and check the MIME body and PDF attachment. They do not talk to Google or Microsoft. The UI says "Authorized. No draft has been saved" until a real save succeeds.
