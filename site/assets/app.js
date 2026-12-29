
'use strict';const $=s=>document.querySelector(s),info=$('#info'),ws=$('#workspace-page'),panel=$('#panel'),result=$('#result');let state={event:null,plan:null,decision:null,receipts:[]},demo=false,target='detect';const time=()=>new Date().toISOString();const record=(kind)=>state.receipts.push({kind,at:time(),origin:'local-user-input'});const descriptions={overview:['Overview','Sarissa organizes event review, defensive planning, approval and reporting in a single controlled workflow.'],capabilities:['Capabilities','Detect → Strategize → Respond → Report. Each stage maintains a clear distinction between reported evidence, proposed plans and recorded decisions.'],cases:['Use Cases','Review an unexpected sign-in alert, document a service incident, or prepare a review of a reported security concern.'],resources:['Resources','Local prototype: record an event, create a review plan, explicitly approve or decline the proposed plan and export a JSON record. Live integration and account access are not connected.'],detect:['Detect','Record and classify a manually reported event.'],strategize:['Strategize','Prepare a review plan from the recorded event.'],respond:['Respond','Record a reviewed decision. No external action is executed in this demonstration.'],report:['Report','Export the event, plan, decision and local receipts.']};
function showInfo(title,body){$('#infoBody').innerHTML='<span class="eyebrow">Sarissa</span><h2>'+title+'</h2>'+body;if(!info.open)info.showModal()}
const workspaceKeys=['detect','strategize','respond','report'];let entryRole='',requestDraft=null,example='';
function access(tab='detect'){target=tab;window.sarissaNavigate('access');}
function requestAccess(){window.sarissaNavigate('request');}
function download(name,body,type='application/json'){const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function openSection(k){if(['home','overview','capabilities','cases','resources','orientation','request-review'].includes(k)){if(info.open)info.close();window.sarissaNavigate(k);return;}if(info.open&&k!=='search')info.close();if(k==='request')return requestAccess();if(k==='access')return access();if(workspaceKeys.includes(k))return demo?openWorkspace(k):access(k);if(k==='search'){showInfo('Search Sarissa','<label for="query">Search public sections</label><input id="query" type="search" placeholder="Search capabilities or resources"><div class="searchlist" id="searchlist"></div>');const render=()=>{const query=$('#query').value.toLowerCase().trim();const out=$('#searchlist');out.replaceChildren();Object.entries(descriptions).filter(([,v])=>v.join(' ').toLowerCase().includes(query)).forEach(([key,v])=>{const b=document.createElement('button');b.className='secondary';b.textContent=v[0];b.onclick=()=>openSection(key);out.append(b)});if(!out.children.length)out.textContent='No matching sections.'};$('#query').oninput=render;render();return}const [title,copy]=descriptions[k];showInfo(title,'<p>'+copy+'</p><button class="primary" id="infoEnter">Explore the local demo</button>');$('#infoEnter').onclick=()=>access()}
function msg(s){result.hidden=false;result.textContent=s}function openWorkspace(k){if(info.open)info.close();window.sarissaNavigate(k)}
function render(k){$('#workspace-title').textContent={detect:'Detect / Event intake',strategize:'Strategize / Review plan',respond:'Respond / Approval decision',report:'Report / Evidence export'}[k];result.hidden=true;result.textContent='';document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===k)));if(k==='detect'){panel.innerHTML='<h3>Record an event</h3><form id="eventForm"><label for="summary">Event summary</label><textarea id="summary" required maxlength="1000" placeholder="Example: unusual sign-in alert"></textarea><label for="impact">Impact</label><select id="impact"><option value="unknown">Unknown</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select><div class="actions"><button class="primary" type="submit">Record event</button></div></form>';if(example){$('#summary').value=example;example='';}else if(state.event){$('#summary').value=state.event.summary;$('#impact').value=state.event.impact}$('#eventForm').onsubmit=e=>{e.preventDefault();const summary=$('#summary').value.trim();if(!summary)return msg('Enter an event summary.');state.event={summary,impact:$('#impact').value,at:time(),classification:'USER-REPORTED'};state.plan=null;state.decision=null;record('event-recorded');msg('Event recorded. Existing plan and decision cleared because evidence changed.')}}else if(k==='strategize'){panel.innerHTML='<h3>Review plan</h3><p>Prepare a non-executing review checklist from the event.</p><button class="primary" id="plan" '+(!state.event?'disabled':'')+'>Create review plan</button>';if(state.plan)msg(state.plan.steps.join('\n'));$('#plan').onclick=()=>{if(!state.event)return;state.plan={at:time(),steps:['Confirm the reported event with the responsible owner.','Preserve the relevant evidence and document scope.','Review potential impact: '+state.event.impact+'.','Request authorized human review before any operational change.'],status:'proposed'};state.decision=null;record('plan-created');msg(state.plan.steps.join('\n'))}}else if(k==='respond'){panel.innerHTML='<h3>Approval decision</h3><p>'+(state.plan?'Review the proposed plan before recording a decision.':'Create a review plan first.')+'</p><label><input type="checkbox" id="review" '+(!state.plan||state.decision?'disabled':'')+'> I reviewed the proposed plan</label><div class="actions"><button class="primary" id="approve" disabled>Record approval</button><button class="secondary" id="decline" disabled>Record decline</button></div>';if(state.decision)msg('Decision: '+state.decision.status+'. No external action executed.');else if(state.plan)msg('Proposed review plan:\n'+state.plan.steps.join('\n'));$('#review').onchange=()=>{const allowed=!!state.plan&&!state.decision&&$('#review').checked;$('#approve').disabled=$('#decline').disabled=!allowed};function decide(value){if(!state.plan||state.decision||!$('#review').checked)return;state.decision={status:value,at:time(),externalAction:false};record('decision-recorded');render('respond')}$('#approve').onclick=()=>decide('approved-local-only');$('#decline').onclick=()=>decide('declined-local-only')}else{panel.innerHTML='<h3>Evidence report</h3><p>Export the current record as JSON, including its local provenance.</p><button class="primary" id="export" '+(!state.event?'disabled':'')+'>Export report</button>';if(state.event)msg('Event: '+state.event.summary+'\nPlan: '+(state.plan?'Proposed':'Not created')+'\nDecision: '+(state.decision?.status||'Not recorded'));$('#export').onclick=()=>{if(!state.event)return;const blob=new Blob([JSON.stringify({product:'Sarissa',mode:'local-demo',exportedAt:time(),...state},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sarissa-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openSection(b.dataset.open));document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openWorkspace(b.dataset.tab));document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

$('#entry-form').onsubmit=e=>{e.preventDefault();entryRole=$('#entry-role').value;if(!entryRole)return;$('#orientation-role').textContent='Selected perspective: '+$('#entry-role').selectedOptions[0].textContent;$('#scope-agree').checked=false;$('#launch-demo').disabled=true;window.sarissaNavigate('orientation')};
$('#scope-agree').onchange=()=>{$('#launch-demo').disabled=!$('#scope-agree').checked};
$('#launch-demo').onclick=()=>{if(!entryRole||!$('#scope-agree').checked)return;demo=true;openWorkspace(target)};
$('#request-form').onsubmit=e=>{e.preventDefault();const role=$('#request-role').value,purpose=$('#request-purpose').value;if(!role||!purpose)return;requestDraft={product:'Sarissa',role,purpose,status:'UNSUBMITTED',createdAt:time()};$('#request-summary').textContent='Requested role: '+$('#request-role').selectedOptions[0].textContent+' / Purpose: '+$('#request-purpose').selectedOptions[0].textContent;window.sarissaNavigate('request-review')};
$('#download-request').onclick=()=>{if(requestDraft)download('sarissa-access-request.json',JSON.stringify(requestDraft,null,2))};
$('#download-guide').onclick=()=>download('sarissa-quick-start.txt','SARISSA / Local preview\n1. Enter Sarissa and select a perspective.\n2. Acknowledge the demo scope.\n3. Record fictional event details.\n4. Prepare a review plan.\n5. Review and record a local decision.\n6. Export JSON evidence.\nNo live account access or external actions.', 'text/plain');
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{example={signin:'Fictional example: unexpected sign-in alert.',service:'Fictional example: reported service interruption.',concern:'Fictional example: reported security concern.'}[b.dataset.example];openSection('detect')});

(()=>{
'use strict';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
// Regions are in the original artwork's coordinate system. The fixed architecture and HTML are never distorted.
const areas=[[.08,.858,.84,.137,'water'],[.08,.664,.40,.053,'water'],[.57,.686,.36,.025,'water'],[.804,.331,.05,.137,'fall'],[.906,.334,.04,.044,'fall'],[.85,.55,.068,.073,'fall'],[.529,.628,.233,.047,'fall'],[.015,.083,.155,.176,'foliage'],[.93,.402,.066,.16,'foliage'],[.649,.34,.085,.253,'energy'],[.567,.202,.053,.35,'serpent'],[.748,.202,.045,.35,'serpent'],[.382,.075,.16,.11,'cloud'],[.005,.855,.095,.13,'foliage'],[.658,.12,.054,.205,'energy'],[.32,.667,.25,.047,'water']];document.querySelector('.water-motion').dataset.motionRegions=String(areas.length);
const scenes=[{root:document.querySelector('.desktop'),img:document.querySelector('.desktop .art'),areas},{root:document.querySelector('.portrait-world'),img:document.querySelector('.portrait-art'),areas:[[.03,.61,.94,.38,'water'],[.57,.31,.09,.21,'fall'],[.79,.45,.18,.10,'fall'],[.0,.49,.62,.065,'fall'],[.34,.09,.13,.39,'energy'],[.02,.14,.11,.29,'serpent'],[.43,.14,.10,.29,'serpent'],[.85,.30,.14,.16,'foliage']]}];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const cache=new Map();const visible=new Map(scenes.map(s=>[s.root,true]));
if('IntersectionObserver'in window){const ob=new IntersectionObserver(entries=>entries.forEach(e=>visible.set(e.target,e.isIntersecting)));scenes.forEach(s=>ob.observe(s.root))}
function setup(s,w,h){const {root,img}=s,c=root.querySelector('canvas');let state=cache.get(root);if(state&&state.w===w&&state.h===h)return state;c.width=w;c.height=h;const ctx=c.getContext('2d');const iw=img.naturalWidth,ih=img.naturalHeight;const source=document.createElement('canvas');source.width=w;source.height=h;source.getContext('2d').drawImage(img,0,0,w,h);const layers=s.areas.map(([x,y,rw,rh,kind],i)=>{const dx=Math.round(x*w),dy=Math.round(y*h),aw=Math.max(1,Math.round(rw*w)),ah=Math.max(1,Math.round(rh*h));const tile=document.createElement('canvas');tile.width=aw;tile.height=ah;const mask=document.createElement('canvas');mask.width=aw;mask.height=ah;const m=mask.getContext('2d');let g=m.createLinearGradient(0,0,aw,0);g.addColorStop(0,'transparent');g.addColorStop(.12,'#fff');g.addColorStop(.88,'#fff');g.addColorStop(1,'transparent');m.fillStyle=g;m.fillRect(0,0,aw,ah);m.globalCompositeOperation='destination-in';g=m.createLinearGradient(0,0,0,ah);g.addColorStop(0,'transparent');g.addColorStop(.13,'#fff');g.addColorStop(.86,'#fff');g.addColorStop(1,'transparent');m.fillStyle=g;m.fillRect(0,0,aw,ah);return {kind,i,dx,dy,aw,ah,tile,q:tile.getContext('2d'),mask};});state={w,h,ctx,source,layers};cache.set(root,state);return state;}
function draw(s,t){if(!visible.get(s.root)||!s.img.complete||!s.img.naturalWidth)return;const rect=s.root.getBoundingClientRect();if(!rect.width||!rect.height)return;const w=Math.round(rect.width),h=Math.round(rect.height),{ctx,source,layers}=setup(s,w,h),scale=w/1536,mobile=s.root.classList.contains('mobile-scene'),mag=mobile?Math.max(.53,scale):Math.max(.55,scale);ctx.clearRect(0,0,w,h);
for(const {kind,i,dx,dy,aw,ah,tile,q,mask} of layers){q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,aw,ah);
if(kind==='water'){
 for(let row=0;row<ah;row+=2){let ht=Math.min(2,ah-row),depth=row/ah;const shift=(Math.sin(row*.19-t*2.2+i)*1.3+Math.sin(row*.09+t*1.4)*1.6)*(1.0+depth*1.3)*mag;let sx=clamp(dx+shift,0,w-aw);let sy=clamp(dy+row+Math.sin(row*.14-t*2.0)*.55*mag,0,h-ht);q.drawImage(source,sx,sy,aw,ht,0,row,aw,ht);}
 // Sparse traveling specular bands preserve the original reflection colors.
 q.globalCompositeOperation='screen';for(let k=0;k<7;k++){const yy=((t*9*mag+k*ah/7)%ah+ah)%ah;const xx=(.2+.58*(.5+.5*Math.sin(i*2.4+k*3.1)))*aw;const span=(.10+.12*(.5+.5*Math.sin(k*7)))*aw;const g=q.createLinearGradient(xx-span,0,xx+span,0);g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(247,184,255,.18)');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(xx-span,yy,span*2,Math.max(1,mag));}
}else if(kind==='fall'){
 // Crossfade two advancing texture samples. Both advance downwards, avoiding a simple back-and-forth wobble.
 const cycle=Math.max(7,ah*.12),phase=(t*(mobile?26:42)*mag+i*3)%cycle;const f=phase/cycle;const blend=smooth(0,1,f);
 for(let row=0;row<ah;row+=2){const ht=Math.min(2,ah-row),edge=smooth(0,ah*.17,row)*smooth(0,ah*.17,ah-row);const sx=clamp(dx+Math.sin(row*.1-t*2+i)*.8*mag,0,w-aw);const ya=clamp(dy+row-phase*edge,dy,dy+ah-ht),yb=clamp(dy+row+(cycle-phase)*edge,dy,dy+ah-ht);q.globalAlpha=1;q.drawImage(source,sx,ya,aw,ht,0,row,aw,ht);q.globalAlpha=blend;q.drawImage(source,sx,yb,aw,ht,0,row,aw,ht);}
 q.globalAlpha=1;q.globalCompositeOperation='screen';for(let k=0;k<6;k++){const xx=aw*(.1+.8*((k*0.618+i*.2)%1)),yy=(t*(24+k*3)*mag+k*ah*.29)%ah;const g=q.createLinearGradient(0,yy-10*mag,0,yy+14*mag);g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(207,213,255,.25)');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(xx,yy-10*mag,Math.max(1,1.8*mag),24*mag);}
}else if(kind==='energy'){
 q.drawImage(source,dx,dy,aw,ah,0,0,aw,ah);q.globalCompositeOperation='screen';const yy=ah*(1-(t*.34%1));const g=q.createLinearGradient(0,yy-ah*.12,0,yy+ah*.12);g.addColorStop(0,'transparent');g.addColorStop(.5,'rgba(232,100,255,.20)');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(0,0,aw,ah);
}else{
 const amplitude=(kind==='foliage'?1.9:kind==='cloud'?2.4:1.85)*mag;for(let row=0;row<ah;row+=3){const ht=Math.min(3,ah-row),shift=Math.sin(t*(kind==='cloud'?.22:kind==='serpent'?.7:1.05)+row*.05+i)*amplitude;const sx=clamp(dx+shift,0,w-aw);q.drawImage(source,sx,dy+row,aw,ht,0,row,aw,ht);}
}
 q.globalAlpha=1;q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0);q.globalCompositeOperation='source-over';ctx.globalAlpha=kind==='cloud'?.46:kind==='foliage'?.74:kind==='serpent'?.64:kind==='energy'?.75:.79;ctx.drawImage(tile,dx,dy);ctx.globalAlpha=1;
} ctx.save();for(let k=0;k<11;k++){const phase=(t*(.055+k*.002)+k*.091)%1;const x=w*(.025+.17*((k*.618)%1)+.023*Math.sin(phase*6.283+k));const y=h*(.09+.32*phase);const fade=Math.sin(phase*Math.PI);ctx.globalAlpha=.37*fade;ctx.fillStyle=k%2?'#f6a5e9':'#ffdbeb';ctx.beginPath();ctx.ellipse(x,y,Math.max(.7,w*.0018),Math.max(.45,w*.0009),t*.55+k,0,Math.PI*2);ctx.fill();}ctx.restore(); s.root.querySelector('canvas').dataset.frames=String((Number(s.root.querySelector('canvas').dataset.frames)||0)+1);
}
let frameId=null,previousFrame=null,lastDraw=null,elapsed=0;
function syncMotion(){if(motion.matches||document.hidden){if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;previousFrame=null;lastDraw=null;return;}if(frameId===null)frameId=requestAnimationFrame(frame);}
function frame(ms){
 frameId=null;
 if(motion.matches||document.hidden){syncMotion();return;}
 // Advance only visible animation time, with no jump after a hidden tab or long frame stall.
 if(previousFrame!==null)elapsed+=Math.min(50,Math.max(0,ms-previousFrame));
 previousFrame=ms;
 if(lastDraw===null||ms-lastDraw>=32){lastDraw=ms;for(const s of scenes)draw(s,elapsed/1250)}
 syncMotion();
}
motion.addEventListener('change',()=>{if(motion.matches)for(const s of scenes){const c=s.root.querySelector('canvas');c.getContext('2d').clearRect(0,0,c.width,c.height);c.dataset.frames='0'}syncMotion();});
document.addEventListener('visibilitychange',syncMotion);
syncMotion();

const button=document.querySelector('.sound'),label=button.querySelector('.sound-label');let audio,master,enabled=false;function start(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Audio unavailable');audio=new C();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);const n=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate),samples=n.getChannelData(0);let previous=0;for(let i=0;i<samples.length;i++){previous=.83*previous+.17*(Math.random()*2-1);samples[i]=previous}const source=audio.createBufferSource();source.buffer=n;source.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1300;const wash=audio.createGain();wash.gain.value=.34;source.connect(filter).connect(wash).connect(master);source.start();for(const hz of [55,82.41,110]){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=hz;g.gain.value=.016;o.connect(g).connect(master);o.start()}}function display(){button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Mute ambience':'Enable ambience');label.textContent=enabled?'Mute ambience':'Enable ambience'}button.addEventListener('click',async()=>{button.disabled=true;try{if(!audio)start();if(!enabled){await audio.resume();enabled=true;master.gain.setTargetAtTime(.24,audio.currentTime,.18)}else{enabled=false;master.gain.setTargetAtTime(0,audio.currentTime,.12)}display()}catch{enabled=false;display();label.textContent='Ambience unavailable'}finally{button.disabled=false}});document.addEventListener('visibilitychange',()=>{if(audio&&enabled){if(document.hidden)audio.suspend();else audio.resume().catch(()=>{})}});
})();

(()=>{
'use strict';
const pages=new Set(['home','overview','capabilities','cases','resources','access','orientation','request','request-review',...workspaceKeys]);
const nav=document.getElementById('glass-nav'), front=document.getElementById('home'), flow=document.querySelector('.glass-flow'), foot=document.querySelector('.foot');
const canonical=document.querySelectorAll('#world .canon-nav,#world .canon-hero,#world .canon-waterline');
function route(){let key=location.hash.slice(1);if(workspaceKeys.includes(key)&&!demo){target=key;key='access'}if(key==='orientation'&&!entryRole)key='access';if(key==='request-review'&&!requestDraft)key='request';return pages.has(key)?key:'home'}
function pageFor(key){return document.getElementById(workspaceKeys.includes(key)?'workspace-page':key)}
let shownRoute=null, routeFocusGeneration=0;
function routeFocus(key){
 if(key==='home'){
  const homeControl=[...document.querySelectorAll('[data-open="home"]')].find(el=>!el.closest('[hidden],[inert]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
  if(homeControl){homeControl.focus({preventScroll:true});return}
  front.tabIndex=-1;front.focus({preventScroll:true});return;
 }
 const heading=pageFor(key).querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
}
function show(deferFocus=false){const key=route(), home=key==='home',previous=shownRoute;shownRoute=key;document.body.dataset.route=key;document.body.classList.toggle('scrolled',!home);front.hidden=!home;flow.hidden=home;foot.hidden=home;nav.inert=home;canonical.forEach(el=>el.inert=!home);document.querySelectorAll('.glass-page').forEach(el=>el.hidden=el!==pageFor(key));if(workspaceKeys.includes(key))render(key);nav.querySelectorAll('[data-open]').forEach(el=>{if(el.dataset.open===key)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});window.scrollTo({top:0,behavior:'instant'});document.title=home?'Sarissa | Cybersecurity Assessment & Defense Validation':pageFor(key).querySelector('h2').textContent+' | Sarissa';document.dispatchEvent(new Event('sarissa:routechange'));if(previous!==null&&previous!==key){const generation=++routeFocusGeneration;if(deferFocus)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(routeFocusGeneration===generation&&shownRoute===key)routeFocus(key)}));else routeFocus(key);}}
window.sarissaNavigate=function(key){if(!pages.has(key))return;const next=key==='home'?'#home':'#'+key;if(location.hash!==next)history.pushState(null,'',next);show();};
addEventListener('popstate',()=>show(true));addEventListener('hashchange',()=>show(true));show();
})();

(()=>{
 const welcome=document.querySelector('#welcome-tour');
 const voice=welcome.querySelector('audio');
 const controls=[...document.querySelectorAll('[data-welcome-play]')];
 const home=()=>document.body.dataset.route==='home';
 let opener=null;
 function syncLabels(){
  const label=!voice.paused&&!voice.ended?'Pause intro':voice.ended?'Replay intro':voice.currentTime>0?'Resume intro':'Play intro';
  for(const button of controls)button.textContent=label;
 }
 function playIntro(){
  if(!home())return;
  if(voice.ended)voice.currentTime=0;
  voice.play().catch(syncLabels);
  syncLabels();
 }
 for(const event of ['play','playing','pause','ended','error'])voice.addEventListener(event,syncLabels);
 // Narrated welcome is opt-in. Never play or resume on page arrival,
 // restored visibility, route navigation, or programmatic click.
 for(const button of controls)button.addEventListener('click',event=>{
  if(!event.isTrusted||document.hidden)return;
  if(voice.paused||voice.ended)playIntro();else voice.pause();
 });
 document.querySelectorAll('[data-welcome]').forEach(button=>button.addEventListener('click',()=>{opener=button;welcome.showModal();}));
 welcome.querySelector('form').addEventListener('submit',()=>voice.pause());
 welcome.addEventListener('cancel',()=>voice.pause());
 welcome.addEventListener('close',()=>{voice.pause();if(home()&&location.hash!=='#cases'&&opener&&!opener.closest('[hidden]'))opener.focus();});
 welcome.querySelector('a[href="/#cases"]').addEventListener('click',()=>{voice.pause();welcome.close();});
 document.addEventListener('sarissa:routechange',()=>{if(!home()){voice.pause();if(welcome.open)welcome.close();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)voice.pause();});
 window.addEventListener('pagehide',()=>voice.pause());
 syncLabels();
})();
