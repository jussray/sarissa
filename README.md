# Sarissa | Defensive Security Assessment & Risk Prioritization

**Evidence-driven cybersecurity assessment for authorized security reviews.**

Sarissa is the assessment layer of the Juss & Co. security portfolio. Its local scoring engine evaluates structured audit-matrix rows and fresh spot-check evidence, then emits non-authorizing evidence receipts. It is intended to help application security teams distinguish substantiated findings from unsupported claims and prioritize defensive remediation.

| Security function | Current scope |
|---|---|
| Control assessment | Structured audit matrix and supplied spot-check inputs |
| Evidence scoring | Offline Node CLI and scorer tests |
| Finding handoff | Human-reviewed findings for defensive remediation with Aegis |
| Operational boundary | Offline assessment; no automated target testing or handoff established |

**Who it serves:** security reviewers, control owners and engineering teams validating their own security posture. It is not an active scanning platform, automated exploitation toolkit or certification service.

---

The existing [version 1.0 definition](skill%20v1) is preserved unchanged. See the [version registry](registry/sarissa.json) for the JSC-023 source reference and immutable repository provenance.

## Governance

This registry is documentation only. It grants no authority to access systems, run security tests, or change any target. Use offline planning, defensive review, synthetic examples and reporting. Active operations are not implemented or enabled by this change. Never treat a record or a report as approval. Findings may be handed to Aegis for defensive remediation; the owner retains all decisions. No automated handoff or external integration is installed.

Repository storage does not prove installation, test results or security outcomes.

## Install

The assessment engine under `engine/` is installable as a Node CLI for
local, offline use — the governance above applies unchanged: installing
or running it grants no authority over any target, and its receipts are
evidence, never approval. Requires Node.js >= 20. Zero runtime
dependencies.

```sh
git clone https://github.com/jussray/sarissa.git
cd sarissa
npm install
npm link            # puts the `sarissa` CLI on your PATH
sarissa --help
sarissa --matrix <matrix.json> --spotchecks <spotchecks.json> --out-dir <dir>
npm run install:smoke    # clean-room proof: pack, install into a
                         # scratch consumer dir, run the installed CLI
npm test                 # scorer tests
```
