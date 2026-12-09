#!/usr/bin/env node
/**
 * Sarissa assessment CLI.
 *
 *   sarissa --help       Show this help.
 *   sarissa --version    Print the package version.
 *   sarissa --matrix <matrix.json> [--reaudit <matrix-re-audit.json>]
 *           --spotchecks <spotchecks.json> --out-dir <dir> [--repos a,b,c]
 *
 * Any invocation other than --help/--version delegates to assess.mjs
 * unchanged (spawned with the same arguments, stdio inherited, exit code
 * propagated). Receipts emitted are evidence, never authorization.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);

const HELP = `Sarissa — lifecycle stage 3 assessment engine.

Usage:
  sarissa --help       Show this help.
  sarissa --version    Print the package version.
  sarissa --matrix <matrix.json> [--reaudit <matrix-re-audit.json>]
          --spotchecks <spotchecks.json> --out-dir <dir> [--repos a,b,c]

Scores audit matrix rows across seven risk dimensions (evidence shape,
auth/tenancy, tests, CI, deployment binding, recovery, billing exposure)
and emits ranked assessments plus one non-authorizing EvidenceReceipt per
criterion per target. Presence is never proof: a dimension only reaches
its low score when a verification field is true.`;

if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log(HELP);
} else if (args.includes("--version") || args.includes("-v")) {
  const pkg = JSON.parse(
    readFileSync(
      new URL("../../package.json", import.meta.url),
      "utf8"
    )
  );
  console.log(pkg.version);
} else {
  const here = dirname(fileURLToPath(import.meta.url));
  const res = spawnSync(process.execPath, [join(here, "assess.mjs"), ...args], {
    stdio: "inherit",
  });
  process.exit(res.status ?? 1);
}
