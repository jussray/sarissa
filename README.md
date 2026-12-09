# Sarissa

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
