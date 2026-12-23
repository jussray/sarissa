# Sarissa assessment engine (lifecycle stage 3)

Sarissa's first executable form. Until now Sarissa existed as a site + skill
package; this engine is the working assessment stage of the Juss & Co
cybersecurity lifecycle (Protect Me 2 detects, Sarissa assesses, Medusa
scrutinizes, Aegis remediates).

## What it does

`src/scorer.mjs` scores one audit matrix row (portfolio `matrix.json` /
`matrix-re-audit.json` shape) across seven risk dimensions — evidence shape,
auth/tenancy, tests, CI, deployment binding, recovery, billing exposure —
with explicit, total scoring rules. Presence is never proof: a dimension
only reaches its low score when a *verification* field is true
(`auth_verified`, `deploy_verified_exact_commit`, `recovery_demonstrated`,
`evidence_receipt_shape`); present-but-unverified carries floor scores.
Fresh spot-checks modify the result: a head drift vs the audit row adds
+10, a head older than 30 days adds +5.

`src/assess.mjs` runs the scorer over a target set, merges re-audit rows
over matrix rows, and emits one assessment record per target plus one
EvidenceReceipt per assessed criterion per target (and an inventory-head
receipt carrying the spot-check result).

`src/receipt.mjs` is a vendored, self-contained implementation of the shared
EvidenceReceipt contract shape staged for FCR (`packages/evidence-contract`,
PR #1245 — not depended on, not merged at vendoring time). Receipts are
non-authorizing by construction: `authorizationGranted` is the literal
`false`, and any other value is refused at issuance and fails validation.

## Run

```sh
cd engine
npm test   # node --test, zero dependencies
node src/assess.mjs \
  --matrix <matrix.json> --reaudit <matrix-re-audit.json> \
  --spotchecks spotchecks.json --out-dir output
```

## Guard against doc-level drift

- `test/scorer.test.mjs` pins the JussPay re-audit row to a fixed overall
  (70.3, CRITICAL) and a SHA-256 fingerprint of its scored dimensions: if
  the scoring rules or the row interpretation drift, the test fails and
  names it.
- Re-running `assess.mjs` on unchanged inputs within the same evidence
  freshness window must produce byte-identical output. Once the supplied
  spot-check is older than 24 hours, future-dated, missing a matching HEAD,
  or contradictory, its historical observations remain available but current
  inventory and criterion receipts cannot be elevated to VERIFIED.
- Spot-checks are data (`spotchecks.json`), re-gathered fresh each run —
  a stale or contradictory spot-check cannot silently pass the current inventory gate.

## First assessed set (2026-12-02)

The 7 re-audited repos (JussPay, StoryEngine, chief-ai-machine, THINK-TANK,
ULTRATHINK-COUNCIL, ULTRATHINK-, signal-loop): records in `output/`.
ULTRATHINK-COUNCIL's spot-check was BLOCKED (clone refused — private or
renamed); its findings are INFERRED from the audit row alone.
