import {Parts,PI,sin,cos,min,max,clamp,Vector3,PerspectiveCamera} from './model.js';
import {vehicle} from './coachwork.js';
import {liftsInView,startLights} from './alpine.js';
import {panorama,displayScene} from './track.js';
export class Renderer{
 constructor(wasm){
  this.api=wasm;const memory=wasm.memory.buffer;
  this.p=new Float32Array(memory,wasm.params(),128);this.world=new Float32Array(memory,wasm.instances(),46000*16);
  this.route=new Float32Array(memory,wasm.course(),4000*6);this.trails=new Float32Array(memory,wasm.tracks(),12000);
  this.camera=new PerspectiveCamera(55,1,.08,300);this.dynamic=new Parts(360);this.vehicle=new Parts(2000);
  this.cached=-1;this.flags=4095;wasm.init();wasm.geometry();
 }
 use(t){
  this.track=t;this.route.set(t.map);this.horizon=panorama(t.i);this.menuWorld=displayScene(t.i,this.horizon);this.cached=-1;this.trails.fill(0);
 }
 size(w,h){w=w|0;h=h|0;
   if(w===this.w&&h===this.h)return;
   this.w=w;this.h=h;
   if(w*h>3750000)throw Error('Oversized image');
   this.view=new Uint8ClampedArray(this.api.memory.buffer,this.api.imageData(),w*h*4);
   this.camera.aspect=w/h;
 }
 add(data){
  if(this.cursor+data.length>this.world.length)throw Error('Scene budget exceeded');
  this.world.set(data,this.cursor);this.cursor+=data.length;
 }
 look(x,y,z,ax,ay,az,f){
   let p=this.p,c=this.camera;c.position.set(x,y,z);c.lookAt(ax,ay,az);
   c.fov=Math.atan(this.h/(2*f))*360/PI;
   c.updateProjectionMatrix();c.updateMatrixWorld();
   let a=c.matrixWorld.elements;
   p.set([this.w,this.h,f,x,y,z,a[0],a[1],a[2],a[4],a[5],a[6],-a[8],-a[9],-a[10]]);
 }
 project(side){let p=this.p;let v=new Vector3(p[20]+side*.99*p[22]+1.68*p[23],.22,p[21]-side*.99*p[23]+1.68*p[22]).project(this.camera);return {x:.5+v.x*.5,y:.5-v.y*.5}}
 thumbnail(c){
   this.size(310,166);this.cached=-1;
   this.look(0,2.77,9.42,0,.962,0,486);
   this.cursor=0;this.vehicle.n=0;
   vehicle(this.vehicle,0,0,0,2.22,{car:c,paint:-1},true);
   this.add(this.vehicle.dataView());
   this.p.set([this.cursor/16,0,4095,1,0,0,0,cos(2.22),sin(2.22),5,0,0,0,1],15);
   this.api.frame();return this.view;
 }
 render(state,menu=false,reduce=false,garage=false){
  const {w,h,p,track:t,dynamic:b,vehicle:v}=this;
  const {s,speed,offset,yaw,steer,paint,spin,brake,bank,shock,shake,time}=state;
  let aspect=w/h;this.cursor=0;p[28]=0;
  let angle,x=0,z=0;
  if(menu){
   let portrait=aspect<1.035;
   let f=portrait?min(w*1.43,h*1.10):min(w*.97,h*1.495);
   let X=portrait?-.12:-1.821*w/f;
   let cy=portrait?.687-.38*f/h:.39;
   let elev=portrait?2.638:2.39;
   this.look(X,elev,8.86,X,elev+(cy-.5)*8.86*h/f,0,f);
   angle=2.245;
   if(garage){
     const phone=aspect<1.035;
     const square=aspect<1.375;
     let dist=9.76,wide=phone?min(w*1.516,h*.80):min(w*(square?.975:1.105),h*1.715);
     let xx=phone?-.073:-(square?.193:.161)*w*dist/wide;
     const center=phone?(h<693?.238:.256):.431;
     this.look(xx,2.925,dist,xx,1.052+(center-.5)*dist*h/wide,0,wide);
     angle=state.rotation??2.245;
   }
   this.add(this.menuWorld);
   this.cached=-1;
  }else{
   let pos=t.at(s,offset);x=pos.x;z=pos.z;angle=-pos.hd-yaw;
   let ratio=min(1,aspect/.99),f=min(h*(reduce?.875:.90-speed*.00155),w*1.18);
   let height=3.345+speed*.006+(1-ratio)*.21;
   let zoom=state.cam?1.32:1;
   // Follow the driver's bearing. Shorten lateral camera travel at the
   // shoulder to keep the view out of the roadside trees and barriers.
   const bearing=-angle-(state.slipYaw||0)*.84;
   const boom=7.7*zoom,dx=sin(bearing),dz=-cos(bearing);
   let xx=x-dx*boom,zz=z-dz*boom;
   const back=t.at(s-boom),limit=t.road-.80;
   const side=(xx-back.x)*back.co+(zz-back.z)*back.si;
   const correction=clamp(side,-limit,limit)-side;
   xx+=correction*back.co;zz+=correction*back.si;
   const lookAhead=clamp(7.5-Math.abs(correction)*1.8,1,7.5);
   const ax=x+dx*lookAhead,az=z+dz*lookAhead;
   let dist=Math.hypot(ax-xx,az-zz);
   let pitch=(.143-Math.max(0,.84-aspect)*.21)*h/f;
   this.look(xx,height*zoom+(reduce?0:shake),zz,ax,height*zoom-dist*pitch,az,f);
   // The road mesh is static between 20 m markers. Only the changing tail
   // of the instance buffer (car, lamps and moving lift cabins) needs rewriting.
   const k=Math.floor(s/20);
   if(this.cached!==k){
     for(let j=k-1;j<=k+6;j++)this.add(t.chunk(j));
     this.add(this.horizon);
     this.cacheSize=this.cursor;this.cached=k;
   }else this.cursor=this.cacheSize;
   b.n=0;
   liftsInView(b,t,state,reduce);
   if(s<28)startLights(b,t.road,state.lights??0);
   this.add(b.dataView());
  }
  v.n=0;vehicle(v,x,menu||reduce?0:shock,z,angle,state,menu);this.add(v.dataView());
  p.set([this.cursor/16,t.i,this.flags,menu?1:0,speed,x,z,cos(angle),sin(angle),t.road,s],15);
  this.api.frame();return this.view;
 }
}
