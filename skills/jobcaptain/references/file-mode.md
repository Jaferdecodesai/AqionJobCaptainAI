# File mode

File mode is the same workflow as Universal Zero-Config Mode. Use it when the MCP server is not connected. Say that the claim check is prompt-guided.

1. Use the pasted master CV, or read `~/.jobcaptain/cv/master.md` if the user points you at local files.
2. Score with the rubric in `SKILL.md` and quote the CV line for every match.
3. Draft the CV or letter from those lines only. Cite the source line. If a sentence is not supported, delete it and say it was removed.
4. Leave Yes/No, legal, visa, salary, and unknown questions unanswered.
5. Do not fetch LinkedIn. Do not send email. Hand the draft to the user.
6. Return a Markdown tracker table. If local files exist, the user can also record the application in `tracker/tracker.json` after they submit it themselves.

The self-contained instructions are in `JOBCAPTAIN-PROMPT.md`.
