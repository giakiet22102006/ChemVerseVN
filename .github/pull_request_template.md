## Summary

<!-- Briefly describe what this PR changes and why. Link related issue(s). -->
- Closes #

## Type of Change

- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] New feature (non-breaking change adding functionality)
- [ ] Security hardening / dependency update
- [ ] Refactor / clean-code / performance optimization
- [ ] Documentation / CI / DevOps

## Security & Architecture Checklist

- [ ] No secrets, tokens, or PII committed to code or logs (`src/lib/observability.ts` redaction preserved)
- [ ] All new/modified `/api/admin/**`, `/api/teacher/**`, `/api/student/**`, and `/api/classrooms/**` routes enforce `requireAuthenticatedSession` + strict RBAC / IDOR ownership checks
- [ ] Exam routes do not leak answer keys (`correctOption`, `isTrue`, `shortAnswerValue`) during active attempts and preserve Socratic AI anti-cheat guards
- [ ] Public auth/mutation routes respect distributed rate limiting (`src/middleware.ts` & `src/lib/redis.ts`)
- [ ] Database schema changes include a versioned Prisma migration (`prisma/migrations/`) and avoid destructive data loss

## Verification Evidence

<!-- Paste actual command outputs or screenshots — never claim tests pass without running them. -->
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run lint` passes
- [ ] `npm run test` passes (102+ tests)
- [ ] `npm run build` passes
- [ ] Manual / browser smoke tested on Desktop & Mobile (if UI-facing)

## Blast Radius & Rollback Plan

- **Affected areas:** <!-- e.g. exam grading engine, classroom proctoring, 3D molecular studio, middleware CSP -->
- **Rollback steps:** <!-- e.g. revert PR commit; no destructive DB migration -->
