# JobCaptain AI customer release

## Scope of this version

The current GitHub application has been merged into the existing Replit web,
Node API and Expo apps while preserving the patched dependency versions.
The separate legacy Cloudflare Worker is not the full Node application and is
not the destination for customer job automation.

- Job discovery uses public employer career boards. It does not submit forms
  on Indeed, Bayt or Naukrigulf. LinkedIn email-me, on the 09:00 and 18:00 scan
  when `AQION_LINKEDIN_LI_AT` is set, emails the user a draft DM and does not
  message the poster. LinkedIn auto-DM is off unless `AQION_LINKEDIN_AUTO_DM`
  is set, is capped at 5 a day, and can restrict or ban the account under
  LinkedIn's terms.
- Matching and tailored material are based on the real CV. Low-fit jobs stay
  visible. Scheduled auto-preparation queues an application for review.
  Unattended email is off unless `AQION_EMAIL_APPLY_AUTO_SEND` is enabled.
  When it is on, the scheduled scan sends queued applications that clear the
  match threshold, through Resend, with the daily cap, duplicate skip, and
  recipient check described in the README. It does not submit forms on job portals.
- Users can open prepared email in their own email app. Saving directly to
  Gmail/Outlook Drafts requires the respective OAuth application and consent.
  Saving a draft does not send it.
- Manual Send now is a separate, explicitly approved Resend action.
  No test should call the real Resend API.
- Interview Coach takes role and job description, plus optional company,
  location and language, researches public interview guidance and saves exactly
  50 distinct questions with answer frameworks and follow-ups. Questions are
  preparation, not a promise of what an employer will ask.
- Only role, company and location are used in web research. The full description
  is used to prepare questions, not passed as a web search query.
- Portfolio Vitae stores the customer's structured content and can generate a
  factual introduction. It never supplies someone else's experience or projects.
  Draft changes stay private until explicitly published. Publication replaces a
  separate snapshot. Unpublishing removes public access while retaining the draft.

## Release gates

### Application and database

1. Run `pnpm install --frozen-lockfile`, `pnpm run typecheck:libs`,
   `pnpm --filter @workspace/api-server typecheck`,
   `pnpm --filter @workspace/hirerun typecheck`,
   `pnpm --filter @workspace/jobcaptain-mobile typecheck` and
   `pnpm --filter @workspace/api-server test`.
   The unrelated design-canvas weather template currently fails the workspace-wide
   typecheck; it is not included in the customer application build.
2. Apply the mailbox migration, if not already present
   (`docs/migrations/0002_mailbox_jobs.sql`), then the additive
   `docs/migrations/0003_career_tools.sql`, then
   `docs/migrations/0004_linkedin_alerts.sql`, through the intended host's migration
   process. On Replit, review the database schema changes during publishing.
   Development schema changes are already applied. Do not manually apply them to
   production without reviewing the publishing migration.
3. Exercise portfolio create/edit/reload/publish/private-edit/unpublish/delete and
   cross-account access with test users. Delete test public pages afterward.
4. Exercise Interview Coach generation, source links, saved sessions, progress
   persistence, and deletion. Generation can take several minutes; do not make
   clients or proxies cut off the request before it completes.
5. Keep `LOCAL_PREVIEW_USER_ID` unset in deployment. Production code ignores the
   local preview authentication bypass even if this variable is accidentally set.
6. Keep user routes private with `Cache-Control: private, no-store`. Portfolio
   public responses are also no-store to respect unpublication.

The dependency audit found no high or critical issues. Two moderate advisories
remain in Expo CLI's `glob`/`minimatch` tooling. Their advertised fixes cross
major versions; use an Expo-supported upgrade rather than overriding major
toolchain dependencies blindly. Preserve pnpm's release-age protection.

### Scheduling and delivery

For guaranteed unattended schedules, use an always-running API instance, or
configure a trusted scheduler to call `POST /api/internal/jobs/tick` with the
`x-cron-secret` header. `CRON_SECRET` must be stored securely at both ends. The
existing Autoscale deployment may sleep; catch-up-on-open is not the same as a
guaranteed 09:00/18:00 run. Do not claim exact-time automation until this is set.

Resend needs a connected integration or `RESEND_API_KEY` plus
`RESEND_FROM_EMAIL` and a verified sender domain. Manual Send now stays
disabled when these are missing. Unattended auto-send also requires
`AQION_EMAIL_APPLY_AUTO_SEND` and is off by default. The API serializes manual
sends per customer, enforces the daily cap and uses a stable provider
idempotency key per email. A lost provider response still requires checking
the provider delivery log before a later retry; provider idempotency retention
is not an indefinite delivery ledger.

Gmail/Outlook Drafts need:

- `TOKEN_ENCRYPTION_KEY` — a securely generated 32-byte base64 key.
- `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`,
  `GOOGLE_OAUTH_REDIRECT_URI`.
- `MICROSOFT_OAUTH_CLIENT_ID`, `MICROSOFT_OAUTH_CLIENT_SECRET`,
  `MICROSOFT_OAUTH_REDIRECT_URI`.

Register the exact production callbacks
`https://<customer-domain>/api/mailboxes/gmail/callback` and
`https://<customer-domain>/api/mailboxes/outlook/callback` with the providers.
Set `PUBLIC_APP_URL` to the verified customer origin so the web consent callback
returns to the deployed app, not the development fallback.
Provider verification/consent approval may be necessary for public customers.
Keep the UI's unconfigured states until a real consent flow succeeds. Do not
claim a customer mailbox is connected based on a mocked test.

### Domain and publishing

The user confirmed the existing address `jobcaptain.aqionlabs.ai`.
The zone's wildcard Worker currently catches it and returns HTTP 403; there is
no exact JobCaptain DNS record, Worker route or custom domain. Do not modify the
wildcard route or other AqionLabs products. A verified direct Replit binding is
needed before switching this hostname to the full app.
Keep the full API on its existing Replit host; do not point customers at the
old limited Worker/D1 fixture deployment.

1. Add the confirmed hostname in Replit Publishing > Domains.
2. Copy the exact A record and TXT verification values Replit provides.
3. Add those records in Cloudflare, DNS-only. Do not guess the verification
   token, copy another hostname's token, or substitute a development URL.
4. Wait for verification and TLS, then publish the reviewed build. Publishing is
   initiated by the project owner in the Replit UI.
5. Verify sign-in and a real test user's workflow on the customer hostname.
   Check the provider callback URLs and approved origins there.

### Mobile release

Keep bundle identifiers `ai.aqionlabs.jobcaptain`. The light interface uses the
website's professional design language. Verify on physical Android and iOS
devices, including biometrics, document sharing, keyboard behavior and deep links.
New native store binaries are needed for the redesigned screens.
Configure `EXPO_PUBLIC_DOMAIN` with the verified published server hostname and
the managed public Clerk key in the native build environment. Never bundle a
secret Clerk key. The verification exports used development settings; they are
not customer store binaries.

Review the privacy/terms copy for the operator's legal requirements. Confirm the
actual enabled sign-in providers, privacy declarations and store listing before
store submission. A functioning web preview is not App Store or Play approval.

## Security checks in this update

- Production cannot opt into the local preview authentication bypass.
- New private endpoints require the existing Clerk customer identity.
- All session/portfolio operations are scoped to that customer.
- Public portfolio endpoints return only explicitly published content.
- Portfolio URL fields reject executable schemes and embedded credentials.
- AI generation is validated and rate-limited. An incomplete/repeated question
  pack is rejected instead of being saved as a completed session.
- Account deletion cascades to interview sessions and portfolio content.

## Verification completed

- Customer API, web and mobile typechecks and shared-library typecheck passed.
- 35 API/auth regression checks passed.
- Web production build and iOS, Android and web Expo exports passed.
- A live Interview Coach run returned 50 distinct questions, all six question
  categories and live-research citations.
- Browser tests confirmed portfolio persistence, publication consent, separate
  private/public snapshots, cross-account isolation, unpublication and deletion.
- Browser tests confirmed interview filtering, expandable answer guidance,
  persisted practice progress, cross-account denial and deletion.
- Public portfolio layout was checked at desktop and phone widths. Native
  sign-in was visually checked; signed-in native journeys and physical-device
  behavior have not been end-to-end verified.
- Test portfolios and interview packs were removed. Only isolated synthetic
  test identities remain; no email was sent.
