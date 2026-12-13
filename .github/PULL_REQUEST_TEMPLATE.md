## Summary

What changed, and why.

## How to test

- [ ] `pnpm --filter @workspace/api-server test`
- [ ] `pnpm run typecheck:libs`
- [ ] `pnpm --filter @workspace/api-server --filter @workspace/hirerun --filter @workspace/jobcaptain-mobile run typecheck`
- [ ] Other:

## Checklist

- [ ] No secrets, CVs, or personal contact data are added
- [ ] New environment variables are documented in `.env.example` with empty values
- [ ] Generated API client or Zod files were regenerated, or were left untouched
- [ ] The change respects site terms and does not send mail without a person's approval
