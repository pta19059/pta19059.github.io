import {cars,groups,ranked,orders,transmission,toCSS,base} from './fleet.js';
import {initial,clock} from './race.js';
import {paint,clamp} from './model.js';
const $=id=>document.getElementById(id);
const bind=(id,fn)=>$(id).onclick=e=>{e.currentTarget.blur();fn()};
const value=(c,id)=>({top:c.top+' km/h',zero:c.zero.toFixed(2)+' s',grip:c.grip+'/100',brake:c.brake+'/100'})[id];
const fields=[['top','Top speed',130,185],['zero','0–100 km/h',4,2.34],['grip','Grip',50,100],['brake','Braking',50,100]];
const fill=(id,choices)=>choices.forEach(([key,name])=>$(id).add(new Option(name,key)));
export class Garage{
 constructor(update,tone,exit){
  this.update=update;this.tone=tone;this.exit=exit;
  this.dragging=false;this.angle=2.245;
  this.strip=$('showcase');
  fill('era',[['all','All cars'],...groups.map((s,i)=>[i,s])]);
  fill('order',Object.entries(orders));
  $('order').onchange=()=>{this.list(true);this.tone()};
  $('era').onchange=()=>{this.list(true);this.tone()};
  this.strip.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
      this.strip.scrollLeft+=e.deltaY;e.preventDefault();
    }
  },{passive:false});
  bind('leaveShop',()=>exit(false));bind('confirmCar',()=>exit(true));
  bind('prevCar',()=>this.move(-1));bind('nextCar',()=>this.move(1));
  bind('turnBtn',()=>this.rotate(Math.PI*.5));
  const pad=$('turntable');
  pad.onpointerdown=e=>{
    this.dragging=true;this.begin=e.clientX;this.start=this.angle;
    pad.setPointerCapture(e.pointerId);
  };
  pad.onpointermove=e=>{if(this.dragging){
    this.angle=this.start+(e.clientX-this.begin)*6.28/Math.max(226,pad.clientWidth*.69);
    this.view.rotation=this.angle;update();
  }};
  pad.onpointercancel=pad.onlostpointercapture=pad.onpointerup=()=>{if(this.dragging){this.dragging=false;update()}};
  const metrics=$('metrics');
  fields.forEach(([id,label])=>{
    metrics.insertAdjacentHTML('beforeend','<div class="metric" id="met-'+id+'"><div>'+label+'<b></b></div><i><em></em><s></s></i></div>');
  });
 }
 open(q,t,paints,scores){
  this.current=q.car;this.t=t;this.paints={...paints};this.scores=scores;
  this.view=initial(q.paint,q.cam,q.car);this.angle=this.view.rotation=2.245;
  this.dragging=false;
  $('era').value='all';$('order').value='grid';
  $('carCourse').textContent=t.name;
  this.list(false);
 }
 list(first){
  const sort=$('order').value;
  this.items=ranked($('era').value,sort,this.scores);
  $('carCount').textContent=String(this.items.length);
  this.strip.replaceChildren();
  for(let c of this.items){
   const el=document.createElement('button'),n=cars.indexOf(c);
   el.className='vehicleCard';
   if(c.name.length>=13)el.classList.add('longLabel');
   if(c.brand.length>7&&sort!=='grid'&&sort!=='name')el.classList.add('longBrand');
   el.setAttribute('aria-label',c.full);el.id='pickCar-'+c.id;
   const val=sort==='best'?(this.scores[c.id]?clock(this.scores[c.id]):'—'):value(c,sort);
   el.innerHTML='<small>'+c.brand+'</small><i aria-hidden="true"></i><strong>'+c.name+'</strong>'+(val?'<b>'+val+'</b>':'');
   el.querySelector('i').style.backgroundPosition=(n%4)*100/3+'% '+Math.floor(n/4)*100/7+'%';
   el.onclick=()=>{el.blur();this.choose(c);this.tone()};
   this.strip.append(el);
  }
  this.choose(first?this.items[0]:this.current,true);
 }
 choose(c,instant=false){
  const view=this.view;
  view.car=c;view.paint=this.paints[c.id]??-1;
  $('make').textContent=c.brand;$('vehicleName').textContent=c.name;
  $('drive').textContent=c.drive;$('drive').title=transmission[c.drive];
  $('carRecord').textContent=this.scores[c.id]?clock(this.scores[c.id]):'—';
  $('vehicleName').classList.toggle('longName',c.name.length>14);
  fields.forEach(([id,l,min,max])=>{
   const el=$('met-'+id),bar=el.querySelector('em'),ref=el.querySelector('s');
   const norm=x=>clamp((x[id]-min)/(max-min),.03,1)*100;
   el.querySelector('b').textContent=value(c,id);
   bar.style.width=norm(c)+'%';
   ref.hidden=c===this.current||c[id]===this.current[id];
   ref.style.left=norm(this.current)+'%';
   el.classList.toggle('superior',norm(c)>norm(this.current));
   el.classList.toggle('inferior',norm(c)<norm(this.current));
  });
  const fine=document.querySelector('.fineprint');
  fine.textContent=c===this.current?'In-game performance on snow':'Compared to '+this.current.brand+' '+this.current.name;
  this.strip.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el.id==='pickCar-'+c.id));
  const el=$('pickCar-'+c.id);
  if(el)this.strip.scrollTo({left:el.offsetLeft+el.offsetWidth/2-this.strip.clientWidth/2,behavior:instant||document.body.classList.contains('calm')?'instant':'smooth'});
  $('paints').replaceChildren();
  for(const [j,color,name] of [[-1,c.color,'Original livery'],...paint.map((v,k)=>[k,v[0],v[4]])]){
   if(c===base&&j===0)continue;
   const el=document.createElement('button');el.className='paint';
   el.innerHTML='<svg><use href="#tick"/></svg>';
   el.setAttribute('aria-label',name);el.title=name;el.dataset.paint=j;
   el.style.setProperty('--c',toCSS(color));el.style.setProperty('--d','#091832');
   if(j===-1)el.style.background='linear-gradient(130deg,'+toCSS(c.accent)+' 0 25%,'+toCSS(c.trim)+' 25% 44%,'+toCSS(c.color)+' 44%)';
   el.onclick=()=>{el.blur();this.tone();view.paint=j;this.paints[c.id]=j;this.colors();this.update()};
   $('paints').append(el);
  }
  this.colors();this.update();
 }
 colors(){
   for(let el of $('paints').children)el.setAttribute('aria-pressed',Number(el.dataset.paint)===this.view.paint);
 }
 rotate(turn){this.angle+=turn;this.view.rotation=this.angle;this.update()}
 move(step){
   const a=this.items;
   this.choose(a[(a.indexOf(this.view.car)+step+a.length)%a.length]);this.tone();
 }
 key(e){
   if(e.code==='Escape'){this.exit(false);return}
   if(e.target.tagName==='SELECT')return;
   if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
     e.preventDefault();this.move(e.code==='ArrowRight'?1:-1);
   }else if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){
     e.preventDefault();this.exit(true);
   }else if(e.code==='KeyC')this.rotate(1.571);
 }
}
