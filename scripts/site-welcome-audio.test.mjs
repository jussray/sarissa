import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../site/assets/app.js',import.meta.url),'utf8');
const anchor=" const welcome=document.querySelector('#welcome-tour');";
const start=source.lastIndexOf('(()=>{',source.indexOf(anchor));
assert.ok(start>=0&&source.includes(anchor));
const script=source.slice(start);

function fixture() {
 const target=()=>{const callbacks=new Map();return {addEventListener(name,fn){const list=callbacks.get(name)??[];list.push(fn);callbacks.set(name,list);},emit(name,event={}){for(const fn of callbacks.get(name)??[])fn(event);}}};
 const voice={...target(),paused:true,ended:false,currentTime:0,plays:0,pauses:0,
   play(){this.plays++;this.paused=false;this.ended=false;this.emit('play');return Promise.resolve();},
   pause(){this.pauses++;this.paused=true;this.emit('pause');}};
 const play=[target(),target()], transcript=target(),form=target(),link=target();
 const welcome={...target(),open:false,querySelector(s){return {audio:voice,form,'a[href="/#cases"]':link}[s]},showModal(){this.open=true;},close(){this.open=false;this.emit('close');}};
 const document={...target(),body:{dataset:{route:'home'}},hidden:false,querySelector(s){assert.equal(s,'#welcome-tour');return welcome;},querySelectorAll(s){return s==='[data-welcome-play]'?play:[transcript];}};
 const window=target();
 vm.runInNewContext(script,{document,window,location:{hash:'#home'}});
 return {voice,play,document,window,welcome,transcript,link};
}
test('arrival, visibility restore and programmatic click cannot play narrated welcome',()=>{
 const f=fixture();
 assert.equal(f.voice.plays,0);assert.equal(f.play[0].textContent,'Play intro');
 f.document.hidden=true;f.document.emit('visibilitychange');
 f.document.hidden=false;f.document.emit('visibilitychange');
 f.play[0].emit('click',{isTrusted:false});
 assert.equal(f.voice.plays,0);
});
test('explicit trusted click plays and pauses, both real controls synchronized',()=>{
 const f=fixture();
 f.play[0].emit('click',{isTrusted:true});assert.equal(f.voice.plays,1);
 assert.equal(f.play[0].textContent,'Pause intro');assert.equal(f.play[1].textContent,'Pause intro');
 f.voice.currentTime=1;
 f.play[1].emit('click',{isTrusted:true});assert.equal(f.voice.paused,true);
 assert.equal(f.play[0].textContent,'Resume intro');
 f.play[0].emit('click',{isTrusted:true});assert.equal(f.voice.plays,2);
});
test('leaving route or hiding pauses; no restart on return or pagehide',()=>{
 const f=fixture();f.play[0].emit('click',{isTrusted:true});
 f.document.hidden=true;f.document.emit('visibilitychange');assert.equal(f.voice.paused,true);
 f.play[0].emit('click',{isTrusted:true});assert.equal(f.voice.plays,1);
 f.document.hidden=false;f.document.emit('visibilitychange');assert.equal(f.voice.plays,1);
 f.play[0].emit('click',{isTrusted:true});assert.equal(f.voice.plays,2);
 f.document.body.dataset.route='overview';f.document.emit('sarissa:routechange');assert.equal(f.voice.paused,true);
 f.document.body.dataset.route='home';f.document.emit('sarissa:routechange');assert.equal(f.voice.plays,2);
 f.window.emit('pagehide');assert.equal(f.voice.paused,true);
});
test('ended audio replays only on explicit click, transcript does not autoplay',()=>{
 const f=fixture();f.voice.ended=true;f.voice.currentTime=3;f.voice.emit('ended');
 assert.equal(f.play[0].textContent,'Replay intro');assert.equal(f.voice.plays,0);
 f.transcript.emit('click');assert.equal(f.welcome.open,true);assert.equal(f.voice.plays,0);
 f.play[0].emit('click',{isTrusted:true});assert.equal(f.voice.currentTime,0);assert.equal(f.voice.plays,1);
});
