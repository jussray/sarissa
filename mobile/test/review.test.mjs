import test from 'node:test';
import assert from 'node:assert/strict';
import { assessReview } from '../review.mjs';
const sample={scope:'Synthetic training example',owner:'Reviewer',control:'Access control',observation:'A documented control needs review',evidence:'Fixture reference',next:'Owner review'};
test('incomplete records are held',()=>{assert.equal(assessReview({}).status,'INCOMPLETE');});
test('complete records remain unverified and never authorize activity',()=>{assert.deepEqual(assessReview(sample),{status:'READY_FOR_MANUAL_REVIEW',missing:[],evidence:'UNVERIFIED',authority:'NONE'});});
test('blank and oversized fields are rejected',()=>{assert.equal(assessReview({...sample,scope:'  '}).status,'INCOMPLETE');assert.equal(assessReview({...sample,evidence:'x'.repeat(2001)}).status,'INCOMPLETE');});
test('supplied approval and verification labels cannot grant authority',()=>{const r=assessReview({...sample,approved:true,verified:true});assert.equal(r.authority,'NONE');assert.equal(r.evidence,'UNVERIFIED');});
