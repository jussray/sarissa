/**
 * Vendored minimal EvidenceReceipt validator for Sarissa.
 *
 * Provenance: implemented from the shared contract shape staged for FCR at
 * packages/evidence-contract (see ~/workspace/ecosystem-build-20261202/
 * evidence-contract/, FCR PR #1245, unmerged at vendoring time). Sarissa does
 * NOT depend on that PR; this file is a self-contained re-implementation of
 * the specced shape so Sarissa receipts stay byte-compatible with the
 * contract's canonical hash:
 *
 *   evidenceHash = sha256_hex("evidence-receipt/v1:" +
 *     JSON.stringify(content fields except evidenceHash, keys inserted in
 *     lexicographic order, supersededBy only when present))
 *
 * Hard invariant: authorizationGranted is the literal false. Any other value
 * is refused at issuance and fails validation. A granting receipt is
 * unrepresentable through this module.
 */
import { createHash } from "node:crypto";

export const EVIDENCE_STATUSES = Object.freeze([
  "VERIFIED", "INFERRED", "UNKNOWN", "BLOCKED", "SUPERSEDED",
]);

export const RECEIPT_FIELDS = Object.freeze([
  "application", "authorizationGranted", "commitSHA", "criterion",
  "evidenceHash", "evidenceSource", "observedAt", "repository", "status",
  "supersededBy",
]);

const HASHED_FIELDS = Object.freeze([
  "application", "authorizationGranted", "commitSHA", "criterion",
  "evidenceSource", "observedAt", "repository", "status", "supersededBy",
]);

const SHA_RE = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
const HASH_RE = /^[0-9a-f]{64}$/;

export function canonicalHashInput(content) {
  const ordered = {};
  for (const field of HASHED_FIELDS) {
    if (content[field] !== undefined) ordered[field] = content[field];
  }
  return "evidence-receipt/v1:" + JSON.stringify(ordered);
}

export function computeEvidenceHash(content) {
  return createHash("sha256").update(canonicalHashInput(content), "utf8").digest("hex");
}

export function createReceipt(fields) {
  if (fields === null || typeof fields !== "object" || Array.isArray(fields)) {
    throw new TypeError("createReceipt: fields object is required");
  }
  if (fields.authorizationGranted !== undefined && fields.authorizationGranted !== false) {
    const err = new Error("createReceipt: receipts are non-authorizing; authorizationGranted must be false");
    err.code = "NON_AUTHORIZING_VIOLATION";
    throw err;
  }
  const content = {
    application: fields.application,
    repository: fields.repository,
    commitSHA: fields.commitSHA,
    criterion: fields.criterion,
    observedAt: fields.observedAt,
    evidenceSource: fields.evidenceSource,
    status: fields.status,
    authorizationGranted: false,
  };
  if (fields.supersededBy !== undefined) content.supersededBy = fields.supersededBy;
  const receipt = { ...content, evidenceHash: computeEvidenceHash(content) };
  const result = validateReceipt(receipt);
  if (!result.valid) {
    const err = new Error("createReceipt: issued receipt failed validation: " + result.errors.join(", "));
    err.code = "INVALID_RECEIPT";
    err.errors = result.errors;
    throw err;
  }
  return receipt;
}

export function validateReceipt(receipt) {
  const errors = [];
  if (receipt === null || typeof receipt !== "object" || Array.isArray(receipt)) {
    return { valid: false, errors: ["NOT_AN_OBJECT"] };
  }
  for (const key of Object.keys(receipt)) {
    if (!RECEIPT_FIELDS.includes(key)) errors.push("UNKNOWN_FIELD:" + key);
  }
  const nonEmptyString = (field) => {
    if (typeof receipt[field] !== "string" || receipt[field].trim() === "") {
      errors.push("MISSING_OR_EMPTY:" + field);
    }
  };
  nonEmptyString("application");
  nonEmptyString("repository");
  nonEmptyString("criterion");
  nonEmptyString("evidenceSource");
  if (typeof receipt.commitSHA !== "string" || !SHA_RE.test(receipt.commitSHA)) {
    errors.push("INVALID_COMMIT_SHA");
  }
  if (typeof receipt.observedAt !== "string" || Number.isNaN(Date.parse(receipt.observedAt))) {
    errors.push("INVALID_OBSERVED_AT");
  }
  if (!EVIDENCE_STATUSES.includes(receipt.status)) errors.push("INVALID_STATUS");
  if (receipt.authorizationGranted !== false) errors.push("NON_AUTHORIZING_VIOLATION");
  if (receipt.status === "SUPERSEDED") {
    if (typeof receipt.supersededBy !== "string" || receipt.supersededBy.trim() === "") {
      errors.push("SUPERSEDED_WITHOUT_REFERENCE");
    }
  } else if (receipt.supersededBy !== undefined) {
    errors.push("SUPERSEDED_BY_ON_NON_SUPERSEDED");
  }
  if (typeof receipt.evidenceHash !== "string" || !HASH_RE.test(receipt.evidenceHash)) {
    errors.push("INVALID_EVIDENCE_HASH_FORMAT");
  } else if (errors.length === 0) {
    const content = { ...receipt };
    delete content.evidenceHash;
    if (computeEvidenceHash(content) !== receipt.evidenceHash) errors.push("HASH_MISMATCH");
  }
  return { valid: errors.length === 0, errors };
}
