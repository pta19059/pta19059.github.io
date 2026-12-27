// The same brick grid is used for the harbour, the forest village and the high pass.
// Local +Z faces the incoming car. Scenery stays outside the snow banks.
import {PI, sin, cos, rng} from './model.js';
const snow=0xf5fbff, ice=0xb3dcef, ink=0x10243b, steel=0x476480, red=0xf11f18, gold=0xffbd05,
 wood=0x8e4829, bark=0x582e26, pine=0x00614d, teal=0x009b94, ocean=0x0d73cb, blue=0x1848b6, glow=0xffbb39;
const coats=[red,teal,blue,0xfb690c,pine,0xc62062,0x762bcc,gold];
const hats=[gold,red,snow,blue,red,teal,gold,ink];
const stripes=[[pine,snow,red],[blue,gold,blue],[red,snow,red],[blue,snow,red]];
const sides=[-1,1];
const block=(b,c,x,y,z,w,h,d,m=0)=>b.box(c,x,y,z,w,h,d,m,0);
function bar(b,c,x1,y1,x2,y2,z,width,d=width){
 b.box(c,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),width,d,3,0,0,0,Math.atan2(y2-y1,x2-x1));
}
function banner(b,i,x,y,z,sign,scale){
 b.group(x,y,z,0,0,0,scale);
 block(b,steel,0,0,0,.056,1.9,.056);
 for(let j=0;j<3;j++)block(b,stripes[i%4][j],sign*(sign<0?2.5-j:j+.5)*.352,.59-.034*j,0,.359,.652,.063);
 b.end();
}
function fan(b,i){
 const c=coats[i%8],hat=hats[i%8],skin=[0xffbd7b,0xf4a267,0xa65737,0xf6b187][i%4];
 for(const d of sides){
   block(b,ink,d*.164,.36,0,.27,.68,.359);
   block(b,0x263346,d*.164,.104,.057,.294,.206,.48);
   const wave=d===(i%2?1:-1),x=wave?.646:.444,y=wave?1.38:.635;
   bar(b,c,d*.283,1.016,d*x,y,0,.235,.31);
   b.box(hat,d*x,y,.022,.236,.241,.287);
 }
 b.box(c,0,.825,0,.668,.658,.432);
 block(b,hat,0,1.12,.025,.696,.148,.513);
 block(b,hat,.183,.938,.242,.139,.337,.064);
 b.part(8,skin,0,1.426,0,.555,.537,.555,0);
 b.part(8,hat,0,1.663,0,.678,.17,.678,0);
 b.part(8,hat,0,1.791,0,.57,.181,.57,0);
 b.stud(snow,0,1.877,0,.11,.15,1,8);
 for(const d of sides)block(b,ink,d*.103,1.438,.263,.052,.086,.036);
 block(b,bark,0,1.323,.269,.126,.031,.042);
 if(i%3===0)banner(b,i>>1,(i%2?1:-1)*.675,1.85,.045,i%2?1:-1,.79);
}
export function spectators(b,side,index,wide=false){
 const count=wide?8:5,len=1.074*count;
 b.group(0,0,0,-side*1.41);
 block(b,steel,0,.213,0,len,.44,2.1,3);
 block(b,snow,0,.437,0,len+.128,.195,2.2,1);
 for(let i=0;i<count;i++){
  const n=i+index;
  b.group((i+.5-count/2)*1.045,.52,.233,side*.54+.24*sin(n),0,0,.915+.117*sin(5*n));
  fan(b,n);b.end();
 }
 for(let j=-1;j<=1;j++){
  const x=j*len*.481;
  block(b,ink,x,.737,1.11,.139,1.506,.146);
  b.stud(gold,x,1.478,1.11,.083,.086,0,8);
 }
 block(b,red,0,1.244,1.11,len,.123,.155);
 block(b,snow,0,.94,1.11,len,.117,.15);
 block(b,red,0,.639,1.11,len,.141,.15);
 b.end();
}
export function lamp(b,h=3.42){
 b.group(0,0,0,0,0,0,h/3.42);
 block(b,ink,0,1.58,0,.137,3.16,.137);
 b.box(steel,0,.393,0,.401,.764,.406);
 b.box(gold,0,.742,0,.42,.134,.422);
 b.box(ink,0,2.916,0,.61,.144,.61);
 b.box(glow,0,3.221,0,.439,.548,.439,4);
 for(const d of sides)for(const e of sides)block(b,ink,d*.222,3.202,e*.222,.052,.55,.052);
 b.box(ink,0,3.507,0,.7,.14,.7);b.box(snow,0,3.608,0,.69,.129,.69,1);
 b.stud(snow,0,3.666,0,.165,.122,1,8);b.end();
}
export function snowPal(b){
 for(let i=0;i<3;i++)b.part(4,snow,0,.418+i*.642,0,1.38-i*.269,.821-i*.09,1.38-i*.269,1);
 for(let i=0;i<3;i++)b.box(ink,0,.477+i*.275,i<2?.684:.554,.115,.115,.089);
 b.part(8,red,0,1.395,0,1.04,.186,1.036,0);
 b.box(red,.346,1.102,.479,.244,.546,.118);
 for(let i of sides){
   block(b,ink,.167*i,1.815,.386,.092,.113,.067);
   bar(b,bark,i*.445,.979,i*1.074,1.455,0,.09);
   bar(b,bark,i*.887,1.31,i*.869,1.606,0,.081);
 }
 b.box(0xff690c,0,1.67,.539,.124,.144,.52);
 b.part(4,ink,0,2.063,0,1.166,.114,1.166);
 b.part(4,ink,0,2.328,0,.754,.49,.754);
 b.part(8,teal,0,2.188,0,.805,.102,.805);
 b.stud(snow,0,2.558,0,.379,.101,1,8);
}
export function festiveGate(b,half,end){
 // Overhead strings frame the arch, with a clear 5 m opening.
 for(const side of sides){
  const x=side*(half+1.54);
  block(b,ink,x,3.409,0,.144,6.818,.146);
  b.stud(gold,x,6.82,0,.128,.173,0,8);
  banner(b,side===1?0:1,x,5.377,0,side,1.45);
  if(!end){
   const a=side*(half-.59);
   b.box(ink,a,3.656,0,.89,2.132,.529);
   block(b,steel,a,4.65,0,.23,.562,.25);
  }
 }
 if(!end)for(let i=-1;i<=1;i++)block(b,snow,i*half*.665,.011,0,half*.61,.021,.268,1);
}
export function startLights(b,half,count){
 const hot=[red,gold,0x0bd996],dark=[0x62191c,0x735016,0x154644];
 const on=count===0?2:count===1?1:0;
 for(let d of sides)for(let i=0;i<3;i++){
  b.part(7,i===on?hot[i]:dark[i],d*(half-.59),4.282-.63*i,-11.715,.464,.161,.464,i===on?4:3,PI/2);
 }
}
export function woodFence(b,side,logs=false){
 for(let i=-1;i<=1;i++){
   block(b,bark,0,.774,3*i,.235,1.488,.24);
   b.box(snow,0,1.519,3*i,.346,.155,.352,1);
 }
 for(let j=0;j<2;j++)block(b,wood,-side*.124,.575+j*.554,0,.156,.211,6.206);
 block(b,snow,-side*.128,1.264,0,.17,.115,6.2,1);
 if(!logs)return;
 b.group(side*1.609,0,0,-side*.89);
 for(let i=0;i<3;i++)for(let j=0;j<4-i;j++){
   let x=(j-(3-i)*.5)*.658, y=.329+.575*i,z=sin(i*7+j)*.085;
   b.part(8,wood,x,y,z,.675,3.38,.675,3,PI/2);
   b.part(8,0xe29a50,x,y,z+1.687,.54,.055,.54,0,PI/2);
   b.part(8,0xb06a36,x,y,z+1.719,.291,.036,.291,0,PI/2);
 }
 b.box(snow,0,1.81,0,1.41,.299,3.412,1);b.end();
}
export function buoy(b){
 b.part(8,ink,0,.08,0,.966,.266,.966);
 for(let j=0;j<3;j++)b.part(8,j===1?snow:red,0,.307+j*.25,0,.773-j*.144,.256,.773-j*.144);
 b.stud(gold,0,.935,0,.133,.178,4,8);
}
export function jetty(b){
 // The pier is on the left bank. Its black rubber rings face the water.
 for(let i=0;i<17;i++)block(b,i%2?wood:0xb36436,-i*.486,.36,0,.464,.264,2.975);
 for(let i=0;i<=3;i++)for(const d of sides){
   const x=-i*2.554;
   b.part(8,bark,x,.61,d*1.48,.303,1.281,.303,3);
   b.stud(snow,x,1.25,d*1.48,.186,.121,1,8);
   block(b,snow,x+.575,.493,d*1.231,1.33,.115,.45,1);
 }
 lamp(b,3.37);
 b.group(-5.177,0,3.507,-PI/2+.065);
 // Rescue launch in orange with a white pilothouse and mast.
 for(let i=0;i<5;i++){
   let w=[1.54,2.063,2.222,2.351,2.345][i];
   block(b,[ink,0xe94016,0xff5205,snow,ink][i],0,.102+i*.208,0,w,.213,5.046+i*.306);
 }
 b.box(snow,0,1.205,-.253,1.958,.632,3.21);
 b.box(0x173452,0,1.844,-.23,1.729,.896,2.364);
 for(let d of sides)for(let j=-1;j<=1;j++)block(b,snow,.846*d,1.884,j*1.136-.225,.13,.922,.128);
 b.box(snow,0,2.372,-.226,2.146,.212,2.796);
 b.box(ink,0,2.933,-.4,.098,1.078,.102);b.box(ocean,0,2.586,.384,.398,.224,.288,4);
 b.box(0xf6faff,0,3.266,-.435,1.037,.154,.185);b.stud(gold,0,3.449,-.41,.134,.125,4,8);
 b.end();
}
export function lighthouse(b){
 b.box(0x71879c,0,.377,0,6.533,.966,5.93,1);b.box(snow,0,.916,0,6.723,.391,6.17,1);
 for(let j=0;j<5;j++){
   const w=3.578-j*.289;
   b.part(8,j%2?red:snow,0,1.78+j*1.49,0,w,1.524,w);
   block(b,0x143a5e,0,1.928+j*1.49,w/2,.407,.759,.093);
 }
 b.part(8,ink,0,8.558,0,3.527,.385,3.527,3);
 b.part(8,glow,0,9.369,0,1.957,1.674,1.957,4);
 for(let i=0;i<8;i++){
   let a=i*PI/4;
   block(b,ink,cos(a)*1.095,9.442,sin(a)*1.095,.139,1.735,.139);
 }
 for(let i=0;i<3;i++)b.part(8,red,0,10.384+i*.316,0,3.065-i*.836,.36,3.065-i*.836);
 b.stud(snow,0,11.154,0,.537,.191,1,8);b.stud(ink,0,11.31,0,.094,.72,3,8);
}

export function clockTower(b){
 block(b,0xecc691,0,4.52,0,3.825,9.045,3.825);
 for(let d of sides)for(let f of sides)block(b,wood,d*1.894,4.607,f*1.894,.206,9.217,.206);
 for(let k=0;k<4;k++){
   b.group(0,0,0,k*PI*.5);
   block(b,bark,0,1.981,1.92,1.38,3.948,.164);
   b.part(4,bark,0,6.586,1.969,2.626,.233,2.626,3,PI/2);
   b.part(4,snow,0,6.586,2.09,2.322,.086,2.322,4,PI/2);
   for(let j=0;j<12;j++)block(b,ink,cos(j*PI/6)*.925,6.586+sin(j*PI/6)*.925,2.15,.135,.133,.079);
   bar(b,ink,0,6.586,-.526,6.867,2.182,.104);
   bar(b,ink,0,6.586,.288,7.367,2.182,.104);
   for(let i of sides){
     block(b,bark,i*1.04,9.947,1.576,1.063,1.916,.22);
     block(b,glow,i*1.04,9.999,1.707,.73,1.366,.091,4);
   }
   b.end();
 }
 block(b,bark,0,9.88,0,3.343,2.215,3.343);
 for(let y of [4.57,8.75,11]){
   block(b,wood,0,y,0,4.32,.37,4.32);
   block(b,snow,0,y+.254,0,4.512,.162,4.512,1);
 }
 for(let i=0;i<8;i++){
   let w=4.61-.538*i;
   block(b,0x036871,0,11.56+i*.593,0,w,.596,w);
   block(b,snow,0,11.829+i*.593,0,w+.106,.15,w+.106,1);
 }
 b.stud(gold,0,16.007,0,.313,.458,0,8);block(b,ink,0,16.98,0,.094,1.26,.094);
}
// Timber trusses for the forest, stone snow sheds for the exposed road.
export function span(b,half,stone){
 const x=half+1.44,cap=x+1.5;
 for(let d of sides){
   for(let k of [-1,1]){
    let z=2.284*k;
    block(b,stone?steel:bark,x*d,3.071,z,.83,6.183,.846);
    for(let i=0;i<4;i++)block(b,stone?0x71879f:wood,x*d,.394+i*.72,z,1.183,.687,1.112);
    bar(b,stone?0x496585:wood,x*d,3.35,(x-2.454)*d,6.076,z,.51,.534);
   }
   bar(b,stone?steel:wood,0,8.578,cap*d,6.421,0,.625,6.234);
   bar(b,snow,0,9.002,(cap+.164)*d,6.797,0,.431,6.427);
   for(let i=-1;i<=1;i++){
    block(b,ink,(x-.361)*d,3.633,i*1.79,.325,.746,.353);
    block(b,glow,(x-.363)*d,3.669,i*1.79,.367,.539,.371,4);
   }
 }
 for(const z of [-2.262,2.262]){
   block(b,stone?steel:bark,0,6.051,z,cap*2,.618,.676);
   for(let i=-3;i<=3;i++){
     let x=i*1.575;
     block(b,stone?ice:wood,x,6.514+(.751-.201*Math.abs(i)),z,.281,1.776-.416*Math.abs(i),.33);
   }
 }
 if(stone){
   for(let i=-10;i<=10;i++)block(b,ice,i*.645,6.58+.181*(10-Math.abs(i)),3.147,.17,.477+.316*(1+sin(i*4.74)),.206,1);
 }else for(let i=-7;i<=7;i++){
    let y=5.822+.12*Math.abs(i),x=i*.716;
    b.box(i%3===0?red:i%3===1?gold:teal,x,y,2.735,.41,.419,.072,0,0,0,0,PI/4);
 }
}
export function ridge(b,side,index,shelf){
 const k=rng(75489+index*493);
 const gray=shelf?[0x567398,0x334f70,0x6681a1,0x445d7e]:[0x5d828e,0x536d78,0x6a9196,0x568583];
 for(let j=-2;j<=2;j++){
   let u=k(),w=3.5+k()*2.9,h=(shelf?7.4:2.33)+k()*(shelf?9:4)+2.21*cos(index*1.16+j*.577);
   let z=j*4.124;
   for(let i=0;i<3;i++){
     let top=h*(.34+.332*i),x=side*(i*1.236+u);
     block(b,gray[Math.floor(k()*4)],x,top*.5-.4,z,w,top+.75,4.633,10);
     block(b,i%2?ice:snow,x,top+.32,z,w+.281,.786,4.87,1);
     if(shelf&&i===0)for(let h=0;h<4;h++){
        let length=.697+k()*1.962;
        block(b,h%2?0x94d8ed:0xc2ecfa,x-side*(w*.5+.061),top-length*.5,z+h*.552-.854,.264,length,.297,1);
     }
   }
 }
}
export function aerial(b){
 const H=16.463;
 for(const d of sides){
  bar(b,red,d*1.966,.182,d*.392,H,0,.391);
  for(let i=0;i<7;i++)bar(b,i%2?snow:red,d*(1.93-i*.222),i*2.319,-d*(1.71-i*.222),(i+1)*2.319,0,.159);
 }
 for(let i=0;i<3;i++){
   let h=8.509+2.826*i;
   b.part(4,steel,0,h,.428,2.315,.331,2.315,3,PI/2);
   b.part(4,snow,0,h,.617,2.147,.133,2.147,1,PI/2);
   b.part(8,ink,0,h,.838,.36,.691,.36,3,PI/2);
 }
 block(b,ink,0,H+1,0,.244,2.483,.244);b.stud(red,0,H+2.179,0,.29,.45,4,8);
}
// A moving twin-cable gondola. Only the two cars are dynamic, the rest is cached.
function liftStation(b){
 for(let side of sides){
  let x=side*18;
  block(b,steel,x,5.987,0,1.124,12.147,1.464,3);
  block(b,ink,x,1.366,0,2.116,2.721,2.728,3);
  block(b,ink,x,12,0,1.463,.451,6.83,3);
  block(b,snow,x,12.312,0,1.51,.233,6.959,1);
  block(b,red,x,10.524,0,1.2,.931,1.504);
  for(let d of sides)bar(b,steel,x,9.704,x+d*2.115,11.83,0,.274);
 }
 for(let d of sides){
  block(b,ink,0,11.86,d*2.43,36,.094,.1,3);
  for(let s of sides)b.part(8,steel,s*18,11.734,d*2.671,.949,.495,.949,3,PI/2);
 }
}
function cabin(b,c){
 block(b,ink,0,11.442,0,.143,.921,.135);
 block(b,ink,0,11.865,0,.692,.221,.263);
 b.box(c,0,9.874,0,2.684,2.347,2.43);
 b.box(ink,0,10.039,0,2.742,1.47,2.485,3);
 b.box(0x285069,0,10.033,0,2.758,1.211,2.51);
 for(let i=-1;i<=1;i++){
  block(b,ink,i*1.296,10,0,.122,1.306,2.544);
  block(b,ink,0,10,i*1.155,2.786,1.338,.12);
 }
 b.box(snow,0,11.051,0,2.855,.17,2.606,1);
 block(b,snow,0,9.159,0,2.728,.123,2.48,1);
 block(b,ink,0,8.635,0,2.212,.159,2.18);
 for(let d of sides)b.stud(snow,d*.815,11.131,.604,.22,.14,1,8);
}
const lifts=[[55,458,792,1147],[240,935,1490],[46,301,639,978,1321,1707,2015]];
export function liftsInView(b,t,q,reduce){
 for(let d of lifts[t.i]){
   if(d<q.s-14||d>q.s+119)continue;
   const p=t.at(d);
   b.group(p.x,0,p.z,-p.hd+.239);
   const shift=reduce?6.6:14.05*sin(q.time*.46+.559*d);
   for(let side of sides){
     b.group(shift*side,0,side*2.43);
     cabin(b,side===1?red:gold);b.end();
   }
   b.end();
 }
}
const bridges=[[194,985],[63,386,738,1140,1556],[103,461,831,1171,1521,1827]];
const towers=[[151,582,933],[34,445,879,1264,1584],[149,497,826,1212,1520,1983]];
const docks=[21,362,736,1115];
const beacons=[30,407,766,1133];
const masts=[28,384,769,1076,1456,1775,2038];
export const mapLandmarks={bridges,towers,lifts,beacons,docks,masts};
const near=(arr,s,n)=>arr.some(d=>Math.abs(d-s)<n);
function gallery(t,s,side){
 return s===0||Math.abs(s+10-t.len)<17||s>0&&s<t.len&&
 (Math.abs(s+10-t.len/3)<11||Math.abs(s+10-t.len*2/3)<11||(Math.floor(s/20)+t.i*3)%11===(side>0?7:2));
}
export function clearView(t,s,d,side){
 if(d<9&&s<21||d<9&&s>t.len-15)return true;
 if(d<13&&gallery(t,Math.floor(s/20)*20,side))return true;
 if(d<19&&near(bridges[t.i],s,5.75))return true;
 if(d<21&&side===(t.i===2?-1:1)&&near(towers[t.i],s,6.65))return true;
 if(side<0&&t.i===0&&(near(docks,s,7)||near(beacons,s,7)))return true;
 if(t.i===2&&side<0&&near(masts,s,10))return true;
 return near(lifts[t.i],s,6.95)&&d>13&&d<21;
}
export function landmarks(b,t,s,place){
 const n=t.i,k=s/20,h=t.road;
 const from=(list,fn)=>{for(const pos of list)if(pos>=s&&pos<s+20)fn(pos)};
 from([12,t.len],d=>place(d,0,()=>festiveGate(b,h,d===t.len)));
 from(lifts[n],d=>place(d,0,()=>{b.group(0,0,0,.239);liftStation(b);b.end()}));
 from(bridges[n],d=>place(d,0,()=>span(b,h,n===2)));
 from(towers[n],d=>place(d,n===2?-15:14.5,()=>{b.group(0,0,0,n===2?.517:-.526,0,0,n===2?.84:.88);clockTower(b);b.end()}));
 if(n===0){
   from(docks,d=>place(d,-7.233,()=>jetty(b)));
   from(beacons,d=>place(d,-18.31,()=>lighthouse(b)));
   const p=t.at(s+13);
   if(p.lakeL<11&&k%2&&s>15){
     place(s+12,-11.927,()=>buoy(b));
     place(s+17,-22.55,()=>{block(b,ice,0,.078,0,4.542,.406,3.988,1);block(b,snow,.463,.278,0,3.328,.261,3.41,1)});
   }
 }
 if(n===2)from(masts,d=>place(d,-10.23,()=>aerial(b)));
 for(let side of sides){
   const bank=(h+2.139)*side;
   const watch=gallery(t,s,side),publicSide=s===0||s>=t.len-20;
   const p=t.at(s+10),shore=side<0?p.lakeL:p.lakeR;
   if(watch&&!near(bridges[n],s+10,9)&&s>=0&&s<t.len){
      place(s+(s===0?7.04:10),bank,()=>spectators(b,side,(k*5+13+side*2)%24,publicSide||n===1));
   }else if(shore>12&&s>=0&&k%3!==0&&!near(bridges[n],s+10,7)){
      place(s+10,side*(h+1.846),()=>woodFence(b,side,n===1&&k%2));
   }
   if((publicSide||n===1&&k%3!==1||n!==1&&k%5===3)&&s>=0){
    place(s+15.88,side*(h+1.11),()=>lamp(b,n===1?4.124:3.58));
   }
   if((s===0&&side===1||k%13===(side>0?5:3))&&s>=0)place(s+3.146,side*(h+1.475),()=>{
     b.group(0,0,0,-side*.65,0,0,.886);snowPal(b);b.end()
   });
   if((side===-1&&n===2||n===1&&(side>0?k%6===4:k%5===1)||n===0&&side===1&&k%8===6)&&!(n===1&&side===1&&near(towers[n],s+10,14))){
    place(s+10,side*(n===2?15.795:18.273),()=>ridge(b,side,k+530,n===2));
   }
 }
}
