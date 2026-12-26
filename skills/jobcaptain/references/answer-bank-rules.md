# Answer bank rules

`prepare_portal_answers` reads `answer-bank.yaml`. It never guesses.

## Always ask

These land in `needs_user` and `open_questions`, even when a stored suggestion exists:

- Yes/No questions
- Legal and background-check questions
- Visa and sponsorship questions
- Salary and compensation questions
- Anything the bank cannot answer (`unknown`)

Show a stored suggestion as a suggestion. The answer stays empty until the user provides it.

## What may be filled

A text answer is filled only when a bank entry matches, `always_ask` is false, and the question is not one of the types above. Text answers stay within 300 characters. If the form has options, use an option only when it matches the stored answer exactly. Otherwise ask the user.

Years of experience are integers already present in the master CV. Locations use full names. Do not invent work authorization.
