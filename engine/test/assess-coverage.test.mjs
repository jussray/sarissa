import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli=fileURLToPath(new URL("../src/assess.mjs",import.meta.url));
const SHA="a".repeat(40), OTHER="b".repeat(40);
function run({at=new Date().toISOString(), check={}, status="VERIFIED", invalidTime=false}={}) {
  const dir=mkdtempSync(join(tmpdir(),"sarissa-test-"));
  const row={repo:"jussray/example",head_sha:SHA,head_date:"2026-12-01T00:00:00Z",
    audit_status:status,components:{backend:true,tests:true}};
  for (const [file,data] of [
    ["matrix.json",{repos:[row]}],
    ["reaudit.json",{repos:[]}],
    ["spotchecks.json",{observedAt:at,checks:{"jussray/example":{status:"VERIFIED",headMatch:true,liveHead:SHA,notes:"synthetic fixture",...check}}}]
  ]) writeFileSync(join(dir,file),JSON.stringify(data));
  const out=join(dir,"out");
  const result=spawnSync(process.execPath,[cli,"--matrix",join(dir,"matrix.json"),"--reaudit",join(dir,"reaudit.json"),"--spotchecks",join(dir,"spotchecks.json"),"--out-dir",out,"--repos","jussray/example"],{encoding:"utf8"});
  if (invalidTime) { assert.notEqual(result.status,0); assert.match(result.stderr,/INVALID_OBSERVED_AT/); return {}; }
  assert.equal(result.status,0,result.stderr);
  const receipts=JSON.parse(readFileSync(join(out,"sarissa-receipts.json"),"utf8"));
  const [assessment]=JSON.parse(readFileSync(join(out,"sarissa-assessments.json"),"utf8"));
  assert.ok(receipts.every(r=>r.authorizationGranted===false));
  return {receipts,assessment};
}
test("fresh exact matching supplied evidence earns the inventory classification",()=>{
  const {receipts,assessment}=run();
  assert.equal(receipts[0].status,"VERIFIED");
  assert.equal(assessment.spotCheck.status,"VERIFIED");
  assert.equal(receipts[0].commitSHA,SHA);
});
test("contradictory and explicit mismatches never emit a verified inventory or criterion",()=>{
  for (const check of [{headMatch:false},{headMatch:true,liveHead:OTHER},{liveHead:null}]) {
    const {receipts,assessment}=run({check});
    assert.ok(receipts.every(r=>r.status!=="VERIFIED"));
    assert.equal(assessment.spotCheck.status,"INFERRED");
    assert.doesNotMatch(receipts[0].evidenceSource,/matches audit row/);
  }
});
test("stale, invalid and future-dated observations cannot upgrade verification",()=>{
  for (const at of ["2020-01-01T00:00:00Z",new Date(Date.now()+60_000).toISOString()]){
    const {receipts,assessment}=run({at});
    assert.ok(receipts.every(r=>r.status!=="VERIFIED"));
    assert.equal(assessment.spotCheck.status,"INFERRED");
    assert.equal(receipts[0].observedAt,at);
  }
});
test("invalid evidence time fails closed before receipt output",()=>{ run({at:"not-a-timestamp",invalidTime:true}); });
test("inventory proof alone does not verify an unverified audit matrix row",()=>{
  const {receipts}=run({status:"INFERRED"});
  assert.equal(receipts[0].status,"VERIFIED");
  assert.ok(receipts.slice(1).every(r=>r.status!=="VERIFIED"));
});
