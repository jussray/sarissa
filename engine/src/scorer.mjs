/**
 * Sarissa assessment scorer (lifecycle stage 3).
 *
 * Input: one audit matrix row (matrix.json / matrix-re-audit.json shape) plus
 * an optional fresh spot-check record. Output: per-dimension risk scores
 * (0-100, higher = riskier), a weighted overall, a band, and headline risks.
 *
 * Scoring rules are deliberately explicit and total: every branch is a
 * function of named row fields only, so a known row always yields the same
 * output (pinned by test/scorer.test.mjs). Presence is never proof: audit
 * booleans record that a component exists, and the audit itself states that
 * code existence is not verification — so "present but unverified" dimensions
 * carry floor scores and can only drop when a *verification* field is true
 * (auth_verified, deploy_verified_exact_commit, recovery_demonstrated,
 * evidence_receipt_shape).
 */

export const DIMENSIONS = Object.freeze([
  { key: "evidenceShape", criterion: "sarissa/evidence-shape", weight: 20 },
  { key: "authTenancy", criterion: "sarissa/auth-tenancy", weight: 20 },
  { key: "tests", criterion: "sarissa/tests", weight: 15 },
  { key: "ci", criterion: "sarissa/ci", weight: 15 },
  { key: "deploymentBinding", criterion: "sarissa/deployment-binding", weight: 15 },
  { key: "recovery", criterion: "sarissa/recovery", weight: 10 },
  { key: "billingExposure", criterion: "sarissa/billing-exposure", weight: 5 },
]);

const DAY_MS = 24 * 60 * 60 * 1000;

/** Auth dimension applies only where a repo carries a surface auth protects. */
function authApplicable(row) {
  const c = row.components ?? {};
  return Boolean(c.database || c.authentication || c.api || c.backend);
}

export function scoreRow(row, spotCheck = null, assessedAt = new Date().toISOString()) {
  const c = row.components ?? {};
  const dims = {};

  // evidenceShape: contract-shaped receipts are the portfolio's proof spine.
  dims.evidenceShape = row.evidence_receipt_shape
    ? { score: 10, basis: "evidence_receipt_shape=true" }
    : c.evidence
      ? { score: 55, basis: "evidence component present but NOT in shared EvidenceReceipt shape" }
      : { score: 90, basis: "no evidence component and no contract-shaped receipts" };

  // authTenancy: verification beats presence.
  if (!authApplicable(row)) {
    dims.authTenancy = { score: null, basis: "not applicable: no database/authentication/api/backend component counted" };
  } else if (row.auth_verified) {
    dims.authTenancy = { score: 10, basis: "auth_verified=true" };
  } else if (c.authentication && c.authorization) {
    dims.authTenancy = { score: 60, basis: "authentication+authorization present, tenant isolation NOT verified" };
  } else if (c.authentication || c.authorization) {
    dims.authTenancy = { score: 75, basis: "partial auth surface present, tenant isolation NOT verified" };
  } else {
    dims.authTenancy = { score: 95, basis: "data/api surface present with no counted authentication/authorization; isolation NOT verified" };
  }

  // tests: presence only — the audit never observed a pass, so floor is 45.
  dims.tests = c.tests
    ? { score: 45, basis: "test surface present; pass state not observed by audit (presence floor)" }
    : { score: 90, basis: "no test component counted" };

  // ci: presence only — posture is UNKNOWN in every audit row, floor 40.
  dims.ci = c.ci_workflows
    ? { score: 40, basis: `CI workflows present (${row.workflows_present ?? "count unknown"}); posture UNKNOWN (presence floor)` }
    : { score: 85, basis: "no CI workflows counted" };

  // deploymentBinding: only an exact-commit verification lowers this.
  dims.deploymentBinding = row.deploy_verified_exact_commit
    ? { score: 10, basis: "deploy_verified_exact_commit=true" }
    : { score: 85, basis: "production deployment NOT verified against exact head commit" };

  // recovery: only a demonstrated restore lowers this fully.
  dims.recovery = row.recovery_demonstrated
    ? { score: 10, basis: "recovery_demonstrated=true" }
    : c.recovery
      ? { score: 60, basis: "recovery component present, restore NOT demonstrated" }
      : { score: 90, basis: "restore/rollback NOT demonstrated" };

  // billingExposure: applies only where money moves.
  dims.billingExposure = c.billing
    ? { score: 75, basis: "billing component present while deployment binding and evidence shape are unverified" }
    : { score: null, basis: "not applicable: no billing component counted" };

  // Freshness + spot-check modifiers on the overall.
  let modifier = 0;
  const notes = [];
  const headTime = Date.parse(row.head_date ?? "");
  if (!Number.isNaN(headTime)) {
    const ageDays = Math.floor((Date.parse(assessedAt) - headTime) / DAY_MS);
    if (ageDays > 30) { modifier += 5; notes.push(`stale head: ${ageDays} days old (+5)`); }
  }
  if (spotCheck?.headMatch === false) {
    modifier += 10;
    notes.push("spot-check head DRIFT vs audit row (+10)");
  }
  if (spotCheck?.headMatch === true) notes.push("spot-check head matches audit row");
  if (spotCheck && spotCheck.status === "BLOCKED") notes.push("spot-check BLOCKED (clone refused); scores rest on audit row alone");

  let weighted = 0;
  let weightSum = 0;
  for (const d of DIMENSIONS) {
    const dim = dims[d.key];
    dim.weight = d.weight;
    dim.criterion = d.criterion;
    dim.applicable = dim.score !== null;
    if (dim.applicable) { weighted += dim.score * d.weight; weightSum += d.weight; }
  }
  const overall = Math.round(((weighted / weightSum) + modifier) * 10) / 10;
  const band = overall >= 70 ? "CRITICAL" : overall >= 55 ? "HIGH" : overall >= 40 ? "ELEVATED" : "MODERATE";

  const headlineRisks = DIMENSIONS
    .filter((d) => dims[d.key].applicable && dims[d.key].score >= 75)
    .sort((a, b) => dims[b.key].score - dims[a.key].score)
    .map((d) => `${d.key}: ${dims[d.key].basis}`);

  return {
    repository: row.repo.includes("/") ? row.repo : `jussray/${row.repo}`,
    application: row.repo.split("/").pop(),
    family: row.family ?? "UNKNOWN",
    headSHA: row.head_sha,
    headDate: row.head_date,
    assessedAt,
    dimensions: dims,
    overallRisk: overall,
    band,
    headlineRisks,
    notes,
  };
}

/** Deterministic ranking: overall desc, repository asc as tiebreak. */
export function rankAssessments(assessments) {
  return [...assessments]
    .sort((a, b) => (b.overallRisk - a.overallRisk) || a.repository.localeCompare(b.repository))
    .map((a, i) => ({ ...a, rank: i + 1 }));
}
