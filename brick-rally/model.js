import {Matrix4, Euler, Vector3, PerspectiveCamera} from './lib/three.core.min.js';
export {Vector3,PerspectiveCamera};
export const PI=Math.PI, sin=Math.sin, cos=Math.cos, max=Math.max, min=Math.min, clamp=(n,l,h)=>Math.max(l,Math.min(h,n)), mix=(a,b,t)=>a+(b-a)*t;
export const rng=seed=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
const m=new Matrix4(),e=new Euler(),vec=new Vector3();
export class Parts{
 constructor(maxParts=24000){
   this.data=new Float32Array(maxParts*16);this.u=new Uint32Array(this.data.buffer);this.stack=[new Matrix4()];this.n=0;this.extra=0;
 }
 get parent(){return this.stack[this.stack.length-1]}
 group(x,y,z,ry=0,rx=0,rz=0,scale=1){
  let mat=new Matrix4().makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')).scale(vec.setScalar(scale)).setPosition(x,y,z).premultiply(this.parent);
  this.stack.push(mat);
 }
 end(){this.stack.pop()}
 part(shape,col,x,y,z,w,h,d,mat=0,rx=0,ry=0,rz=0,skew=0){
  if(this.n*16>=this.data.length)throw Error('Part limit');
  m.makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')).scale(vec.set(w,h,d)).setPosition(x,y,z);
  if(skew)m.elements[6]+=skew;
  let a=m.premultiply(this.parent).elements,j=this.n++*16,f=this.data;
  f[j]=a[0];f[j+1]=a[1];f[j+2]=a[2];f[j+3]=a[4];f[j+4]=a[5];f[j+5]=a[6];f[j+6]=a[8];f[j+7]=a[9];f[j+8]=a[10];f[j+9]=a[12];f[j+10]=a[13];f[j+11]=a[14];
  this.u[j+12]=col;this.u[j+13]=shape;this.u[j+14]=mat;this.u[j+15]=this.extra;
 }
 box(c,x,y,z,w,h,d,mat=0,s=1,rx=0,ry=0,rz=0){this.part(s,c,x,y,z,w,h,d,mat,rx,ry,rz)}
 stud(c,x,y,z,r=.082,h=.067,mat=0,shape=4,rx=0,rz=0){this.part(shape,c,x,y+h*.5,z,r*2,h,r*2,mat,rx,0,rz)}
 brick(c,x,y,z,w,h,d,nx,nz,mat=0,shape=1){
  this.box(c,x,y,z,w-.006,h-.005,d-.006,mat,shape);
  let u=Math.min(w/nx,d/nz);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.stud(c,x+((i+.5)/nx-.5)*w,y+h*.5-.005,z+((j+.5)/nz-.5)*d,u*.298,u*.194,mat);
 }
 dataView(){return this.data.subarray(0,this.n*16)}
}
const white=0xfffefa,black=0x141d2a,low=0x0b121e,chrome=0xc8d7e5,smoke=0x0c243b,rubber=0x1b2230;
export const paint=[
 [0xf32321,0xaa0e18,0xffbc0b,white,'Racing red'],
 [0x0974ed,0x093594,0xffcd11,white,'Electric blue'],
 [0xffc312,0xe5640f,0xe72b21,black,'Sunshine yellow'],
 [0x24c991,0x007e77,0xfefdff,white,'Mint green']
];
export function wheels(b,spin,steer,accent,rim=white,base=1.275,width=.966,spokes=8){
 for(let side of [-1,1])for(let front of [-1,1]){
  b.group(side*width,.466,front*base,front<0?-steer*.36:0);
  b.group(0,0,0,0,-spin,0);
  function cyl(c,x,r,h,mat=0,shape=5){b.part(shape,c,side*x,0,0,h?2*r:0,h,2*r,mat,0,0,PI/2)}
  cyl(0x11151c,0,.457,.465,3,6);
  cyl(0x262b35,.165,.413,.17,3,6);
  cyl(0x10131c,.221,.332,.07,3,5);
  for(let i=0;i<32;i++){
   let a=PI*i/16;
   b.box(i%2?0x232937:0x1b2029,0,cos(a)*.447,sin(a)*.447,.421,.048,.075,3,0,a);
  }
  cyl(0xdce9f3,.249,.298,.05,9);
  cyl(rim,.265,.279,.037,0);
  cyl(0x263346,.275,.237,.032,3);
  cyl(0x717e93,.278,.183,.034,9);
  for(let i=0;i<spokes;i++){
   let a=PI*i*2/spokes;
   b.box(rim,side*.305,.175*cos(a),.175*sin(a),.057,.154,.068,0,1,a+.12*side);
  }
  cyl(rim,.303,.124,.082);
  cyl(black,.34,.075,.033,9,4);
  cyl(accent,.353,.046,.026,9,4);
  b.end();b.end();
 }
}
// Local -Z is the nose. Stud pitch is 0.275 m, eight studs across the bonnet.
export function car(b,x,y,z,angle,paintIndex,spin,steer,brake,roll=0,pitch=0){
 const [red,deep,gold,stripe]=paint[paintIndex];
 b.extra=1;
 b.group(x,y,z,angle);
 wheels(b,spin,steer,gold);
 b.group(0,0,0,0,pitch,roll);
 const box=b.box.bind(b),brick=b.brick.bind(b),part=b.part.bind(b);
 const disk=(c,x,y,z,r,len,mat=0,shape=5)=>part(shape,c,x,y,z,2*r,len,2*r,mat,PI/2);
 box(low,0,.42,0,1.78,.32,4,3);
 box(deep,0,.665,.01,1.82,.39,4.14);
 box(red,0,.95,0,1.95,.36,4.05);
 box(black,0,.389,.01,2.185,.144,1.53);
 for(let side of [-1,1]){
  const X=side;
  box(red,X*1.009,.72,0,.22,.555,1.51);
  box(deep,X*1.067,.43,0,.15,.13,1.66);
  box(stripe,X*1.106,.565,0,.042,.105,1.57);
  box(gold,X*1.1,.493,0,.05,.043,1.56);
  box(red,X*1.02,1.067,0,.174,.205,1.42);
  box(black,X*1.132,1.055,.277,.052,.045,.217);
  // Race number tile, moulded door gaps and contrasting side livery.
  box(white,X*1.125,.823,-.134,.034,.544,.64,0,3);
  box(low,X*1.15,.976,-.14,.017,.087,.313,3,0);
  box(low,X*1.15,.81,-.08*X-.14,.018,.336,.109,3,1,-.39*X);
  box(black,X*1.125,.865,.473,.02,.573,.018);
  for(let i=0;i<3;i++)box(i==1?gold:stripe,X*1.128,.789,.3+i*.142,.023,.32,.098,0,1,-.33);
  for(let i of [-1,1]){
    let z=i*1.275;
    box(0x151e2a,X*.938,.718,z,.46,.48,1.077,3);
    box(red,X*.998,1.092,z,.422,.219,1.138,0,1);
    // Outer arches made of overlapping sloped tiles.
    box(red,X*1.102,1.014,z,.225,.161,.78);
    for(let n of [-1,1]){
      box(red,1.102*X,.879,z+n*.439,.229,.175,.365,0,1,n*.775);
      box(red,1.094*X,.614,z+n*.548,.205,.44,.139);
      box(black,1.101*X,.809,z+n*.415,.218,.048,.301,3,1,n*.775);
    }
    for(let j=0;j<4;j++)b.stud(red,X*.99,1.196,z+.274*(j-1.5),.081,.061);
    box(deep,X*.988,.357,z+.55,.371,.48,.054,3);
  }
  box(red,X*.987,.792,-1.91,.236,.524,.338);
  box(red,X*.987,.719,1.909,.218,.614,.345);
 }
 // Nose and striped bonnet
 for(let side of [-1,1]){
   brick(red,side*.553,1.146,-1.52,.553,.168,1.11,2,4);
   box(stripe,side*.144,1.148,-1.52,.277,.174,1.108,0,3);
   box(gold,side*.317,1.24,-1.52,.062,.025,1.094);
   for(let j=0;j<3;j++)box(black,side*.517,1.295,-1.133-j*.074,.277,.038,.045,3);
 }
 box(red,0,1.117,-.83,1.791,.159,.326);
 box(black,0,.87,-2.085,2.081,.404,.139);
 for(let j=0;j<4;j++)box(0x324658,0,.738+j*.081,-2.162,.913,.029,.045,9);
 for(let side of [-1,1]){
   box(chrome,side*.713,.898,-2.164,.454,.292,.11,9,2);
   box(0xfffbdc,side*.704,.899,-2.221,.386,.216,.072,4);
   for(let i=-1;i<=1;i++)box(0xffffff,.709*side+i*.089,.897,-2.258,.022,.187,.014,4);
   box(0xff8a0a,side*.992,.888,-2.155,.138,.235,.124,4,2);
 }
 box(black,0,.517,-2.126,2.318,.239,.279,3);
 box(red,0,.353,-2.141,2.292,.11,.265);
 box(black,0,.286,-2.122,2.335,.073,.289,3);
 for(let side of [-1,1]){
   box(0xcfd9e6,side*.793,.522,-2.276,.369,.086,.038,9);
   box(0xfaa50a,side*1.044,.524,-2.265,.082,.114,.05,4);
 }
 box(0x172537,0,.513,-2.274,.854,.171,.044,3);
 box(0x52667c,0,.535,-2.306,.607,.031,.038,9);
 for(let i=0;i<4;i++){
   let X=(i-1.5)*.367,Y=.799+.024*(i===1||i===2);
   disk(black,X,Y,-2.26,.189,.176,3);
   disk(chrome,X,Y,-2.339,.163,.073,9);
   disk(0xffad00,X,Y,-2.395,.142,.067,0);
   disk(0xffdb26,X,Y,-2.425,.114,.04,4);
   disk(0xfffaca,X-.035,Y+.047,-2.449,.037,.006,4,4);
 }
 // Glazed cabin with raked windscreen and rear hatch.
 box(black,0,1.228,.238,1.981,.103,2.342);
 part(3,smoke,0,1.511,-.553,1.867,.638,.135,2,0,0,0,.579);
 part(3,smoke,0,1.504,1.17,1.872,.629,.162,2,0,0,0,-.416);
 box(0x142936,0,1.49,.298,1.815,.58,1.205,2);
 for(let X of [-1,1]){
   part(1,red,X*.942,1.51,-.563,.129,.647,.144,0,0,0,0,.576);
   part(1,red,X*.931,1.507,1.168,.181,.646,.206,0,0,0,0,-.439);
   box(black,X*.941,1.505,.307,.106,.528,.956,2);
   part(3,smoke,X*.947,1.511,-.15,.084,.524,.683,2,0,0,0,.489);
   part(3,smoke,X*.948,1.511,.715,.083,.526,.685,2,0,0,0,-.319);
   box(black,X*.96,1.521,.31,.095,.589,.112);
   box(red,X*.99,1.235,.259,.115,.088,2.041);
   box(black,X*1.108,1.304,-.576,.366,.083,.116);
   box(red,X*1.267,1.378,-.606,.257,.16,.154,0,2);
   box(chrome,X*1.27,1.379,-.52,.211,.106,.028,9);
   box(low,X*.388,1.265,-.865,.674,.036,.034,3,1,.1,0,.09);
 }
 box(black,0,1.786,.314,1.99,.084,1.4);
 brick(white,0,1.845,.311,1.977,.132,1.395,7,5);
 box(white,0,1.944,.086,.753,.166,.407);
 box(black,0,1.94,-.127,.615,.101,.038,3);
 box(white,0,2.022,.073,.772,.049,.441);
 for(let i=0;i<2;i++)b.stud(white,(i-.5)*.267,2.04,.086,.079,.06);
 part(4,black,.575,2.18,.812,.025,.521,.025,3,.18);
 b.stud(black,.575,1.933,.765,.072,.077);
 // Taillights, rear plate, exhausts, spoiler
 brick(red,0,1.135,1.754,1.66,.196,.599,6,2);
 box(black,0,.866,2.09,2.083,.388,.133);
 box(deep,0,.642,2.061,2.132,.129,.166);
 box(black,0,.531,2.063,2.236,.21,.237,3);
 box(red,0,.417,2.065,2.209,.09,.221);
 for(let side of [-1,1]){
  box(deep,side*1.026,.256,1.966,.39,.39,.087,3);
  box(0xe42523,side*1.026,.151,2.022,.388,.092,.032);
  box(0x151f2c,side*1.018,.115,1.891,.431,.213,.141,3);
 }
 box(0xffc320,0,.848,2.166,.661,.232,.046);
 // Hand-set small pixel plate.
 const lettering=['1100110011101110111','1010101001001010001','1100110001001010010','1010101001001010010','1100101011101110010'];
 for(let j=0;j<5;j++)for(let i=0;i<19;i++)if(lettering[j][i]==='1')box(black,(i-9)*.029,.844+(2-j)*.029,2.194,.031,.031,.013,3,0);
 for(let X of [-1,1]){
   for(let i=0;i<3;i++){
    box(i==2?0xff8104:(brake?0xff391e:0xe60b23),X*(.527+i*.192),.929,2.177,.174,.174,.077,brake?4:0,2);
    box(i==2?0xe5f0ff:0x8c1424,X*(.527+i*.192),.768,2.167,.172,.081,.075,i==2?9:0);
   }
   box(red,X*.91,.517,2.211,.276,.061,.041,4);
   box(black,X*.71,1.38,1.868,.113,.461,.186,3,1,.32);
   box(black,X*1.063,1.564,1.901,.089,.286,.491);
   disk(0x7d8c99,X*.697,.34,2.156,.116,.237,9,4);
   disk(low,X*.697,.34,2.282,.086,.031,3,4);
 }
 brick(black,0,1.562,1.883,2.13,.124,.331,8,1);
 box(brake?0xff4a21:0xa90c19,0,1.558,2.058,.999,.054,.04,4);
 b.end();b.end();b.extra=0;
}
