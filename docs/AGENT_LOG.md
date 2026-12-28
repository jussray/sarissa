# Agent log

## 2026-12-23 — exact-head inventory evidence correction
- Base: 3b7a5f90ba2a763a301516f1cef11f70009b1d5d.
- What/why: stale, contradictory or mismatched live-head observations could previously be marked VERIFIED. Require explicit headMatch, exact live head, and bounded nonfuture observation; downgrade unverifiable criteria. No authority or receipt contract bypass.
- Evidence: 19 local engine tests passed, including stale/future/malformed timestamps, missing/mismatched head, verified matrix and matching fresh inventory. Hosted exact-head checks and independent approval pending; no runtime certification.
- Rollback: if eventually merged with approval, revert the reviewed candidate commit via protected GitHub PR; do not force-push or delete work.
- Founder feedback: open separate protected draft, proof before claim, no changes before delivered Step 1 audit. No $1 introductory offers, prices or activation changes.

## 2026-12-28 — existing welcome motion polish only (local candidate)
- Base: 10304c0565ad1cd93ef8023c1854e0c4a458e2c9. Original welcome scene, imagery, controls, layout and audio unchanged. Founder revised direction: leave welcome as-is, do not integrate generated video; preserve private render separately.
- What/why: animation phase previously used absolute RAF timestamps, creating large jumps after tab/motion suspension or long frame stalls. Advance visible phase only with bounded steps; restore specific reduced-motion CSS override for existing desktop button transitions.
- Evidence: same four focused animation/reduced-motion regressions fail against unpatched source and pass after, along with all seven existing audio/navigation fixtures (11/11). Hosted CI/browser visual verification still required.
- Rollback: revert the reviewed polish source commit via existing protected release lane. No remote writes, deployment, media assets, route changes or activation performed.
