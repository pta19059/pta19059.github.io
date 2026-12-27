import {landmarks,clearView,snowPal,lamp,clockTower,lighthouse,aerial} from './alpine.js';
import {PI, sin,cos,min,max,mix,clamp,rng,Parts} from './model.js';
export const stages=[
 {name:'White Lake',len:1200,Gold:36,road:4.7,amp:.70,base:78,grip:1,seed:987,i:0,tag:'Easy'},
 {name:'Red Forest',len:1650,Gold:57,road:4.38,amp:.933,base:68,grip:.95,seed:684,i:1,tag:'Medium'},
 {name:'Frost Pass',len:2100,Gold:82,road:4.02,amp:1.04,base:62,grip:.87,seed:890,i:2,tag:'Hard'}
];
export class Track{
 constructor(stage){
   Object.assign(this,stages[stage]);
   const random=rng(this.seed);
   let X=0,Z=0,s=0,turn=0;
   this.path=[];this.cues=[];this.keys=[[0,0],[24,0]];
   for(let p=24,i=0;p<this.len-35;i++){
    let span=Math.round(this.base*(.86+.44*random()));
    let dir=i%2?-1:1;
    let a=this.amp*(.48+.52*random())*dir;
    if(i===0)a=.51;
    if(i%6===5)a*=.22;
    let change=a-this.keys.at(-1)[1];
    this.cues.push({s:p,end:p+span,side:Math.sign(change),risk:clamp(Math.round(Math.abs(change)*105/span),1,3)});
    this.keys.push([p+=span,a]);
   }
   this.keys.push([this.keys.at(-1)[0]+80,0]);
   this.map=new Float32Array(4000*6);
   let row=0;
   for(let s=-220,k=0;s<this.len+450;s++){
    while(k<this.keys.length-2&&s>this.keys[k+1][0])k++;
    let a=this.keys[k],b=this.keys[k+1],u=clamp((s-a[0])/(b[0]-a[0]),0,1);
    let hd=mix(a[1],b[1],u*u*(3-2*u)),co=cos(hd),si=sin(hd);
    if(s===-220)Z=220;
    const prev=this.path.at(-1);
    let lakeL=this.i===0?8.6+max(0,sin(s*.016-1.6))*60:65;
    let lakeR=this.i===2?10+max(0,sin(s*.018))*72:65;
    let point={x:X,z:Z,hd,co,si,s,lakeL,lakeR};
    this.path.push(point);
    if(prev)while(row<4000&&row<=200-Z){
      let t=(row-200+prev.z)/(prev.z-Z);
      this.map.set([mix(prev.x,X,t),co,si,s-1+t,lakeR,lakeL],row*6);row++;
    }
    X+=si;Z-=co;
   }
   this.chunks=new Map();
 }
 at(s,off=0){
  let x=clamp(220+s,0,this.path.length-1.01),k=Math.floor(x),u=x-k,a=this.path[k],b=this.path[k+1],hd=mix(a.hd,b.hd,u);
  return {x:mix(a.x,b.x,u)+off*cos(hd),z:mix(a.z,b.z,u)+off*sin(hd),hd,co:cos(hd),si:sin(hd),lakeL:a.lakeL,lakeR:a.lakeR};
 }
 chunk(k){
  if(this.chunks.has(k))return this.chunks.get(k);
  let b=new Parts(2400),r=rng(this.seed+1754+k*9173),s=k*20;
  const place=(d,l,cb)=>{let p=this.at(d,l);b.group(p.x,0,p.z,-p.hd);cb(p);b.end()};
  for(let side of [-1,1]){
    let half=this.road;
    for(let i=0;i<10;i++){
     let d=s+i*2;
     place(d,side*(half+.76+r()*.24),()=>{
      b.box(snow,0,.068+r()*.07,0,1.52,.245,2.29,1,1);
      if(i%2===0)b.brick(snow,r()*.34,.238,0,1.22,.224,1.88,2,3,1);
      if(r()<.4)b.stud(snow,-side*.82,.095,.35,.17,.13,1);
     });
    }
    place(s+7,(half+.42)*side,()=>pole(b,1));
    if(k%2===0)place(s+17,(half+.47)*side,()=>pole(b,1.27));
    let a=this.at(s),da=this.at(s+18).hd-a.hd;
    if(da*side<-.086){
     for(let i=0;i<4;i++)place(s+i*4.8,side*(half+.55),()=>{
      b.box(i%2?red:snow,0,.42,0,.57,.768,4.87,0);
      b.box(i%2?red:snow,-side*.087,.806,0,.563,.085,4.78,0);
     });
     place(s+3,side*(half+.79),()=>chevron(b,-side));
    }
    if(k%6===0&&k>0&&s<this.len-10)place(s,side*(half+.92),()=>flag(b,side,1));
    if(k%4===0&&s>0&&!clearView(this,s+9,7,side))place(s+9,side*(half+2.7),()=>rock(b,r,1+r()*1.5));
    for(let i=0;i<6;i++){
      let d=s+(i+r())*3.35,dist=half+(i%2?2+r()*4:7+r()*12);
      let p=this.at(d);let shore=side<0?p.lakeL:p.lakeR;
      if(dist>shore-.9||(shore<15&&i>0))continue;
      if(k%5===1&&side===1&&i<4||clearView(this,d,dist,side))continue;
      place(d,side*dist,()=>fir(b,0,0,3+r()*5,r(),dist<12&&i%3===0));
    }
    if(k%5===1&&side===1&&a.lakeR>19&&!clearView(this,s+6,15,side))place(s+6,side*15,()=>house(b,0,0,-.7,1,(k+this.i)%4));
    for(let i=0;i<5;i++){
     let dst=24+r()*19;
     if(a.lakeL<25&&side<0||a.lakeR<25&&side>0)dst=37+r()*13;
     place(s+r()*20,side*dst,()=>{
       if((side<0?a.lakeL:a.lakeR)<54){
        b.box(ice,0,.045,0,6.03,.426,6.3,1,0);
        b.box(snow,0,.266,0,5.83,.34,6.12,1,0);
       }
       fir(b,0,0,3.8+r()*7,r(),false,true);
     });
    }
  }
  if(k===0||k*20<=this.len&&k*20>this.len-20){
    let finish=k!==0;
    place(finish?this.len:12,0,()=>arch(b,this.road,finish));
  }
  for(let n=1;n<3;n++){
    const split=this.len*n/3;
    if(split>=s&&split<s+20)place(split,0,()=>timingGate(b,this.road,n));
  }
  landmarks(b,this,s,place);
  let arr=b.dataView().slice();
  this.chunks.set(k,arr);
  for(let id of this.chunks.keys())if(Math.abs(id-k)>14)this.chunks.delete(id);
  return arr;
 }
}
const snow=0xf5fbff,ice=0xc6deec,red=0xf42b21,jet=0x172b44,pine=0x065848;
export function pole(b,h){
 b.box(jet,0,h*.5,0,.131,h,.132,3);
 b.box(red,0,h*.78,0,.174,h*.55,.17);
 b.box(snow,0,h*.75,0,.181,h*.16,.18);
 b.stud(0xffb60a,0,h*1.04,0,.087,.078);
}
function chevron(b,dir){
 b.box(jet,0,1.47,0,.1,2.85,.114);
 b.box(jet,0,2.21,0,1.55,1.48,.144);
 b.box(0xffcc00,0,2.21,.087,1.424,1.365,.044);
 for(let i of [-1,1])b.box(0x1c2837,0,2.21+i*.238,.128,.34,.933,.05,3,1,0,0,i*dir*.877);
}
function flag(b,side,scale=1){
 b.group(0,0,0,0,0,0,scale);
 b.box(jet,0,2.595,0,.089,5.19,.089);
 b.box(red,.457*side,3.432,0,.924,3.309,.077);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)b.box((i+j)%2?snow:jet,(i+.5)*side*.307,4.925-j*.301,.048,.311,.304,.036,0,0);
 for(let i=0;i<3;i++)b.box(snow,.463*side,3.433-i*.315,.053,.541,.134,.04,0,0,0,0,.373*side);
 b.end();
}
// Numbered timing gates mark the same sector lines as the navigation flags.
function timingGate(b,half,sector){
 const gold=0xffc401,blue=0x143457;
 const number=sector===1?['010','110','010','010','111']:['111','001','111','100','111'];
 for(let side of [-1,1]){
   const x=(half+.14)*side;
   b.box(jet,x,.495,0,.92,1.08,.91);
   b.box(blue,x,2.77,0,.54,4.2,.55);
   for(let j=0;j<3;j++)b.box(gold,x,1.24+j*.72,0,.568,.418,.568);
   b.box(gold,x,4.85,0,1.03,1.1,.864);
   b.stud(gold,x,5.4,0,.242,.15);
   for(let j=0;j<3;j++)b.box(blue,x+.27*(j-1),4.86,.441,.16,.73,.021,5,0,0,0,-.335);
 }
 b.box(blue,0,4.92,0,2*half-.42,.49,.348);
 b.box(gold,0,4.63,0,2*half-.42,.12,.362);
 b.box(jet,0,4.98,0,1.58,1.66,.47);
 b.box(gold,0,4.98,.24,1.44,1.56,.055);
 for(let row=0;row<5;row++)for(let col=0;col<3;col++)if(number[row][col]==='1')b.box(jet,(col-1)*.243,4.98+(2-row)*.247,.28,.249,.252,.035,5,0);
 for(let j=-1;j<=1;j++)b.stud(jet,j*.49,5.81,0,.15,.11);
}
function arch(b,half,finish){
 let width=half*2+1.6;
 for(let side of [-1,1]){
  let xx=(half+.31)*side;
  for(let j=0;j<7;j++){
   b.box(j%2?(finish?jet:red):snow,xx,.412+j*.813,0,.762,.804,.891);
  }
  b.box(jet,xx,.481,0,1.048,.932,1.247);
  b.box(red,xx,5.482,0,1.192,1.209,1.256);
  for(let i=0;i<2;i++)b.stud(red,xx+i*.532-.266,6.077,0,.174,.198);
 }
 b.box(jet,0,5.43,0,width-1.582,1.248,.787);
 for(let i=0;i<22;i++)for(let j=0;j<3;j++)
  b.box((i+j)%2?snow:jet,(i-10.5)*(width-1.582)/22,5.784-.351*j,.401,(width-1.582)/22+.004,.36,.088,0,0);
 b.box(finish?0x00c993:red,0,4.737,0,width-1.44,.165,.898);
 for(let i=0;i<7;i++)b.stud(jet,(i-3)*1.107,6.039,0,.207,.192);
}
function fir(b,x,z,h,v=.5,detail=false,simple=false){
 const green=[0x025446,0x016654,0x064c47,0x036052,0x034239][Math.floor(v*4.999)];
 b.group(x,0,z,v*.59,0,0,h/6);
 b.box(0x553735,0,.816,0,.491,1.632,.491,3,0);
 let count=simple?3:4;
 for(let j=0;j<count;j++){
  let r=(3.145-.682*j)*(simple?.9:1),y=1.147+j*(simple?1.744:1.26),a=.677*r;
  b.box(green,0,y+.34,0,r,.76,a,8,0);
  if(!simple)b.box(green,0,y+.34,0,a,.745,r,8,0);
  b.box(snow,0,y+.82,0,r+.069,.26,a+.051,1,0);
  if(!simple)b.box(snow,0,y+.83,0,a+.049,.24,r+.064,1,0);
  b.box(green,0,y+1.12,0,a,.391,a,8,0);
  if(detail){
    for(let side of [-1,1]){
     for(let i=-1;i<2;i++)b.stud(snow,side*r*.442,y+.946,i*r*.19,.114,.118,1,7);
     b.stud(snow,0,y+.95,side*r*.434,.123,.119,1,7);
     b.box(snow,side*r*.421,y+.969,-r*.22,r*.128,.198,r*.197,1,0);
    }
  }
 }
 b.box(snow,0,5.927,0,.68,.641,.675,1,1);if(!simple)b.stud(snow,0,6.244,0,.191,.157,1);
 b.end();
}
function rock(b,r,k){
 for(let j=0;j<3;j++){
   let x=(r()-.5)*k,z=(r()-.5)*k,h=k*(r()*.6+.22),w=k*(.43+.58*r());
   b.box(0x6d8294,x,h*.5,z,w,h,w*.742,1);
   b.box(snow,x,h,z,w+.106,.29,w*.77,1);
 }
}
function house(b,x,z,ry,f,c=0){
 b.group(x,0,z,ry,0,0,f);
 let wood=[0xb74123,0xba3d20,0x356982,0xd97516][c];
 b.box(wood,0,1.7,0,6.194,3.407,4.593);
 for(let k=0;k<8;k++)b.box(k%2?wood-0x10100c:wood,0,.22+.427*k,0,6.285,.42,4.655);
 for(let k=0;k<6;k++)b.box(wood,0,3.563+.415*k,0,5.77-.919*k,.427,4.633);
 for(let side of [-1,1]){
  b.box(0x452a29,side*1.707,4.405,0,4.674,.431,5.559,0,1,0,0,-side*.672);
  b.box(snow,side*1.65,4.706,0,4.875,.344,5.636,1,1,0,0,-side*.672);
  b.box(0x682f27,side*2.99,1.761,2.325,.246,3.495,.214);
  for(let a=0;a<2;a++){
   b.group(a?side*3.157:side*1.814,1.715,a?.447:2.334,a?side*PI/2:0);
   b.box(0x64342e,0,0,0,1.45,1.58,.214);
   b.box(0xffb21c,0,0,.108,1.127,1.249,.134,4);
   b.box(white,0,0,.191,.087,1.252,.049);b.box(white,0,0,.191,1.127,.084,.047);
   b.box(snow,0,-.819,.102,1.55,.18,.51,1);b.end();
  }
 }
 b.box(0x573433,0,1.136,2.372,1.425,2.263,.188);
 b.box(0xffca53,0,4.101,2.357,.98,1.023,.099,4);
 b.box(0x6a2c25,0,4.091,2.42,.09,1.022,.094);
 b.box(0x6a2c25,0,4.091,2.42,1.084,.093,.092);
 b.box(0x85352a,1.746,5.697,-.91,.73,2.439,.771);
 b.brick(snow,1.746,6.877,-.91,.977,.194,1.011,2,2,1);
 b.end();
}
const white=0xffffff;
// Fixed compass bearings make the horizon move only when the camera actually turns.
// The geometry is built once. The renderer translates it relative to the car.
export function panorama(index){
 const b=new Parts(2300),r=rng(613999+index*4927);
 b.extra=2;
 // Build a broad silhouette first, with snowfields broken by darker vertical ribs.
 for(let layer=0;layer<2;layer++){
   const radius=layer?103:147,step=layer?.054:.029,half=Math.ceil(2.46/step);
   for(let j=-half;j<=half;j++){
     let a=j*step,theta=a+index*.417,sz=step*radius,dist=radius+r()*5;
     let peak=0;
     for(let i=-6;i<=6;i++){
       let u=theta-.362*i-.074*sin(i*25)-.276;
       let h=(i%2===0?37:30)+8.92*cos(i*33.64)+5.252*sin(4*i);
       peak=max(peak,h-Math.abs(u)*156);
     }
     let height=layer?9+5.23*cos(theta*12.566)+4.522*cos(a*6.86)+5.2*r()
                      :peak*(index===2?1.18:.934)+9+3.546*r();
     height=Math.round(height/1.524)*1.524;
     let foot=height*(layer?.765:.53+.28*r());
     b.group(sin(a)*dist,0,-cos(a)*dist,-a);
     let rock=layer?(j%3===0?0x305972:0x41627c):(j%2?0x5c7897:0x3e608b);
     b.box(rock,0,foot*.5-1.6,0,sz*1.25,foot+3.22,10.12,10,0);
     b.box(layer?0xa4cfea:snow,0,.5*(height+foot),-.136,sz*1.21,.061+height-foot,10.27,10,0);
     if(!layer){
      let z=5.694+r()*2,top=foot*(.72+.569*r());
      b.box(rock,0,top*.5,z,sz*.698,top,3.737,10,0);
      b.box(ice,0,top+.386,z,sz*.717,1.116,3.894,10,0);
      b.box(snow,0,height,0,sz*1.216,1.276,10.48,10,0);
     }else{
      let h=2+5.222*r();
      b.box(0x285365,0,h*.5,12,sz*1.156,h,6.239,8,0);
     }
     b.end();
   }
 }
 // Thin, stepped banks of cloud between the peaks.
 for(let j=-6;j<=6;j++){
   let a=j*.389+.082;
   b.group(sin(a)*172,43+14*r(),-cos(a)*172,-a);
   for(let i=-3;i<=3;i++){
     let v=1.27+4*r()+3*(3-Math.abs(i));
     b.box(index===1?0xffdfd1:0xe9f9ff,i*5.673,v*.5,0,5.977,v,7,5,0);
   }
   b.end();
 }
 return b.dataView().slice();
}
export function displayScene(index,horizon=panorama(index)){
 let b=new Parts(),r=rng(33154);
 b.data.set(horizon);b.n=horizon.length/16;
 for(let k=-16;k<26;k++){
   let x=k*1.77,z=-38+3*cos(k*.249)+3*r();
   b.box(ice,x,.14,z,2.18,.571,4.33,1,0);
   b.box(snow,x,.49,z+.24,2.052,.423,4.389,1,0);
   fir(b,x,z,2+r()*4.1,r(),false,true);
   if(k%3===2)fir(b,x+.6,z-3,5+r()*3,r());
 }
 // A matching landmark in the paddock makes the selected special stage recognisable.
 b.group(-1.88,0,-26.189,.16,0,0,index===1?.49:.525);
 if(index===0)lighthouse(b);
 else if(index===1)clockTower(b);
 else aerial(b);
 b.end();
 b.group(-3.59,.43,-3.563,.235,0,0,.689);snowPal(b);b.end();
 b.group(1.776,0,-6.023,-.219,0,0,1.093);lamp(b);b.end();
 house(b,3.98,-21.4,-.38,.798);
 house(b,-5.88,-22.67,.31,.697);
 for(let i=-10;i<16;i++){
   let x=i*1.707,z=-18.7+cos(i*.49)*1.484+r();
   b.box(ice,x,.001,z,2,.61,6.6,1,0);
   b.box(snow,x,.317,z+.29,2.12,.493,6.59,1,0);
   b.stud(snow,x,.566,z+3.183,.296,.206,1,7);
   if(i< -4||i>4||i===-1)fir(b,x,z-.56,(i===-1?.37:1)*(2+r()*3.65),r());
 }
 for(let i=0;i<9;i++){
   let x=5+r()*9,z=-8-i*1.29;
   b.box(snow,x,.135,z,3,.405,3.2,1,0);
   fir(b,x,z,r()*4+4.41,r(),i<5);
 }
 fir(b,7.66,-4.62,6.82,.35,true);
 fir(b,5.947,-4.06,5.458,.64,true);
 fir(b,5.5,-7.728,7.32,.23,true);
 fir(b,.122,-12.678,4.19,.12,true);
 for(let i=0;i<15;i++){
   let x=-6.93-r()*8.633,z=-1.482-i*.872;
   b.box(snow,x,.21,z,3.667,.54,3.622,1);
   fir(b,x,z,r()*3.23+2.7,r(),i<4);
 }
 fir(b,-7.514,-1.337,6.021,.17,true);
 fir(b,-6.216,-4.554,5.44,.85,true);
 for(let side of [-1,1]){
  for(let i=-10;i<14;i++){
   let k=i*1.318,l=side*(4.67+r()*.44);
   let x=.78*k+.624*l,z=-.624*k+.78*l;
   if(z<-8&&side===-1)continue;
   b.group(x,0,z,-.883);
   b.box(ice,0,.09,0,2.212,.372,1.401,1);
   b.brick(snow,0,.282,0,2.215,.31,1.335,4,2,1);
   if(i%3===0)b.brick(snow,side*.457,.52,0,1.238,.326,1.294,2,2,1);
   if(i%2===0)b.brick(snow,-side*(1.012+r()*.3),.084,0,.83,.192,.901,2,2,1);
   b.end();
  }
 }
 for(let i=0;i<8;i++){
   let x=-5.665+i*1.096;
   b.group(x,0,-2.548-(x+2.881)*.676,-.59);
   b.brick(i%2?red:snow,0,.495,0,1.295,.695,.572,2,1);
   b.end();
 }
 b.group(2.741,0,-1.67,-.26);flag(b,1,.997);b.end();
 b.group(-2.51,0,-4.52,-.12);flag(b,-1,.727);b.end();
 b.group(-1.446,0,-5.211,-.109,0,0,.751);chevron(b,-1);b.end();
 for(let i=0;i<46;i++){
   let x=r()*12-6,z=r()*5-1;
   if(Math.abs(x*.624+z*.78)<2.57)continue;
   b.box(i%3?snow:ice,x,r()*.039,z,.052+r()*.14,.06+r()*.08,.061+r()*.12,1,0,r()*.44,r());
 }
 return b.dataView().slice();
}
