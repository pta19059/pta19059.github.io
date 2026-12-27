import {clamp,rng} from './model.js';
import {mapLandmarks} from './alpine.js';

export const turnColors=['','#ffda30','#ff9e22','#ff5437'];
const W=200,H=204,base=172,scale=1.04,ink='#061b32';
function path(c,pts,fill,line,width){
 c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}
}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function flag(c,x,y,finish){
 rect(c,x-2,y-17,4,19,ink);rect(c,x-.9,y-16,1.8,16,'#fff');
 rect(c,x-1,y-20,21,15,ink);
 if(finish){
   for(let j=0;j<3;j++)for(let i=0;i<4;i++)if((i+j)%2===0)rect(c,x+1+i*4.25,y-18+j*3.65,4.35,3.8,'#fff');
 }else{
   rect(c,x+1,y-18,17,11,'#4ef1ed');
   path(c,[[x+6,y-16],[x+10,y-12],[x+6,y-9]],null,ink,2.4);
 }
}
// Cache the chart in world coordinates. Hills, forest and the road scroll
// together. Only the player's track, gate, pace notes and car change each frame.
function chart(t){
 const b=document.createElement('canvas'),c=b.getContext('2d');
 const pts=t.path.filter(p=>p.s>=0&&p.s<=t.len);
 const originX=Math.ceil(160-Math.min(...pts.map(p=>p.x)));
 const originZ=Math.ceil(190-pts.at(-1).z);
 const w=originX+Math.ceil(Math.max(...pts.map(p=>p.x)))+160,h=originZ+78;
 b.width=2*w;b.height=2*h;
 c.setTransform(2,0,0,2,originX*2,originZ*2);c.lineJoin=c.lineCap='round';
 const random=rng(t.seed*17+42);
 const left=-originX,top=-originZ;
 rect(c,left,top,w,h,['#224462','#234651','#304a69'][t.i]);
 // Soft contour lines on the higher ground.
 for(let i=0;i<Math.floor(h/31);i++){
   const x=left+random()*w,z=top+random()*h,r=24+random()*48;
   for(let k=1;k<=5;k++){
     c.beginPath();c.ellipse(x,z,r*k*.23,r*k*.16,-.6,0,Math.PI*2);
     c.strokeStyle='#93c5db20';c.lineWidth=.85;c.stroke();
   }
 }
 // The same lake edges used by the road shader.
 if(t.i!==1){
   const side=t.i===0?-1:1,edge=side===1?left+w:left,shore=[];
   for(let row=200-78;row<originZ+202;row+=2){
     const idx=row*6;
     shore.push([t.map[idx]+side*t.map[idx+(side>0?4:5)]/Math.max(.5,t.map[idx+1]),200-row]);
   }
   path(c,[[edge,78],...shore,[edge,top]],'#1679a4','#0d5f86',3.8);
   path(c,shore,null,'#5ac5db',1.45);
   for(let j=0;j<shore.length;j+=5){
     const [x,z]=shore[j],a=x+side*(4+random()*28);
     rect(c,a,z,side*(3+random()*13),1,'#91eaff65');
     rect(c,a+side*2,z+2,side*3,.7,'#93f1ff57');
   }
 }
 for(let x=Math.ceil(left/40)*40;x<left+w;x+=40)rect(c,x,top,.65,h,'#addeff22');
 for(let z=40;z>top;z-=40)rect(c,left,z,w,.65,'#addeff22');
 for(let s=-22;s<t.len+72;s+=7){
   for(let side of [-1,1]){
     const p=t.at(s),lake=t.i!==1&&(side<0?p.lakeL:p.lakeR)<60;
     const limit=lake?(side<0?p.lakeL:p.lakeR):102;
     for(let i=0;i<4;i++){
       const off=12+random()*73;
       if(off>limit-4)continue;
       const {x,z}=t.at(s+random()*7,off*side),size=3.1+random()*2;
       if(t.i===2&&off>25&&i%2){
         path(c,[[x-7,z+5],[x,z-6],[x+7,z+5]],'#476481');
         path(c,[[x-3,z-1],[x,z-6],[x+3,z-1],[x,z-2]],'#96bbd5');
       }else{
         const col=t.i===1?(i%2?'#30776a':'#236654'):(i%2?'#32666a':'#275d62');
         path(c,[[x-size,z+size],[x,z-size*1.35],[x+size,z+size]],col,'#16394b',1);
         path(c,[[x-2,z],[x,z-size*1.35],[x+1,z-2]],'#7cb7ba');
       }
     }
   }
 }
 const {towers,lifts,bridges,beacons,docks}=mapLandmarks;
 for(const d of towers[t.i]){
   const p=t.at(d,t.i===2?-15:14.5);
   for(let j=-1;j<2;j++){
     let x=p.x+(j===0?0:8),z=p.z+j*8;
     rect(c,x-4,z-3,9,8,ink);rect(c,x-3,z-2,7,5,'#da825d');rect(c,x-3,z-2,7,2,'#fbebd9');
   }
 }
 if(!t.i){
   for(const d of docks){
     const p=t.at(d,-7.2);rect(c,p.x-11,p.z-1.6,12,3.2,'#bb9b78');
   }
   for(const d of beacons){
     const p=t.at(d,-18.31);
     rect(c,p.x-3,p.z-4,6,9,'white');rect(c,p.x-3,p.z,6,2,'#fd6341');
     rect(c,p.x-4,p.z-6,8,3,'#ffb83b');
   }
 }
 for(const d of lifts[t.i]){
   const p=t.at(d);
   c.save();c.translate(p.x,p.z);c.rotate(p.hd-.239);
   rect(c,-50,-.7,100,1.4,'#a9d6ec85');
   for(const x of [-27,27]){
     rect(c,x-4,-2,8,6,ink);rect(c,x-3,-1,6,4,'#a9c8ea');
   }c.restore();
 }
 for(const d of bridges[t.i]){
   const p=t.at(d);c.save();c.translate(p.x,p.z);c.rotate(p.hd);
   rect(c,-16,-4,32,8,'#7f98ae');rect(c,-16,-2,32,4,'#526e88');c.restore();
 }
 // Keep the ribbon legible at phone size, even over ice and village roofs.
 const road=pts.map(p=>[p.x,p.z]);
 path(c,road,null,'#0c243cbf',18);path(c,road,null,ink,15);
 path(c,road,null,'#e1f4ff',11.5);path(c,road,null,'#779fbd',6.9);
 for(let d=0;d<t.len;d+=8){
   let a=t.at(d),e=t.at(d+3);path(c,[[a.x,a.z],[e.x,e.z]],null,'#ffffffcd',1.3);
 }
 return {image:b,originX,originZ};
}
export function mapView(t,q){
 const center=t.at(q.s),here=t.at(q.s,q.offset),ahead=t.at(Math.min(t.len,q.s+104));
 // Keep the car near the lower third while making room for the next bends.
 const x=center.x+clamp((ahead.x-center.x)*.46,-30,30),z=center.z;
 const gate=Math.min(3,q.checkpoint+1),target=t.len*gate/3;
 return {x,z,gate,target,carX:100+(here.x-x)*scale,carY:139+(here.z-z)*scale,heading:center.hd+q.yaw};
}
export class Navigator{
 constructor(el){
   this.el=el;this.c=el.getContext('2d');el.width=W*2;el.height=H*2;
 }
 draw(t,q,trails){
   const c=this.c;
   if(t!==this.t){this.t=t;this.cache=chart(t);this.lastLabel=''}
   const {image,originX,originZ}=this.cache;
   const {x,z,gate,target,carX,carY,heading}=mapView(t,q);
   c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round';
   c.save();c.beginPath();c.rect(0,0,W,base);c.clip();
   c.drawImage(image,2*(x+originX-W/2/scale),2*(z+originZ-139/scale),2*W/scale,2*base/scale,0,0,W,base);
   const screen=p=>[100+(p.x-x)*scale,139+(p.z-z)*scale];
   const trail=[];
   for(let s=Math.max(0,q.s-57);s<q.s;s+=1)trail.push(screen(t.at(s,trails?.[Math.floor(s*4)]||0)));
   trail.push([carX,carY]);
   path(c,trail,null,ink,6.6);path(c,trail,null,'#ffc822',3.8);
   const [gx,gy]=screen(t.at(target));
   for(const bend of t.cues){
     const mid=(bend.s+bend.end)*.5;
     if(mid<q.s+6||mid>q.s+220||mid>t.len-9)continue;
     // Place the signs on the outside of each actual bend.
     const side=bend.side,p=t.at(mid,-side*21);
     const [ax,ay]=screen(p);
     if(ay<3||ay>base-8||Math.hypot(ax-carX,ay-carY)<24||Math.hypot(ax-gx-8,ay-gy+10)<21)continue;
     const color=turnColors[bend.risk];
     c.save();c.translate(ax,ay);c.scale(side,1);
     c.beginPath();c.moveTo(0,-12);c.lineTo(12,0);c.lineTo(0,12);c.lineTo(-12,0);c.closePath();
     c.strokeStyle=ink;c.lineWidth=3.6;c.stroke();c.fillStyle=color;c.fill();
     path(c,[[-2,-5],[3,0],[-2,5]],null,ink,3.9);
     c.restore();
   }
   if(gy<base+15&&gy>-4){
     const p=t.at(target);c.save();c.translate(gx,gy);c.rotate(p.hd);
     rect(c,-7,-2,14,4,ink);rect(c,-7,-1,14,2,gate===3?'white':'#38ffec');c.restore();
     flag(c,gx+5,gy,gate===3);
   }
   c.save();c.translate(carX,carY);c.rotate(heading);
   path(c,[[0,-15],[10.5,10],[0,6],[-10.5,10],[0,-15]],'#ffd719',ink,4.5);
   path(c,[[0,-9],[0,3],[-6,5]],'#fff58d');
   c.restore();c.restore();
   rect(c,0,base,W,H-base,'#0c213b');rect(c,0,base,W,1.4,'#547799');
   flag(c,10,base+26,gate===3);
   c.font='800 16px Barlow, sans-serif';c.textAlign='left';c.fillStyle='#beebff';
   c.fillText(gate===3?'FINISH':'GATE '+gate,37,base+22);
   const meters=Math.max(0,Math.ceil(target-q.s));
   c.font='italic 900 22px Race, sans-serif';c.textAlign='right';c.fillStyle='#fff';
   c.fillText(meters+' m',W-10,base+23);
   const label='Stage map. '+meters+' m to '+(gate===3?'finish':'gate '+gate);
   if(label!==this.lastLabel){this.el.setAttribute('aria-label',label);this.lastLabel=label}
 }
}
