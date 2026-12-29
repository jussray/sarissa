import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../site/assets/app.js',import.meta.url),'utf8');
const start=source.indexOf('let frameId=null');
const stop=source.indexOf("\nconst button=document.querySelector('.sound')",start);
assert.ok(start>=0&&stop>start);
const clockSource=source.slice(start,stop);
function fixture({reduced=false,hidden=false}={}){
 const eventTarget=()=>{const listeners=new Map();return {addEventListener(name,fn){listeners.set(name,fn);},emit(name){listeners.get(name)?.();}}};
 const motion={...eventTarget(),matches:reduced}, document={...eventTarget(),hidden};
 const pending=new Map(), phases=[];let id=0,cleared=0;
 const canvas={width:1536,height:864,dataset:{},getContext(){return {clearRect(){cleared++}}}};
 const scenes=[{root:{querySelector:()=>canvas}}];
 vm.runInNewContext(clockSource,{motion,document,scenes,last:0,
    requestAnimationFrame(fn){pending.set(++id,fn);return id;},cancelAnimationFrame(i){pending.delete(i);},
    draw(_,phase){phases.push(phase);}});
 return {motion,document,pending,phases,get cleared(){return cleared},step(ms){const pair=[...pending.entries()][0];assert.ok(pair,'expected scheduled frame');pending.delete(pair[0]);pair[1](ms);}};
}
test('canvas clock begins at zero and keeps bounded phase continuity after hidden-tab suspension',()=>{
 const f=fixture();f.step(1000);assert.equal(f.phases[0],0);
 f.step(1016);f.step(1033);const before=f.phases.at(-1);
 assert.ok(before>0&&before<0.04);
 f.document.hidden=true;f.document.emit('visibilitychange');assert.equal(f.pending.size,0);
 f.document.hidden=false;f.document.emit('visibilitychange');assert.equal(f.pending.size,1);
 f.step(3601033);assert.equal(f.phases.at(-1),before,'hidden time must not jump animation phase');
 f.step(3601066);assert.ok(f.phases.at(-1)>before&&f.phases.at(-1)-before<0.04);
});
test('long visible frame stalls cannot fast-forward the animated artwork',()=>{
 const f=fixture();f.step(1000);const prior=f.phases.at(-1);
 f.step(8000);assert.ok(f.phases.at(-1)-prior<=0.04);
 assert.equal(f.pending.size,1,'no catch-up frames');
});
test('OS reduced motion pauses and clears canvas; restoring resumes with no phase jump',()=>{
 const f=fixture();f.step(1000);f.step(1033);const prior=f.phases.at(-1);
 f.motion.matches=true;f.motion.emit('change');assert.equal(f.pending.size,0);assert.equal(f.cleared,1);
 f.motion.matches=false;f.motion.emit('change');f.step(100000);assert.equal(f.phases.at(-1),prior);
 const reduced=fixture({reduced:true});assert.equal(reduced.pending.size,0);
});
test('specific reduced-motion cascade overrides native desktop transition without changing controls',()=>{
 const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
 const specific=html.lastIndexOf('transition:background .15s,box-shadow .15s!important');
 const stop=html.lastIndexOf('@media(prefers-reduced-motion:reduce){#world .desktop .canon-nav button,#world .desktop .canon-hero .canon-enter,#world .desktop .canon-waterline button{transition:none!important}}');
 assert.ok(stop>specific,'specific reduction must be later than same-specificity transition');
 assert.match(html,/class="canon-nav"/);assert.match(html,/class="canon-enter"/);
 assert.doesNotMatch(html,/welcome-video\.mjs|sarissa-welcome-(desktop|portrait)\.mp4/);
});
