# Security Policy

## Reporting a vulnerability

Report security vulnerabilities privately to **jaferm@aqionlabs.com**.

Do not open a public GitHub issue for a suspected vulnerability. Do not include
secrets, session tokens, database URLs, CV text, or other people's contact
details in the email. Describe the impact, the steps to reproduce, and the
commit or version you tested.

You should receive an acknowledgement within a few days. Please give the
maintainers time to investigate before any public disclosure.

## Supported versions

Security fixes land on the default branch. This repository does not publish
versioned releases yet.

## Secrets

API keys, OAuth client secrets, database URLs that contain passwords, and
mailbox encryption keys belong in an untracked `.env` file or in the host's
secret manager. `.env.example` lists the variable names with empty values.

`EXPO_PUBLIC_*` and `VITE_*` values are baked into the client. Only publishable
keys belong there.
