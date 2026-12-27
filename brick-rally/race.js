import {clamp,mix} from './model.js';
import {base} from './fleet.js';
const ratios=[0,.29,.49,.665,.805,.92,1];
export const gearOf=(v,car=base)=>{
 let g=1;
 while(g<6&&v>=car.cap*ratios[g])g++;
 return g;
};
export const revs=(v,g,car=base)=>{
 const limits=ratios;
 return clamp((v/car.cap-limits[g-1])/(limits[g]-limits[g-1]),0,1);
};
// Normalize the floating point residue from the 120 Hz clock before rounding.
export const hundredths=t=>Math.round(t*100+1e-7);
export const clock=t=>{
 let ticks=hundredths(t),p=n=>String(n).padStart(2,'0');
 return p(Math.floor(ticks/6000))+':'+p(Math.floor(ticks/100)%60)+'.'+p(ticks%100);
};
export const initial=(pi=0,cam=0,car=base)=>({car,s:0,offset:0,heading:null,yaw:0,slipYaw:0,stuck:0,lastDir:0,steer:0,paint:pi,spin:0,brake:false,bank:0,pitch:0,shock:0,shake:0,time:0,speed:0,lat:0,skid:0,impact:0,flash:0,cam,drift:false,collision:0,checkpoint:0,splits:[],gas:false,edge:false,slide:0,driftM:0,longest:0,hits:0,lock:0,hitSide:0,peak:0});
export const DT=1/120;
// The same tick drives motion and sector scoring independent of screen refresh rate.
export class FixedDrive{
 constructor(){this.left=0;this.old={};this.view={}}
 advance(dt,q,track,control,trails){
   this.left+=Math.min(1,Math.max(0,dt));
   while(this.left>=DT-1e-10){
     this.left-=DT;
     Object.assign(this.old,q);
     let end=step(q,track,control,DT,trails);
     if(end)return true;
   }
   return false;
 }
 visual(q){
   if(this.old.s===undefined)return q;
   let a=clamp(this.left/DT,0,1),v=Object.assign(this.view,q);
   for(const k of ['s','offset','yaw','slipYaw','steer','pitch','bank','shake','shock','time'])v[k]=mix(this.old[k],q[k],a);
   return v;
 }
}
// The driver sets heading in world space. Only after advancing do we project
// the new position onto the route for contact, split timing and rendering.
function locate(t,x,z,s){
 let point=t.at(s),dx=x-point.x,dz=z-point.z;
 for(let i=0;i<6;i++){
   const along=dx*point.si-dz*point.co;
   if(Math.abs(along)<1e-8)break;
   s+=along;
   point=t.at(s);dx=x-point.x;dz=z-point.z;
 }
 return {s,offset:dx*point.co+dz*point.si,hd:point.hd};
}
export function step(q,t,keys,dt,tracks){
 const dir=Number(!!keys.right)-Number(!!keys.left),v=q.speed;
 const brake=!!keys.brake,gas=!!keys.gas&&!brake,hand=!!keys.hand&&v>6;
 if(!gas&&q.time===0&&v===0&&q.s===0)return false;
 const k=q.car||base,stock=k===base;
 const rear=k.drive==='RWD',front=k.drive==='FWD';
 const response=stock?1:k.agility/88, traction=stock?1:k.grip/88;
 const start=q.s,pos=t.at(start,q.offset);
 if(q.heading===null)q.heading=pos.hd+q.yaw;
 const bound=t.road-1.10*k.w;
 const edgeLoad=clamp((Math.abs(q.offset)-bound+.66)/.57,0,1);
 const steer=mix(q.steer,dir,1-Math.exp(-dt*(dir?12:16)*response));
 const counter=dir*q.slipYaw<-.07;
 const driftTarget=hand?Math.abs(steer)*(front?.76:rear?1.14:1):0;
 q.slide=mix(q.slide,driftTarget,1-Math.exp(-dt*(counter?12:hand?9:6)));
 q.time+=dt;
 q.impact=Math.max(0,q.impact-dt*3.6);q.collision=Math.max(0,q.collision-dt);q.flash=Math.max(0,q.flash-dt);
 q.steer=steer;q.gas=gas;q.brake=brake||hand;
 // A bank arrests motion, including the component along the edge. Only an
 // explicit turn away from that edge can point the car back into the stage.
 if(q.stuck){
   if(dir===-q.stuck){
     q.heading+=dir*dt*1.95;
     if((q.heading-pos.hd)*q.stuck<-.095)q.stuck=0;
   }
   q.yaw=q.heading-pos.hd;
   q.lock=0;q.lastDir=0;
 }else{
   const drag=edgeLoad*clamp((v-5)*.8,0,18.5);
   const thrust=stock?13.5*(1-v*v/2070):k.power*(1-(v/k.cap)**2);
   const scrub=Math.abs(steer)*Math.max(0,v-18)*.14;
   const accel=(gas?thrust:-(2.36+v*.046))-(brake?21*k.brake/86:0)-(hand?6.7:0)-drag-scrub;
   q.speed=clamp(v+accel*dt,0,k.cap);
   // A tap gives fine control. Full lock builds with held input and is
   // limited by maximum tire force at high speed. Neutral holds a heading.
   q.lock=dir?(dir===q.lastDir?Math.min(.5,q.lock+dt):dt):0;q.lastDir=dir;
   const lock=.48+.52*clamp((q.lock-.045)/.36,0,1);
   const grip=Math.sqrt(traction)*t.grip;
   const rate=Math.min(q.speed*.092,1.15,35.6*grip/Math.max(1,q.speed));
   const rotation=dir*rate*lock*Math.sqrt(response)*(1+.28*q.slide);
   q.heading+=dt*rotation;
   const oversteer=rear?.08*clamp((q.speed-20)/15,0,1):0;
   const slipTarget=steer*Math.min(1,q.speed/10)*(.054+oversteer+.36*q.slide);
   q.slipYaw=mix(q.slipYaw,slipTarget,1-Math.exp(-dt*(counter?15:10)));
   const travel=dt*q.speed;
   const x=pos.x+Math.sin(q.heading)*travel,z=pos.z-Math.cos(q.heading)*travel;
   const next=locate(t,x,z,start+travel*Math.cos(q.heading-pos.hd));
   q.yaw=q.heading-next.hd+q.slipYaw;
   q.lat=q.speed*Math.sin(q.heading-next.hd);
   // Include the front corner of a car that strikes the bank at an angle.
   const clearance=bound-Math.abs(Math.sin(q.yaw))*.87;
   if(Math.abs(next.offset)>clearance&&Math.sign(next.offset)*q.lat>0){
     const sign=Math.sign(next.offset),hardness=clamp(Math.abs(q.lat)*.042+v*.016,.16,1);
     q.hits++;q.hitSide=q.stuck=sign;
     q.impact=hardness;q.collision=.68;q.flash=.51;
     q.slide=q.slipYaw=q.speed=q.lat=0;q.yaw=q.heading-pos.hd;
     // Keep the last clear position. No bounce, sliding or automatic alignment.
   }else{
     q.s=clamp(next.s,0,t.len);q.offset=next.offset;
     if(q.s!==next.s)q.yaw=q.heading-t.at(q.s).hd+q.slipYaw;
     q.spin=(q.spin+travel/.455)%(2*Math.PI);
     if(tracks)for(let j=Math.floor(start*4);j<=Math.floor(q.s*4)+1;j++)tracks[j]=q.offset;
   }
 }
 q.bank=mix(q.bank,steer*.047*Math.min(1,q.speed/15),1-Math.exp(-dt*6.7));
 q.pitch=mix(q.pitch,clamp((q.speed-v)/dt*.0028,-.055,.035),1-Math.exp(-dt*7));
 q.skid=clamp(Math.abs(steer)*q.speed*.012+Math.abs(q.slipYaw)*.35+q.slide*.71+(brake?.2:0),0,1);
 q.edge=edgeLoad>.26;
 q.drift=q.slide>.29&&Math.abs(q.slipYaw)>.12&&q.speed>9;
 if(q.drift&&!q.edge){q.driftM+=q.s-start;q.longest=Math.max(q.longest,q.driftM)}else q.driftM=0;
 q.peak=Math.max(q.peak,q.speed);
 const trauma=q.impact*q.impact;
 q.shake=(.004*q.speed/36+.091*trauma+(q.edge?.014:0)*Math.min(1,q.speed/4))*Math.sin(q.time*76);
 q.shock=Math.sin(q.s*1.74)*.006+.087*trauma;
 if(q.checkpoint<2&&q.s>=t.len*(q.checkpoint+1)/3){q.splits.push(q.time);q.checkpoint++}
 return q.s>=t.len;
}
