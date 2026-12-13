---
name: Aqion JobHunter AI mobile decisions
description: Product rules for the Aqion JobHunter AI Expo app and recruiter-email outbox.
---
- The user replaced the dark graffiti direction with a lighter, professional app using the website's design language.
  **Why:** the user explicitly requested the redesign for the customer release.
  **How to apply:** keep web and native visually consistent; do not restore the earlier dark-only/acid-lime brand.
- Email sending mode is "Both": automatic server send via Resend (replies go to the user) and one-tap send from the phone's own mail app with the tailored CV PDF attached.
- Outbox shows only real sends; own-email sends are marked sent only after the mail app reports sent or the user confirms.
- No FLAG_SECURE screenshot blocking: users must be able to screenshot/share their outbox. Privacy is handled by showcase mode (masks recruiter addresses) and an app-switcher cover.
**Why:** user wants people to show their outbox to others; truthful-only rule from the user.
**How to apply:** keep these when changing outbox, sharing or security features.
