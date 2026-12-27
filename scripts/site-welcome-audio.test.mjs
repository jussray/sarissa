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

const routerStart=source.indexOf("const pages=new Set(");
const routerEnd=source.indexOf("\n})();",routerStart);
assert.ok(routerStart>=0&&routerEnd>routerStart);
const routerSource=source.slice(routerStart,routerEnd);
function routeFixture(){
 let active=null, hash='#home',focusCount=0;
 const listeners=new Map(),frames=[], workspaceKeys=['detect','strategize','respond','report'];
 const node=(id)=>({id,hidden:false,inert:false,tabIndex:0,textContent:id,
   focus(){active=this;focusCount++;},setAttribute(){},removeAttribute(){},querySelectorAll(){return [];},
   closest(){return this.hidden||this.inert?this:null;},getClientRects(){return this.hidden||this.inert?[]:[{}]}});
 const front=node('home'),nav=node('glass-nav'),flow=node('flow'),foot=node('foot'),homeBrand=node('canonical-home');
 const pages=new Map(['overview','capabilities','cases','resources','access','orientation','request','request-review','workspace-page'].map(id=>{
   const p=node(id),heading=node(id+'-heading');p.querySelector=()=>heading;return [id,p];
 }));
 const location={get hash(){return hash;}};
 const document={body:{dataset:{},classList:{toggle(){}}},title:'',
   getElementById(id){return id==='home'?front:id==='glass-nav'?nav:pages.get(id);},
   querySelector(s){return s==='.glass-flow'?flow:foot;},
   querySelectorAll(s){return s==='.glass-page'?[...pages.values()]:s==='[data-open="home"]'?[nav,homeBrand]:[];},
   dispatchEvent(){}};
 const window={scrollTo(){}};
 vm.runInNewContext(routerSource,{document,window,location,history:{pushState(_,__,next){hash=next;}},
   getComputedStyle:()=>({visibility:'visible'}),
   requestAnimationFrame(fn){frames.push(fn);},
   addEventListener(name,fn){listeners.set(name,fn);},Event:class{},workspaceKeys,demo:false,target:'detect',entryRole:'',requestDraft:null,render(){}});
 const flush=()=>{while(frames.length)frames.shift()();};
 return {window,front,nav,homeBrand,pages,document,focus:()=>active,count:()=>focusCount,flush,
   history(next,flushNow=true){hash=next;listeners.get('popstate')();listeners.get('hashchange')();if(flushNow)flush();}};
}
test('route focus follows actual visible route on home, browser history, and locked workspace',()=>{
 const f=routeFixture();
 assert.equal(f.focus(),null,'initial page must not steal focus');
 f.window.sarissaNavigate('overview');assert.equal(f.focus().id,'overview-heading');
 f.window.sarissaNavigate('home');assert.equal(f.focus().id,'canonical-home');
 const before=f.count();f.history('#overview');assert.equal(f.focus().id,'overview-heading');assert.equal(f.count(),before+1,'popstate/hashchange must not steal focus twice');
 f.history('#home');assert.equal(f.focus().id,'canonical-home');
 f.window.sarissaNavigate('detect');assert.equal(f.document.body.dataset.route,'access');assert.equal(f.focus().id,'access-heading');
 f.homeBrand.hidden=true;f.window.sarissaNavigate('home');assert.equal(f.focus().id,'home','fallback is named home section, not inert nav');
});

test('deferred browser-history focus cannot overtake newer direct navigation',()=>{
 const f=routeFixture();f.window.sarissaNavigate('overview');
 f.history('#home',false);f.window.sarissaNavigate('resources');
 const before=f.count();f.flush();
 assert.equal(f.focus().id,'resources-heading');assert.equal(f.count(),before);
});

test('older history focus cannot re-focus same route after newer direct revisit',()=>{
 const f=routeFixture();
 f.window.sarissaNavigate('overview');
 f.history('#home',false);
 f.window.sarissaNavigate('resources');
 f.window.sarissaNavigate('home');
 const before=f.count();f.flush();
 assert.equal(f.focus().id,'canonical-home');
 assert.equal(f.count(),before,'stale deferred callback must not re-focus current route after newer direct revisit');
});
