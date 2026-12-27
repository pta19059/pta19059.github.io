import {Track,stages} from './track.js';
import {Garage} from './garage.js';
import {carById} from './fleet.js';
import {clamp} from './model.js';
import {Renderer} from './render.js';
import {AudioRig,DEFAULT_SNOW_VOLUME} from './sfx.js';
import {Particles,effects} from './effects.js';
import {initial,clock,FixedDrive,gearOf,revs} from './race.js';
import {sectors,medal,gapAt} from './challenge.js';
import {Navigator,turnColors} from './map.js';
const $=id=>document.getElementById(id);
const show=(id,v)=>$(id).hidden=!v;
const set=(id,v)=>{const el=$(id);if(el.textContent!==String(v))el.textContent=v};
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const btn=(id,fn)=>$(id).addEventListener('click',e=>{e.currentTarget.blur();fn()});
const get=(key,def=0)=>{try{return JSON.parse(localStorage.getItem('brick.snow.v2.'+key))??def}catch{return def}};
const sessionSave=new Map();
const save=(key,v)=>{sessionSave.set(key,v);try{localStorage.setItem('brick.snow.v2.'+key,JSON.stringify(v));return true}catch{return false}};
const recall=(key,def=0)=>sessionSave.has(key)?sessionSave.get(key):get(key,def);
const km=n=>(n/1000).toFixed(2)+' km';
const scene=$('scene'),ctx=scene.getContext('2d',{alpha:false}),fx=new Particles($('fx'));
// Old single-car records stay intact. Livery, per-car scores and garage selections are additive.
let liveries=get('liveries',{brick:get('paint',0)||-1});
const selected=carById(get('car',get('paint',0)?'brick':'impreza'));
let engine,t,q=initial(liveries[selected.id]??-1,get('cam'),selected),state='menu',panel='',settings=false,flags=get('fx',4095),paused=false;
const sound=new AudioRig(get('sound',true),get('snowVolume',DEFAULT_SNOW_VOLUME));
let last=0,countdown=0,timeNote=0,note='',scale=358000,frameDirty=true,ready=false;
const keys={},fingers=new Map(),pressed=new Set();
let best=0,sim,lightSeconds=.92,goLight=0;
let reduce=!!get('reduced',matchMedia('(prefers-reduced-motion: reduce)').matches),mapOn=get('navigator',true);
document.body.classList.toggle('calm',reduce);
const routeMap=new Navigator($('navigator'));
const shop=new Garage(()=>frameDirty=true,clickTone,closeGarage);
function openGarage(){
 clickTone();hideDialog();resetKeys();setSettings(false);
 state='garage';document.body.dataset.state='garage';
 show('home',false);show('race',false);show('actions',false);show('garage',true);
 shop.open(initial(q.paint,q.cam,q.car),t,liveries,recall('scores'+t.i,{}));
 sound.update(q,false);frameDirty=true;
}
function closeGarage(apply){
 if(apply){
    const c=shop.view.car;
    liveries=shop.paints;save('liveries',liveries);save('car',c.id);
    q=initial(shop.view.paint,q.cam,c);
 }
 clickTone();menu();
}
function updateCar(){
 set('activeCar',q.car.full);
 $('openGarage').classList.toggle('longCar',q.car.full.length>20);
 $('openGarage').setAttribute('aria-label','Open garage · '+q.car.full);
}
function readBest(){best=recall('record'+t.i);show('best',!!best);$('best').querySelector('span').textContent='BEST  '+clock(best)}
function selectTrack(i){
 t=new Track(i);engine.use(t);save('stage',i);readBest();
 set('stageName',t.name);set('stageMeta','STAGE 0'+(i+1)+' · '+km(t.len).toUpperCase());set('routeTitle',t.name);frameDirty=true;
}
function clickTone(){sound.unlock();sound.tone(545,.06,.10,380)}
function menu(){
 hideDialog();setSettings(false);resetKeys();state='menu';document.body.dataset.state='menu';show('home',true);show('race',false);show('actions',true);show('garage',false);updateCar();
 show('pauseBtn',false);show('camera',false);show('help',true);q=initial(q.paint,q.cam,q.car);readBest();frameDirty=true;sound.update(q,false);
}
function start(){
 const quick=state!=='menu'&&state!=='finishNext';

 sound.unlock();hideDialog();setSettings(false);resetKeys();
 q=initial(q.paint,q.cam,q.car);sim=new FixedDrive();goLight=0;
 engine.trails.fill(0);state='countdown';document.body.dataset.state='race';
 lightSeconds=quick?.36:.92;countdown=lightSeconds*3;show('navigator',mapOn);
 show('home',false);show('race',true);show('pauseBtn',true);show('camera',true);show('help',false);
 last=performance.now();note='';timeNote=0;set('signal','');$('signal').classList.remove('waiting','recovery');$('touch').removeAttribute('data-recover');set('count','');light(3);hud();frameDirty=true;
}
function light(n){
 const label=n===0?'GO!':String(n);
 if($('count').textContent===label)return;
 q.lights=n;frameDirty=true;
 set('count',label);$('count').classList.remove('pop');void $('count').offsetWidth;$('count').classList.add('pop');
 sound.tone(n?585:996,n?.22:.42,.32);
}
function message(txt,sec){note=txt;timeNote=q.time+sec}
function hud(){
 const speed=Math.round(q.speed*3.6),gear=gearOf(q.speed,q.car);
 set('kmh',speed);set('gear',gear);set('timer',clock(q.time));
 let remaining=t.len-q.s;set('remaining',remaining>999?km(remaining):Math.ceil(remaining)+' m');
 if(mapOn)routeMap.draw(t,q,engine.trails);
 $('bar').style.width=(q.s/t.len*100)+'%';
 $('rpm').firstElementChild.style.width=(10+88*revs(q.speed,gear,q.car))+'%';
 let bend=t.cues.find(c=>c.end-Math.min(25,10+q.speed*.27)>q.s&&c.s<t.len-15);
 let visible=!q.stuck&&bend&&bend.s-q.s<Math.max(52,q.speed*2.7)&&q.time>=.73;
 show('pace',!!visible);
 if(visible){
  let s=$('pace').querySelector('svg');
  s.style.transform='scaleX('+bend.side+')';s.style.background=turnColors[bend.risk];
  $('pace').querySelector('strong').textContent=bend.s-q.s>4?Math.round((bend.s-q.s)/5)*5+' m':(bend.side===1?'R':'L');
 }
 if(state==='race'){
   if(!goLight)set('count','');
   const waiting=!goLight&&q.time===0;
   $('signal').classList.toggle('waiting',waiting);
   $('signal').classList.toggle('recovery',!!q.stuck);
   const exit=q.stuck>0?'left':'right';
   if(q.stuck)$('touch').dataset.recover=exit;
   else if($('touch').hasAttribute('data-recover'))$('touch').removeAttribute('data-recover');
   let txt=waiting?(matchMedia('(pointer:coarse),(max-width:800px)').matches?'HOLD GAS':'HOLD ↑ OR W'):q.stuck?(exit==='left'?'← STEER LEFT':'STEER RIGHT →'):q.time<timeNote?note:q.driftM>2?'DRIFT  '+Math.round(q.driftM)+' m':q.time>1&&q.speed<1&&!q.brake?'ACCELERATE':remaining<90?'FINISH':'';
   set('signal',txt);
 }
}
function draw(hi=false){
 const w=innerWidth,h=innerHeight,garage=state==='garage';
 let target=hi?Math.min(garage?1480000:state==='menu'?3330000:1280000,w*h*Math.max(1.56,Math.min(2,devicePixelRatio))**2):Math.min(Math.round(scale/32000)*32000,Math.max(185000,w*h*1.15));
 const k=Math.sqrt(target/(w*h)),ww=Math.max(2,Math.floor(w*k)),hh=Math.max(2,Math.floor(h*k));
 if(ww!==scene.width||hh!==scene.height){scene.width=ww;scene.height=hh;engine.size(ww,hh)}
 engine.flags=reduce?flags&~1024:flags;
 const before=performance.now();
 const view=garage?shop.view:state==='race'&&!paused?sim.visual(q):q;
 const data=engine.render(view,state==='menu'||garage,reduce,garage);
 ctx.putImageData(new ImageData(data,ww,hh),0,0);
 const elapsed=performance.now()-before;
 if(!hi&&state==='race'){
   const target=clamp(29/Math.max(elapsed,3),.75,1.22);
   scale=clamp(scale*(1+.21*(target-1)),176000,1100000);
 }
 frameDirty=false;
}
// Use the same monotonic clock for physics, button transitions and the countdown.
// A delayed paint must not prolong a held key or swallow a tap between frames.
let lastPaint=0;
function advanceRace(now){
 if(!ready||paused||state!=='race'&&state!=='countdown'||now<=last)return;
 let dt=Math.min(1,(now-last)/1000);last=now;
 if(!paused&&state==='countdown'){
  countdown-=dt;
  if(countdown<=0){state='race';light(0);goLight=.63;message('',0);dt=-countdown}
  else light(Math.ceil(countdown/lightSeconds));
 }
 if(!paused&&state==='race'){
   let prev=q.checkpoint,hit=q.hits;
   const waiting=!goLight&&!q.time&&!keys.gas;
   goLight=Math.max(0,goLight-dt);
   if(waiting)return;
   if(sim.advance(dt,q,t,keys,engine.trails))finish();
   if(q.time>0)frameDirty=true;
   if(prev!==q.checkpoint){message('SECTOR '+q.checkpoint+'   '+clock(q.splits.at(-1)),1.33);sound.tone(760,.123,.155)}
   if(q.hits>hit){sound.tone(152,.245,.27+q.impact*.14,39);if(!reduce)fx.hit(q,engine,flags&256)}
   hud();
 }
}
function frame(){
 if(!ready)return;
 const now=performance.now(),dt=lastPaint?Math.min(.12,(now-lastPaint)/1000):0;
 lastPaint=now;
 advanceRace(now);
 if(frameDirty)draw(state==='menu'||state==='countdown'||(state==='race'&&!q.time)||(state==='garage'&&!shop.dragging));
 sound.update(q,!paused&&state==='race');
 if(!paused)fx.draw(dt,q,state==='race',flags&256,engine,reduce);
 requestAnimationFrame(frame);
}
// Some displays stop issuing animation frames regularly. Keep the 120 Hz
// simulation supplied with elapsed time while visible, without forcing a paint.
setInterval(()=>{
 if(!ready||paused||document.hidden||state!=='race'&&state!=='countdown')return;
 const now=performance.now();
 if(now-last>48)advanceRace(now);
},40);
function dialog(id,title,html,close=true){

 paused=true;resetKeys();panel=id;show('veil',true);show('exit',close);set('dialogTitle',title);
 $('content').innerHTML=html;$('veil').querySelector('.sheet').scrollTop=0;sound.update(q,false);
 $('home').inert=true;$('actions').inert=true;$('race').inert=true;$('settings').inert=true;
 if(state!=='menu')frameDirty=true;
}
function hideDialog(){
 show('veil',false);paused=false;panel='';last=performance.now();
 for(let id of ['home','actions','race','settings'])$(id).inert=false;
}
function dismiss(){if(panel==='finish')return menu();if(panel==='help'&&state!=='menu'){hideDialog();pause();return}hideDialog()}
const action=(id,label,primary=false)=>'<button class="plain '+(primary?'main':'')+'" id="'+id+'">'+label+'</button>';
function stageMenu(){
 clickTone();setSettings(false);
 let html=stages.map(a=>'<button class="selectStage '+(t.i===a.i?'active':'')+'" id="stage'+a.i+'"><span class="ordinal">0'+(a.i+1)+'</span><span><strong>'+a.name+'</strong><small>'+km(a.len)+' · '+a.tag+(recall('record'+a.i)?' · '+clock(recall('record'+a.i)):'')+'</small></span>'+(a.i===t.i?icon('tick'):'')+'</button>').join('');
 dialog('stages','Select stage',html);
 stages.forEach(a=>btn('stage'+a.i,()=>{clickTone();selectTrack(a.i);hideDialog()}));
}
function pause(){
 if(paused){if(panel==='pause')hideDialog();return}
 if(state==='menu'||state==='finish')return;
 setSettings(false);
 dialog('pause','Paused','<p>'+t.name+' · '+clock(q.time)+' · '+km(q.s)+'</p>'+action('resume','Resume',true)+action('retry','Restart')+action('guide','Controls')+action('quit','Main menu'),false);
 btn('resume',hideDialog);btn('retry',start);btn('quit',menu);btn('guide',help);
}
function finish(){
 state='finish';let pb=!best||gapAt(q.time,best)<0,saved=true;
 if(pb){saved=save('record'+t.i,q.time);best=q.time}
 const scores=recall('scores'+t.i,{});
 const carPB=!scores[q.car.id]||gapAt(q.time,scores[q.car.id])<0;
 if(carPB){scores[q.car.id]=q.time;saved=save('scores'+t.i,scores)&&saved}
 let outcome=medal(t,q.time);
 let html='<div class="bigtime">'+clock(q.time)+'</div><div class="medal">'+icon('cup')+outcome+'</div>';
 html+='<div class="finishCar">'+q.car.full+' · '+(carPB?'New best for this car':'Car best  '+clock(scores[q.car.id]))+'</div>';
 html+='<div class="line"><b>'+(pb?'New personal best':'Personal best')+'</b>'+clock(best)+'</div>';
 html+='<div class="line"><b>Gold target</b>'+clock(t.Gold)+'</div>';
 html+='<div class="sectors">'+sectors(q).map((time,i)=>'<div><small>SECTOR '+(i+1)+'</small><b>'+time+'</b></div>').join('')+'</div>';
 html+='<div class="stats"><span>'+q.hits+(q.hits===1?' hit':' hits')+'</span><span>'+Math.round(q.peak*3.6)+' km/h</span><span>Drift '+Math.round(q.longest)+' m</span></div>';
 if(!saved)html+='<p>Storage is unavailable. Your time will only be saved for this session.</p>';
 html+=action('retry','Retry',true)+action('next','Next stage')+'<div class="endOptions">'+action('garageEnd','Garage')+action('quit','Main menu')+'</div>';
 dialog('finish','Stage complete!',html);btn('garageEnd',openGarage);btn('retry',start);btn('quit',menu);
 btn('next',()=>{selectTrack((t.i+1)%3);state='finishNext';start()});
 sound.tone(650,.46,.32,1100);
}
function help(){
 setSettings(false);clickTone();
 let touch=matchMedia('(pointer:coarse)').matches||innerWidth<=800;
 let keys=touch?[['Steer','←','→'],['Gas and brake','GAS','BRAKE'],['Drift','Handbrake'],['Switch view','Camera button']]:[['Steer','←','→','A','D'],['Accelerate','↑','W'],['Brake','↓','S'],['Handbrake','Space'],['Switch camera','C'],['Pause','Esc'],['Restart','R'],['Graphics','G']];
 const rows=keys.map(([label,...k])=>'<div class="line">'+label+'<div class="keyset">'+k.map(key=>'<kbd>'+key+'</kbd>').join('')+'</div></div>').join('');
 const mix='<div class="snowMix"><label for="snowVolume">Snow volume</label><output id="snowValue" for="snowVolume">'+sound.snowVolume+'%</output><input type="range" id="snowVolume" min="0" max="100" value="'+sound.snowVolume+'" aria-valuetext="'+sound.snowVolume+'%"></div>';
 const guide=touch?'Hold GAS to start. Tap the left or right arrow to steer.':'Hold ↑ or W to start. Tap ← or → to steer.';
 dialog('help','Controls','<p>'+guide+' Release the arrows to keep your heading. At a snowbank, hold the indicated arrow to turn away, then accelerate. Tap the handbrake while turning to drift.</p>'+mix+rows+'<button role="switch" id="mapToggle" class="switch" aria-checked="'+mapOn+'">Minimap<i></i></button><p class="mapKey"><span><i></i>Gentle</span><span><i></i>Medium</span><span><i></i>Sharp</span></p><button role="switch" id="reduced" class="switch" aria-checked="'+reduce+'">Reduce motion<i></i></button>'+action('got','Done',true));
 $('snowVolume').oninput=e=>{
   sound.snowVolume=e.target.valueAsNumber;
   set('snowValue',sound.snowVolume+'%');
   e.target.setAttribute('aria-valuetext',sound.snowVolume+'%');
   save('snowVolume',sound.snowVolume);
 };
 btn('mapToggle',()=>{mapOn=!mapOn;save('navigator',mapOn);show('navigator',mapOn);if(mapOn&&state!=='menu')routeMap.draw(t,q,engine.trails);$('mapToggle').setAttribute('aria-checked',mapOn)});
 btn('reduced',()=>{reduce=!reduce;document.body.classList.toggle('calm',reduce);save('reduced',reduce);$('reduced').setAttribute('aria-checked',reduce);frameDirty=true});
 btn('got',dismiss);
}
function prompts(){
 clickTone();
 const intro='Build a 3D rally game with a brick-built car and a chase camera. Set the stages in a snowy landscape with fir trees, chalets and a lake. Give each visual effect its own switch.';
 const data=effects.map(([,en,text],i)=>({title:(i+1)+'. '+en,text}));
 dialog('prompts','12 graphics prompts','<p>Original Brick Rally prompts inspired by the visual effects in the reel.</p>'+action('copy','Copy all',true)+'<div class="copy"><p>'+intro+'</p>'+data.map(x=>'<h3>'+x.title+'</h3><p>'+x.text+'</p>').join('')+'</div>');
 btn('copy',async()=>{try{await navigator.clipboard.writeText(intro+'\n\n'+data.map(x=>x.title+'\n'+x.text).join('\n\n'));set('copy','Copied')}catch{let r=document.createRange();r.selectNodeContents(document.querySelector('.copy'));getSelection().removeAllRanges();getSelection().addRange(r);set('copy','Text selected')}})
}
function setSettings(v){
 settings=v;show('settings',v);$('graphics').setAttribute('aria-expanded',v);
 if(v)$('settings').scrollTop=0;
}
const lightMask=1+2+4+8+16+128+256+2048;
function changeFlags(mask){
 flags=mask;save('fx',flags);frameDirty=true;
 effects.forEach((v,i)=>$('fx'+i).setAttribute('aria-checked',!!(flags&(1<<i))));
 for(let [id,m] of [['allFx',4095],['lightFx',lightMask],['noFx',0]])$(id).classList.toggle('pick',mask===m);
}
function audioIcon(){
 $('sound').innerHTML=icon(sound.enabled?'volume':'mute');$('sound').setAttribute('aria-pressed',sound.enabled);
}
function toggleSound(){sound.set(!sound.enabled);save('sound',sound.enabled);audioIcon();if(sound.enabled)clickTone()}
function camera(){q.cam=q.cam?0:1;save('cam',q.cam);frameDirty=true}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{show('fullscreen',false)}
}
function controls(){
 btn('openGarage',openGarage);audioIcon();
 effects.forEach(([name,en],i)=>{
   let el=document.createElement('button');el.className='switch';el.id='fx'+i;el.setAttribute('role','switch');el.title=en;el.innerHTML=name+'<i></i>';
   $('switches').append(el);btn(el.id,()=>changeFlags(flags^(1<<i)));
 });
 changeFlags(flags);
 btn('play',start);btn('stagePicker',stageMenu);btn('sound',toggleSound);btn('help',help);btn('camera',camera);
 btn('fullscreen',fullscreen);btn('pauseBtn',pause);btn('exit',dismiss);btn('graphics',()=>setSettings(!settings));btn('closeSet',()=>setSettings(false));
 btn('allFx',()=>changeFlags(4095));btn('lightFx',()=>changeFlags(lightMask));btn('noFx',()=>changeFlags(0));btn('prompts',prompts);
 if(!document.fullscreenEnabled)show('fullscreen',false);
 document.addEventListener('fullscreenchange',()=>{$('fullscreen').innerHTML=icon(document.fullscreenElement?'reduce':'full');resize()});
 $('veil').addEventListener('click',e=>{if(e.target===$('veil')&&panel!=='finish')dismiss()});
 document.addEventListener('pointerdown',e=>{if(settings&&!panel&&!e.target.closest('#settings,#graphics,#touch,#actions'))setSettings(false)});
 for(let el of document.querySelectorAll('[data-input]')){
   el.addEventListener('pointerdown',e=>{
    e.preventDefault();sound.unlock();el.setPointerCapture(e.pointerId);fingers.set(e.pointerId,el.dataset.input);syncKeys();
   });
   if(['left','right'].includes(el.dataset.input)){
     el.addEventListener('pointermove',e=>{
       if(!fingers.has(e.pointerId))return;
       const box=$('wheel').getBoundingClientRect();
       const side=e.clientX<box.left+box.width*.5?'left':'right';
       if(side!==fingers.get(e.pointerId)){fingers.set(e.pointerId,side);syncKeys()}
     });
   }
   for(let type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{fingers.delete(e.pointerId);syncKeys()});
   el.oncontextmenu=e=>e.preventDefault();
 }
}
const bindings={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand'};
function syncKeys(){
 advanceRace(performance.now());
 for(let el of document.querySelectorAll('[data-input]')){
   let action=el.dataset.input;
   keys[action]=[...fingers.values(),...[...pressed].map(k=>bindings[k])].includes(action);
   el.classList.toggle('held',keys[action]);
 }
}
function resetKeys(){
 pressed.clear();fingers.clear();
 for(const el of document.querySelectorAll('[data-input]')){
  keys[el.dataset.input]=false;el.classList.remove('held');
 }
}
window.addEventListener('keydown',e=>{
 if(!ready||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.code;
 if(state==='garage'){shop.key(e);return}
 if(k==='Escape'||k==='KeyP'){
   e.preventDefault();if(e.repeat)return;
   if(panel){dismiss();return}if(settings){setSettings(false);return}pause();return;
 }
 if(e.target.tagName==='BUTTON'&&(k==='Enter'||k==='Space')&&e.target.matches(':focus-visible'))return;
 if(paused){
   if(e.repeat)return;
   if(k==='KeyR'&&['finish','pause'].includes(panel))start();
   if(k==='Enter'&&panel==='pause')hideDialog();
   if(k==='Enter'&&panel==='finish')start();
   return;
 }
 if(!e.repeat){
   if(k==='KeyG')setSettings(!settings);
   if(k==='KeyM')toggleSound();
   if(k==='KeyF')fullscreen();
   if(k==='KeyC'&&state!=='menu')camera();
   if(k==='KeyR'&&state!=='menu'){start();return}
   if(state==='menu'&&['Enter','KeyW','ArrowUp','Space'].includes(k)){e.preventDefault();start()}
 }
 if(k in bindings){e.preventDefault();if(!e.repeat){pressed.add(k);syncKeys()}}
});
window.addEventListener('keyup',e=>{if(pressed.delete(e.code))syncKeys()});
function lost(){resetKeys();if(!paused&&(state==='race'||state==='countdown'))pause()}
window.addEventListener('blur',lost);
document.addEventListener('visibilitychange',()=>{if(document.hidden)lost();last=performance.now()});
function resize(){fx.size(innerWidth,innerHeight);if(state==='race')hud();frameDirty=true}
window.addEventListener('resize',resize);
async function init(){
 const req=await fetch('./raster.wasm');if(!req.ok)throw Error('Missing renderer');
 const r=await WebAssembly.instantiate(await req.arrayBuffer());engine=new Renderer(r.instance.exports);
 selectTrack(clamp(get('stage'),0,2));controls();resize();menu();draw(true);show('loading',false);ready=true;requestAnimationFrame(frame);
}
init().catch(err=>{console.error(err);$('loading').querySelector('span').textContent='Couldn’t load the game. Try opening it in an up-to-date browser.';$('loading').insertAdjacentHTML('beforeend',action('reload','Reload',true));btn('reload',()=>location.reload())});
