# Agent log

## 2026-12-23 — exact-head inventory evidence correction
- Base: 3b7a5f90ba2a763a301516f1cef11f70009b1d5d.
- What/why: stale, contradictory or mismatched live-head observations could previously be marked VERIFIED. Require explicit headMatch, exact live head, and bounded nonfuture observation; downgrade unverifiable criteria. No authority or receipt contract bypass.
- Evidence: 19 local engine tests passed, including stale/future/malformed timestamps, missing/mismatched head, verified matrix and matching fresh inventory. Hosted exact-head checks and independent approval pending; no runtime certification.
- Rollback: if eventually merged with approval, revert the reviewed candidate commit via protected GitHub PR; do not force-push or delete work.
- Founder feedback: open separate protected draft, proof before claim, no changes before delivered Step 1 audit. No $1 introductory offers, prices or activation changes.
