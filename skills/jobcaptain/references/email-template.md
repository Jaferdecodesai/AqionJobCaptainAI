# Email and cover letter

Both are drafts. JobCaptain writes local files only after the user confirms an email draft. It never sends mail.

## Shape

Three short parts, about 250 words or fewer:

1. Opener: the role and company, tied to the posting's main problem.
2. Two or three proof points copied or lightly rephrased from the master CV, each with an outcome that already appears there.
3. One specific reason for this company and a call to talk.

## Do not write

- "Perfect fit", "passionate", "leverage", "synergy", or "results-driven".
- A number, employer, title, date, certification, or tool that is not in the master CV or claims ledger.
- A claim that the message was sent.

## Files

`commit_email_draft` writes `letters/<job_id>.md` and `letters/<job_id>.eml` with `X-Unsent: 1`. The user copies the text into their own mailbox or opens it as a draft.

A cover letter uses the same shape. Run `check_claims` on it and let the user copy it. There is no cover-letter send tool.

## Cover letter limits

At most three paragraphs: who the candidate is in relation to the role's problem, two or three proof points, and one reason for this company plus a request to talk. Check the company spelling against the posting.
