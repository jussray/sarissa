import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { scoreRow, rankAssessments } from "../src/scorer.mjs";
import { createReceipt, validateReceipt, computeEvidenceHash } from "../src/receipt.mjs";

const AT = "2026-12-02T13:14:48Z";
const SHA = "a".repeat(40);

const baseRow = (over = {}) => ({
  repo: "jussray/example",
  family: "intelligence",
  head_sha: SHA,
  head_date: "2026-12-01T00:00:00Z",
  audit_status: "VERIFIED",
  components: {
    frontend: true, backend: false, runtime: true, database: true,
    authentication: false, authorization: false, api: false, mcp: false,
    sdk: false, agents: false, skills: false, prompts: false, workflows: false,
    integrations: false, evidence: false, security: false, billing: false,
    monitoring: false, recovery: false, tests: true, benchmarks: false,
    docs: true, ci_workflows: true,
  },
  components_present_count: 6,
  workflows_present: "VERIFIED — 2 workflows",
  ci_posture: "UNKNOWN",
  auth_verified: false,
  integrations_tested: false,
  evidence_receipt_shape: false,
  deploy_verified_exact_commit: false,
  recovery_demonstrated: false,
  ...over,
});

test("validator: issued receipt validates and hash recomputes", () => {
  const r = createReceipt({
    application: "sarissa", repository: "jussray/example", commitSHA: SHA,
    criterion: "sarissa/tests", observedAt: AT, evidenceSource: "unit test", status: "VERIFIED",
  });
  assert.equal(r.authorizationGranted, false);
  assert.deepEqual(validateReceipt(r), { valid: true, errors: [] });
  const content = { ...r }; delete content.evidenceHash;
  assert.equal(computeEvidenceHash(content), r.evidenceHash);
});

test("validator: granting receipts are unrepresentable", () => {
  assert.throws(
    () => createReceipt({
      application: "sarissa", repository: "jussray/example", commitSHA: SHA,
      criterion: "sarissa/tests", observedAt: AT, evidenceSource: "unit test",
      status: "VERIFIED", authorizationGranted: true,
    }),
    /non-authorizing/,
  );
  const r = createReceipt({
    application: "sarissa", repository: "jussray/example", commitSHA: SHA,
    criterion: "sarissa/tests", observedAt: AT, evidenceSource: "unit test", status: "VERIFIED",
  });
  const tampered = { ...r, authorizationGranted: true };
  assert.equal(validateReceipt(tampered).valid, false);
  assert.ok(validateReceipt(tampered).errors.includes("NON_AUTHORIZING_VIOLATION"));
});

test("validator: tampering any content field breaks the hash", () => {
  const r = createReceipt({
    application: "sarissa", repository: "jussray/example", commitSHA: SHA,
    criterion: "sarissa/tests", observedAt: AT, evidenceSource: "unit test", status: "INFERRED",
  });
  const tampered = { ...r, status: "VERIFIED" };
  const v = validateReceipt(tampered);
  assert.equal(v.valid, false);
  assert.ok(v.errors.includes("HASH_MISMATCH"));
});

test("scorer: presence is not proof — unverified row keeps floor scores", () => {
  const a = scoreRow(baseRow(), null, AT);
  assert.equal(a.dimensions.evidenceShape.score, 90);
  assert.equal(a.dimensions.authTenancy.score, 95); // database present, no auth counted
  assert.equal(a.dimensions.tests.score, 45);
  assert.equal(a.dimensions.ci.score, 40);
  assert.equal(a.dimensions.deploymentBinding.score, 85);
  assert.equal(a.dimensions.recovery.score, 90);
  assert.equal(a.dimensions.billingExposure.applicable, false);
});

test("scorer: verified fields are the only way scores drop to the floor of 10", () => {
  const a = scoreRow(baseRow({
    evidence_receipt_shape: true, auth_verified: true,
    deploy_verified_exact_commit: true, recovery_demonstrated: true,
  }), null, AT);
  assert.equal(a.dimensions.evidenceShape.score, 10);
  assert.equal(a.dimensions.authTenancy.score, 10);
  assert.equal(a.dimensions.deploymentBinding.score, 10);
  assert.equal(a.dimensions.recovery.score, 10);
});

test("scorer: billing applies only when a billing component exists", () => {
  const withBilling = scoreRow(baseRow({
    components: { ...baseRow().components, billing: true },
  }), null, AT);
  assert.equal(withBilling.dimensions.billingExposure.applicable, true);
  assert.equal(withBilling.dimensions.billingExposure.score, 75);
});

test("scorer: auth is N/A for package repos with no protected surface", () => {
  const pkg = baseRow({
    components: {
      ...baseRow().components, database: false, authentication: false,
      authorization: false, api: false, backend: false,
    },
  });
  assert.equal(scoreRow(pkg, null, AT).dimensions.authTenancy.applicable, false);
});

test("scorer: spot-check drift and stale heads raise the overall", () => {
  const clean = scoreRow(baseRow(), { status: "VERIFIED", headMatch: true }, AT);
  const drift = scoreRow(baseRow(), { status: "VERIFIED", headMatch: false }, AT);
  assert.equal(Math.round((drift.overallRisk - clean.overallRisk) * 10) / 10, 10);
  const stale = scoreRow(baseRow({ head_date: "2026-01-01T00:00:00Z" }), null, AT);
  assert.ok(stale.notes.some((n) => n.includes("stale head")));
});

test("GUARD: scoring a known matrix row yields a stable ranked output", () => {
  // Pinned fixture: the real JussPay re-audit row values (head 51e7cb92).
  const jussPay = baseRow({
    repo: "JussPay", family: "infrastructure",
    head_sha: "51e7cb925c783e34d6c9063c9c40db42efdd5a8e",
    head_date: "2026-12-01T23:33:30Z",
    components: {
      frontend: true, backend: false, runtime: true, database: false,
      authentication: false, authorization: false, api: false, mcp: false,
      sdk: false, agents: false, skills: false, prompts: false, workflows: false,
      integrations: false, evidence: false, security: true, billing: true,
      monitoring: false, recovery: false, tests: true, benchmarks: false,
      docs: true, ci_workflows: true,
    },
    workflows_present: "VERIFIED — 6 workflows",
  });
  const spot = { status: "VERIFIED", headMatch: true };
  const a = scoreRow(jussPay, spot, AT);
  // Deterministic fingerprint of the ranked record: if scoring rules or the
  // row interpretation drift, this hash moves and the failure names the drift.
  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ dims: a.dimensions, overall: a.overallRisk, band: a.band }))
    .digest("hex");
  assert.equal(a.overallRisk, 70.3);
  assert.equal(a.band, "CRITICAL");
  assert.equal(fingerprint, "bdcb3956446a642e9331d72ed14c10f927e6b9f13807b0172fe24e539061630f");
  const verifiedTwin = scoreRow({
    ...jussPay, repo: "JussPay-verified",
    evidence_receipt_shape: true, deploy_verified_exact_commit: true,
    recovery_demonstrated: true,
  }, spot, AT);
  const ranked = rankAssessments([verifiedTwin, a]);
  assert.equal(ranked[0].repository, "jussray/JussPay");
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].rank, 2);
  assert.ok(ranked[0].overallRisk > ranked[1].overallRisk);
});
