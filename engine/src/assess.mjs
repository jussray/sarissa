/**
 * Sarissa assessment run (lifecycle stage 3, first executable pass).
 *
 * Usage: node src/assess.mjs --matrix <matrix.json> --reaudit <matrix-re-audit.json>
 *        --spotchecks <spotchecks.json> --out-dir <dir> [--repos a,b,c]
 *
 * Reads audit matrix rows, merges re-audit rows over matrix rows by repo key,
 * scores each target with scorer.mjs, and emits:
 *   <out-dir>/sarissa-assessments.json — ranked assessment records
 *   <out-dir>/sarissa-receipts.json    — one EvidenceReceipt per criterion
 *                                        per target (incl. an inventory-head
 *                                        receipt carrying the spot-check)
 * Every receipt is validated with the vendored validator before writing;
 * the run fails closed if any receipt is invalid.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { scoreRow, rankAssessments, DIMENSIONS } from "./scorer.mjs";
import { createReceipt, validateReceipt } from "./receipt.mjs";
import { containsSecret } from "./security/future-you-me.mjs";

function arg(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const matrixPath = arg("matrix");
const reauditPath = arg("reaudit");
const spotPath = arg("spotchecks");
const outDir = arg("out-dir", "output");
if (!matrixPath || !reauditPath || !spotPath) {
  console.error("required: --matrix --reaudit --spotchecks [--out-dir] [--repos]");
  process.exit(2);
}

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const matrix = readJson(matrixPath);
const reaudit = readJson(reauditPath);
const spot = readJson(spotPath);
if (containsSecret([matrix, reaudit, spot])) { console.error("blocked: secret material in assessment inputs"); process.exit(2); }
const assessedAt = spot.observedAt ?? new Date().toISOString();
// Supplied inventory observations are point-in-time evidence with a bounded
// lease. Preserve the original timestamp in receipts; a stale snapshot may
// still inform risk scoring but cannot be presented as a fresh verified head.
const observedMs = Date.parse(spot.observedAt ?? "");
const nowMs = Date.now();
const freshSpot = Number.isFinite(observedMs) && observedMs <= nowMs &&
  nowMs - observedMs <= 24 * 60 * 60 * 1000;

// Merge: re-audit rows supersede matrix rows for the same repo key.
const byRepo = new Map();
for (const row of matrix.repos) byRepo.set(row.repo, row);
for (const row of reaudit.repos) byRepo.set(row.repo, row);

const wanted = arg("repos")
  ? arg("repos").split(",").map((s) => s.trim())
  : ["JussPay", "StoryEngine", "jussray/chief-ai-machine", "jussray/THINK-TANK",
     "jussray/ULTRATHINK-COUNCIL", "jussray/ULTRATHINK-", "jussray/signal-loop"];

const spotFor = (row) => spot.checks[row.repo] ?? spot.checks[row.repo.split("/").pop()] ?? null;

const assessments = [];
const receipts = [];
for (const key of wanted) {
  const row = byRepo.get(key);
  if (!row) { console.error("row not found: " + key); process.exit(2); }
  const sc = spotFor(row);
  const exactHead = sc?.headMatch === true && typeof sc.liveHead === "string" && sc.liveHead === row.head_sha;
  const verifiedSpot = sc?.status === "VERIFIED" && exactHead && freshSpot;
  // A contradictory claimed match must not suppress the scorer's drift signal.
  const drift = sc && (sc.headMatch === false ||
    (typeof sc.liveHead === "string" && sc.liveHead !== row.head_sha));
  const effectiveSpot = sc ? { ...sc, headMatch: drift ? false : exactHead ? true : null } : null;
  const a = scoreRow(row, effectiveSpot, assessedAt);
  a.spotCheck = sc ? { status: verifiedSpot ? "VERIFIED" : sc.status === "BLOCKED" ? "BLOCKED" : "INFERRED", headMatch: effectiveSpot.headMatch, method: spot.method, notes: sc.notes } : null;
  a.auditStatus = row.audit_status;
  assessments.push(a);

  // Finding status discipline: a finding is VERIFIED only when the audit row
  // is a verified read AND a fresh spot-check agrees; audit-only findings are
  // INFERRED; not-applicable / unobservable criteria are UNKNOWN.
  const findingStatus = verifiedSpot && row.audit_status === "VERIFIED" ? "VERIFIED" : "INFERRED";
  const baseSource = `audit matrix row (${row.audit_status}); sarissa scorer v1 rules in engine/src/scorer.mjs`;
  const spotSource = sc ? `; supplied spot-check ${spot.observedAt ?? "time unavailable"}: ${sc.notes}` : "; no spot-check";

  receipts.push(createReceipt({
    application: "sarissa",
    repository: a.repository,
    commitSHA: a.headSHA,
    criterion: "sarissa/inventory-head",
    observedAt: assessedAt,
    evidenceSource: (verifiedSpot
      ? `supplied fresh spot-check: observed HEAD ${sc.liveHead} matches audit row; workflows=${sc.workflowsCount}`
      : sc?.status === "BLOCKED"
        ? `spot-check BLOCKED: ${sc.notes}`
        : `audit row only: head ${a.headSHA}; matching fresh spot-check not established`) + spotSource,
    status: verifiedSpot ? "VERIFIED" : sc?.status === "BLOCKED" ? "BLOCKED" : "INFERRED",
  }));

  for (const d of DIMENSIONS) {
    const dim = a.dimensions[d.key];
    receipts.push(createReceipt({
      application: "sarissa",
      repository: a.repository,
      commitSHA: a.headSHA,
      criterion: d.criterion,
      observedAt: assessedAt,
      evidenceSource: `${baseSource}; score=${dim.applicable ? dim.score : "n/a"}; basis: ${dim.basis}${spotSource}`,
      status: dim.applicable ? findingStatus : "UNKNOWN",
    }));
  }
}

const ranked = rankAssessments(assessments);
for (const r of receipts) {
  const v = validateReceipt(r);
  if (!v.valid) { console.error("INVALID RECEIPT", r.repository, r.criterion, v.errors); process.exit(1); }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + "/sarissa-assessments.json", JSON.stringify(ranked, null, 2) + "\n");
writeFileSync(outDir + "/sarissa-receipts.json", JSON.stringify(receipts, null, 2) + "\n");
for (const a of ranked) {
  console.log(`#${a.rank} ${a.repository} overall=${a.overallRisk} band=${a.band} head=${a.headSHA.slice(0, 8)}`);
}
console.log(`receipts: ${receipts.length} emitted, all valid, authorizationGranted=false on every receipt`);
