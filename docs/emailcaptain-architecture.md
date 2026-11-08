# EmailCaptain — architecture note

Do not build this yet. It is the handover for the sibling product after JobCaptain is in customers' hands.

EmailCaptain triages a mailbox the customer has connected, helps them clean junk with a reversible review, reminds them about important mail, and writes replies as drafts in the original mailbox. It does not send, delete permanently, or move mail without a review the customer can undo.

## Pricing to keep

- AED 50 / month: one mailbox.
- AED 100 / month: three mailboxes.

Same commercial shape as JobCaptain's AED 50 / AED 100 plans. Payments are still not implemented.

## Reuse from JobCaptain

| Piece | Reuse |
| --- | --- |
| Sign-in | Clerk, same tenant model (`users.id` on every row). |
| OAuth | The mailbox connection, encrypted refresh tokens, single-use state, disconnect, and audit tables. |
| Provider clients | Gmail and Outlook token refresh. Add read scopes only for EmailCaptain, in a separate OAuth client so JobCaptain's compose-only consent stays narrow. |
| Draft writer | The same "create or update a draft, never call send" rule. EmailCaptain drafts are replies, not job applications, and they do not attach a CV unless the customer adds one. |
| Jobs | `background_jobs` for reminder scans and reversible cleanup batches. |
| Web shell | The beige JobCaptain web system if the audience is the same. A separate name and mark, not a reskin that hides which product is which. |
| Android | The JobCaptain Expo app is the pattern: Android Studio project via prebuild, not a store submission. |

## Product rules

- Junk cleanup proposes a folder or label change. The customer confirms a batch. Undo restores the previous folder for a defined window. No permanent delete in the first version.
- Important-mail reminders are based on mail the customer marked important, or on a rule they wrote. The product does not invent urgency.
- Reply drafts quote the real thread and do not invent facts, dates, or promises. The customer sends from Gmail or Outlook.
- Tenant isolation matches JobCaptain: every query filters by the signed-in user. One mailbox token never serves another customer.
- Scopes for reading mail (`gmail.readonly` or Microsoft `Mail.Read`) are a different, heavier consent than JobCaptain. Do not add them to the JobCaptain OAuth client.

## Suggested first slice

1. New OAuth client and a `product` column on `mailbox_connections` so JobCaptain and EmailCaptain tokens are not interchangeable.
2. List recent messages the granted scope can see, with a local triage state: keep, junk, important.
3. Reversible junk batch: apply a label, store the previous label, undo from the audit row.
4. Reminder rows for messages the customer marked important and has not opened again.
5. Reply draft in the provider, using the same idempotency and "not sent" status as JobCaptain.

That slice is enough to charge for one mailbox versus three without building a second mail server.
