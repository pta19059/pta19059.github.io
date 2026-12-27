import {PI,car,paint,wheels} from './model.js';
import {base} from './fleet.js';
const W=0xfffefa,ink=0x101925,black=0x10141b,glass=0x0b2338,alloy=0xc6d4df,red=0xe62124,amber=0xff9511;
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
const dim=(c,t)=>((c>>16)*t|0)<<16|((c>>8&255)*t|0)<<8|((c&255)*t|0);
export function vehicle(b,x,y,z,angle,q,menu){
 const c=q.car||base, index=q.paint??-1,spin=menu?0:q.spin,steer=menu?-.27:q.steer;
 if(c===base)return car(b,x,y,z,angle,Math.max(0,index),spin,steer,q.brake,menu?0:q.bank,menu?0:q.pitch);
 const {id,front,decor,wing,w,l,h,a,f,r,b:back,belt:E}=c;
 const A=c.accent,T=c.trim,C=index>=0?paint[index][0]:c.color,H=c.roof===c.color?C:c.roof,D=dim(C,.65);
 const retro=c.era===2,modern=c.era>=3,turbo=c.era===1;
 const raceKit=c.shape==='aero',mid=['t16','s4','037','rs200','r5','metro','stratos'].includes(id);
 const Y=E-.035,hh=h-E-.07,roof=(a+back)*.5;
 const box=b.box.bind(b),stud=b.stud.bind(b),part=b.part.bind(b),brick=b.brick.bind(b);
 const disk=(col,x,y,z,r,len,m=0,shape=4)=>part(shape,col,x,y,z,2*r,len,2*r,m,PI/2);
 b.extra=1;b.group(x,y,z,angle);
 wheels(b,spin,steer,A,c.rim,1.274*l,.977*w,retro?6:id==='impreza'||id==='legacy'?10:8);
 b.group(0,0,0,0,menu?0:q.pitch,menu?0:q.bank);
 b.parent.scale({x:w,y:1,z:l});
 // Chassis and skirts. The cabin, body and bolt-on fenders rock on the wheels.
 box(black,0,.423,0,1.825,.269,4.04,3);
 box(D,0,.672,.02,1.825,.456,4.091);
 box(C,0,E-.18,0,1.947,.353,4.052);
 box(ink,0,.365,0,2.173,.11,1.51,3);
 for(let side of [-1,1]){
  const X=side;
  box(C,X*.998,(E+.41)*.5,0,.244,E-.41,1.542);
  box(D,1.067*X,.424,0,.194,.139,1.57);
  box(T,1.092*X,.479,0,.158,.057,1.55);
  box(A,1.096*X,.551,0,.081,.099,1.56);
  box(ink,1.116*X,E-.107,.241,.064,.043,.19);
  box(ink,X*1.125,(E+.62)/2,.454,.015,E-.62,.015,3);
  const number=c.number;
  // Flat number tile with a hand-built figure and two-color side graphics.
  box(W,X*1.13,.822,-.215,.034,.515,.549,0,3);
  for(let i=0;i<15;i++)if(digits[number][i]==='1')box(ink,X*1.155,.823+(2-Math.floor(i/3))*.077,-.215+(1-i%3)*X*.079,.023,.081,.081,3,0);
  if(decor==='comet'){
   for(let j=0;j<4;j++)box(j===3?T:A,X*1.157,.705+j*.085,.12+j*.132,.053,.08,.421-j*.035,0,1,-.28);
   for(let j=0;j<3;j++)box(A,X*1.143,.72+j*.087,-.61,.046,.039,.249);
  }else if(decor==='quattro'){
   for(let i=0;i<4;i++)box(i===0?red:i===1?T:A,X*1.141,.804,.17+i*.177,.053,.608,.157,0,1,-.32);
  }else if(decor==='swirl'||decor==='chevron'){
   for(let j=0;j<2;j++){
    box(j?A:T,X*1.147,.849,.245+j*.28,.042,.599,.193,0,1,j===0?-.61:.61);
    box(j?T:A,X*1.142,.747+j*.16,-.64,.044,.159,.315);
   }
  }else if(decor==='bolt'||decor==='bands'){
   for(let j=0;j<3;j++)box(j===0?A:j===1?T:ink,X*1.142,.825,.207+j*.18,.04,.635,.151,0,1,decor==='bolt'?-.57:-.32);
   box(A,1.141*X,.83,-.614,.04,.135,.229,0,1,-.32);
  }else {
   box(A,X*1.13,.643,.399,.034,.132,.687);
   box(T,X*1.13,.745,.399,.034,.054,.687);
  }
  for(const end of [-1,1]){
   let z=end*1.275;
   const flare=(raceKit||id==='s1'||id==='metro')?ink:id==='911'?D:C;
   const arch=Math.max(1.122,E+.023);
   box(black,X*.941,.707,z,.425,.447,1.065,3);
   box(C,X*.995,arch-.115,z,.425,.219,1.14);
   box(flare,X*1.112,.992,z,.238,.128,.767);
   for(const n of [-1,1]){
     box(flare,X*1.108,.861,z+n*.457,.241,.177,.36,0,1,n*.72);
     box(flare,X*1.094,.607,z+n*.561,.211,.427,.155);
     box(ink,X*1.129,.814,z+n*.441,.213,.043,.305,3,1,n*.75);
   }
   for(let j=0;j<4;j++)stud(C,.994*X,arch-.008,z+.266*(j-1.5),.079,.062);
   box(retro?ink:T,X*.987,.344,z+.565,.423,.423,.055,3);
   if(mid&&end===1){
    box(ink,X*1.17,E-.018,.942,.161,.305,.497,3);
    for(let i=0;i<3;i++)box(C,X*1.254,E-.107+i*.092,.96,.048,.045,.487);
   }
   if((raceKit||id==='s1')&&end===-1){
    for(let j=0;j<3;j++)box(black,X*1.191,.96+j*.077,z-.019,.072,.044,.49,3,1,-.142);
   }
  }
  box(C,X*.985,.743,-1.919,.225,.584,.327);
  box(C,X*.985,.732,1.902,.231,.585,.343);
  if(retro)box(alloy,X*1.163,.517,.033,.062,.047,1.547,9);
 }
 // Nose and bonnet. Separate tiles provide the bands, inlets and light buckets.
 const bonnet=2.055+f,center=f-bonnet/2;
 const flat=front==='wedge'||id==='a110'||id==='911'||id==='037';
 brick(C,0,Y,center,1.742,.142,bonnet,6,Math.max(3,Math.round(bonnet/.27)));
 for(const X of [-1,1]){
   if(decor==='twin'||decor==='bands'){
    const dx=decor==='twin'?.428:.157;
    box(A,X*dx,E+.09,center,.18,.047,bonnet-.012,0,3);
    if(decor==='bands')box(T,X*.303,E+.093,center,.075,.05,bonnet-.012);
   }
   if(['bolt','swirl','chevron','quattro','sprint'].includes(decor)){
    box(A,X*.562,E+.075,center,.262,.064,bonnet*.971,0,1,0,X*(decor==='quattro'?0:.277));
    if(decor!=='quattro')box(T,X*.335,E+.088,center,.094,.049,bonnet*.94,0,1,0,X*.265);
   }
   if(!retro&&id!=='mini')for(let j=0;j<3;j++)box(ink,X*.5,E+.126,f-.174-j*.089,.254,.049,.049,3);
 }
 if(['impreza','legacy','gt4','s1','evo','focus'].includes(id)){
   const size=id==='impreza'?.872:.689;
   box(C,0,E+.135,center+.124,size,.193,.575,0,3,-.081);
   box(black,0,E+.158,center-.169,size-.119,.098,.039,3);
   box(C,0,E+.231,center+.029,size+.036,.055,.443,0,1,-.091);
   for(let j=-1;j<=1;j++)stud(C,j*.23,E+.266,center+.049,.076,.059);
 }
 if(id==='911'||id==='a110')for(const X of [-1,1])box(C,X*.775,1.086,-1.866,.466,.304,.483,0,2,.19);
 const fascia=retro?C:raceKit?ink:C,bandY=E-.217;
 box(fascia,0,.754,-2.059,2.152,.604,.154);
 box(ink,0,bandY,-2.16,front==='mini'?.932:front==='audi'||front==='quad'||front==='block'?2.097:1.074,.34,.111,3);
 for(let j=-1;j<=1;j++)box(front==='mini'?alloy:0x344459,0,bandY+j*.077,-2.227,.872,.027,.039,9);
 if(id==='impreza'||id==='legacy'||id==='s1'){
    // Recessed lower radiator, air slots and colored skid guard.
    box(ink,0,.587,-2.173,1.237,.239,.11,3);
    for(let j=0;j<4;j++)box(j===0?alloy:0x516273,0,.506+j*.049,-2.241,1.058,.019,.032,9);
    for(const s of [-1,1])box(C,s*.617,.571,-2.22,.056,.222,.08,0,1,0,0,-s*.216);
    box(A,0,.327,-2.291,1.329,.046,.048);
    box(ink,0,bandY,-2.255,.208,.129,.054);
    box(C,0,bandY,-2.286,.147,.072,.036);
    if(id==='s1'){
     for(const s of [-1,1]){
      box(A,s*.973,1.14,-1.835,.435,.169,.612);
      box(A,s*1.122,.793,-1.959,.156,.66,.307);
      box(A,s*.813,.573,-2.216,.358,.152,.092);
      box(black,s*.813,.573,-2.268,.256,.087,.033,3);
     }
    }
 }
 if(id==='evo'||modern){
    box(black,0,.554,-2.191,id==='evo'?1.21:1.554,.286,.19,3);
    for(let j=0;j<3;j++)box(0x465269,0,.481+j*.059,-2.302,1.051,.019,.049,9);
    if(id==='puma'||id==='fiesta'){
     for(let X of [-1,1]){
       box(A,X*.72,.588,-2.274,.082,.296,.074,0,1,0,0,-.441*X);
       box(T,X*.411,.765,-2.232,.451,.055,.061,0,1,0,0,.13*X);
     }
    }
    if(id==='i20'||id==='yaris'){
      box(id==='i20'?A:T,0,.368,-2.314,2.369,.081,.162);
      for(const X of [-1,1]){
       box(A,X*.855,.662,-2.232,.191,.422,.112,0,1,0,0,-.355*X);
       box(ink,X*.948,.605,-2.252,.129,.269,.126);
       box(T,X*.967,.873,-2.223,.191,.062,.083);
      }
    }
    if(front==='split'||front==='v')for(let X of [-1,1])box(alloy,X*.165,bandY+.028,-2.267,.396,.061,.071,9,1,0,0,-.335*X);
 }
 box(retro?alloy:black,0,.428,-2.118,2.274,.174,.241,retro?9:3);
 box(id==='s1'?A:C,0,.363,-2.158,2.257,.113,.209);
 if(!retro)box(ink,0,.275,-2.174,2.322,.064,raceKit?.396:.271,3);
 const lamp=(x,y,z,rad,col)=>{
    disk(ink,x,y,z,rad,.126,3,5);
    disk(alloy,x,y,z-.063,rad*.882,.064,9,5);
    disk(col,x,y,z-.101,rad*.735,.044,4);
    disk(W,x-.025,y+.037,z-.126,rad*.26,.009,4);
 };
 for(let X of [-1,1]){
   const round=['quad','round','alpine','mini','porsche','celica'].includes(front);
   if(round){
    const tall=front==='porsche'||front==='mini'||front==='alpine';
    lamp(X*.837,tall?1.00:bandY,-2.171,tall?.23:.162,0xfff7d8);
    if(['quad','alpine','celica'].includes(front))lamp(X*.512,bandY-.022,-2.183,front==='alpine'?.157:.128,front==='quad'?0xffdf62:0xd9fbff);
   }else if(front==='wedge'){
    box(ink,X*.746,E+.073,-1.883,.384,.074,.244);
    box(W,X*.729,.587,-2.161,.466,.145,.081,4);
   }else{
    const sweep=front==='swept'||modern;
    const ang=sweep?.193*X:0,dy=modern?.163:.231;
    box(ink,X*.757,bandY,-2.209,.583,dy+.088,.092,0,2,0,0,ang);
    box(alloy,X*.737,bandY,-2.267,.461,dy,.066,9,2,0,0,ang);
    box(0xe2f7ff,X*.737,bandY,-2.307,.415,dy*.74,.051,4,2,0,0,ang);
    box(W,X*.737,bandY+.056,-2.338,.395,.039,.026,4,2,0,0,ang);
   }
   box(amber,X*1.01,round?.667:bandY-.016,-2.195,.106,.12,.125,4);
   if(front==='scoops'||front==='evo'||id==='legacy'){
    lamp(X*(id==='evo'?.668:.826),.57,-2.268,id==='evo'?.188:.161,id==='impreza'?0xffd216:W);
   }
   if(front==='audi'||raceKit){
    for(let j=0;j<2;j++)box(ink,X*1.071,.443+j*.133,-2.146,.422,.061,.413,3,1,0,0,.174*X);
   }
 }
 if(id==='mk2'||id==='a110'||id==='911'||id==='mini'){
   box(alloy,0,.521,-2.244,1.813,.049,.097,9);
   if(id==='mini')for(let j of [-3,-2,-1,1,2,3])box(alloy,j*.112,bandY,-2.243,.039,.334,.021,9);
 }
 if(id==='hf'||id==='mini'||id==='stratos'||id==='mk2'||id==='131'||id==='037'||id==='t16'||id==='r5'||id==='rs200'){
   for(let i=0;i<4;i++)lamp((i-1.5)*.352,.701+((i===1||i===2)?.064:0),-2.329,.18,i===1||i===2?0xffdc3a:0xfff7da);
 }
 // Full 3D pitched windscreen, side glazing, inset pillars and roof.
 box(ink,0,E-.009,(f+r)*.5,1.973,.141,r-f);
 const midY=E+hh*.5,frontTilt=a-f,rearTilt=back-r;
 part(3,glass,0,midY,(a+f)*.5,1.851,hh,.142,2,0,0,0,frontTilt);
 part(3,glass,0,midY,(back+r)*.5,1.841,hh,.146,2,0,0,0,rearTilt);
 box(glass,0,midY,roof,1.815,hh,back-a+.042,2);
 for(let X of [-1,1]){
    part(1,C,X*.931,midY,(a+f)*.5,.131,hh+.01,.167,0,0,0,0,frontTilt);
    part(1,C,X*.931,midY,(back+r)*.5,.162,hh+.019,.192,0,0,0,0,rearTilt);
    const seam=a+(back-a)*.609;
    part(3,glass,X*.925,midY,(a+f)*.5+(seam-a)*.5,.084,hh-.01,seam-a+.013,2,0,0,0,frontTilt);
    part(3,glass,X*.926,midY,(back+r)*.5-(back-seam)*.5,.085,hh-.018,back-seam+.011,2,0,0,0,rearTilt);
    box(ink,X*.942,midY,seam,.089,hh,.104,3);
    box(C,X*.963,E+.004,(f+r)*.5,.115,.083,r-f+.078);
    box(ink,X*1.066,E+.122,f+.196,.331,.071,.149);
    box(retro?alloy:(raceKit?T:C),X*1.223,E+.158,f+.183,.25,.147,.162,retro?9:0,2);
    box(alloy,X*1.215,E+.162,f+.278,.183,.095,.028,9);
    if(mid){
     box(ink,X*.999,midY,back-.032,.149,hh*.81,.293,3);
     box(C,X*.999,midY+hh*.422,back,.182,.087,.371);
    }
    box(ink,X*.416,E+.089,f-.08,.677,.039,.048,3,1,0,-.118);
 }
 const depth=back-a+.153;
 box(ink,0,h-.096,roof,1.963,.107,depth+.019);
 brick(H,0,h-.025,roof,1.959,.13,depth,7,Math.max(3,Math.round(depth/.277)));
 if(!retro||id==='stratos'){
   if(id!=='r5'&&id!=='131'){
    box(H,0,h+.129,a+.337,.711,.161,.428,0,1,-.06);
    box(ink,0,h+.139,a+.112,.587,.074,.039,3);
    box(H,0,h+.216,a+.292,.725,.052,.429);
    for(let j of [-1,1])stud(H,.146*j,h+.24,a+.282,.076,.07);
   }
   part(4,black,.513,h+.289,back-.195,.031,.489,.031,3,.199);
   stud(black,.513,h+.04,back-.232,.071,.068);
 }
 // Trunk, individual rear-light arrangements, diffuser and plate.
 const tail=2.064-r;
 brick(C,0,E-.074,r+tail*.5,1.899,.163,tail+.058,7,Math.max(1,Math.round(tail/.259)));
 if(['stratos','037','rs200','911'].includes(id))
   for(let j=0;j<4;j++)box(black,0,E+.067,r+(j+.5)*tail/4,1.337,.068,tail*.142,3,1,-.066);
 box(C,0,.734,2.019,2.126,.583,.192);
 box(ink,0,.858,2.107,2.069,.336,.12);
 box(retro?alloy:ink,0,.498,2.069,2.26,.181,.235,retro?9:3);
 box(A,0,.367,2.079,2.237,.082,.21);
 box(0xffc81b,0,.833,2.175,.662,.214,.034);
 for(let j=0;j<3;j++)for(let i=0;i<15;i++)if(digits[j===0?Math.floor(c.number/10):j===1?c.number%10:Math.floor(c.top/10)%10][i]==='1')
  box(ink,(j-1)*.142+(i%3-1)*.035,.836+(2-Math.floor(i/3))*.034,2.198,.038,.038,.023,3,0);
 for(let X of [-1,1]){
   const lit=q.brake?0xff4723:0xdc0820;
   if(['a110','stratos','037','rs200'].includes(id)){
    for(let j=0;j<2;j++){
     disk(alloy,X*(.625+j*.282),.885,2.169,.145,.059,9);
     disk(j===1?lit:amber,X*(.625+j*.282),.885,2.208,.113,.061,q.brake?4:0);
    }
   }else if(['hf','t16','mini','s4','polo','r5','metro'].includes(id)){
    for(let j=0;j<3;j++)box(j===2?amber:j===0?0xc40921:lit,X*.893,.746+j*.132,2.173,.272,.128,.077,q.brake?4:0,2);
    box(C,X*.581,.872,2.155,.303,.332,.058);
   }else{
    const sweep=modern?-.264*X:0;
    box(lit,X*.735,.92,2.165,.594,.149,.084,q.brake?4:0,2,0,0,sweep);
    box(id==='impreza'?amber:W,X*.749,.813,2.168,.527,.065,.081,4,2,0,0,sweep);
    if(raceKit||id==='evo')box(lit,X*.971,1.019,2.152,.141,.227,.072,q.brake?4:0,2);
   }
   box(ink,X*.983,.299,1.945,.389,.325,.117,3);
   box(T,X*.979,.19,2.017,.392,.079,.049,3);
   if(X===-1||mid||raceKit||id==='911'){
    const x=X*(mid?.322:.734);
    disk(alloy,x,.343,2.16,.124,.203,9);
    disk(black,x,.343,2.277,.093,.052,3);
   }
 }
 if(raceKit)for(let j=-2;j<=2;j++)box(ink,j*.213,.344,2.196,.051,.172,.34);
 if(id==='911')box(0xb4151c,0,1.018,2.158,1.171,.091,.065,4);
 if(id==='hf'||id==='s4'||id==='037')for(let i=-1;i<=1;i++)box(i===0?T:A,i*.12,.634,2.135,.121,.133,.071);
 if(id==='impreza'||id==='legacy'){
    for(let X of [-1,1]){
     box(C,X*.783,.609,2.157,.517,.093,.122);
     box(A,X*.826,.59,2.236,.298,.05,.024);
    }
    box(black,0,.545,2.211,.706,.095,.047,3);
 }
 if(wing!=='none'){
   const tall=['lip','shelf','stack','double','whale','lowroof'].includes(wing);
   const level=({lip:h+.07,shelf:h+.194,stack:h+.243,duck:E+.239,low:E+.191,deck:E+.466,tall:E+.573,arch:E+.522,whale:h+.03,lowroof:h+.054,double:h+.277})[wing];
   const span=['stack','double','shelf'].includes(wing)?2.368:2.101;
   const at=tall&&wing!=='whale'?Math.max(1.536,back+.414):1.927;
   const matte=wing==='double'||wing==='shelf'||wing==='stack';
   const col=matte?ink:C;
   const anchor=tall&&wing!=='whale'?h-.126:E;
   for(let X of [-1,1]){
    const x=X*(matte?.807:.858);
    if(tall&&wing!=='whale')box(col,x,h-.056,(back+at)/2,.134,.138,at-back+.16);
    box(col,x,(level+anchor)/2,at-.039,.141,level-anchor+.054,.196,0,1,.25);
    if(wing==='whale'||wing==='arch')box(C,x,E+.166,1.894,.111,.149,.612,0,1,.314);
    if(matte)box(C,X*span*.49,level-.087,at+.054,.098,.444,.566);
   }
   brick(col,0,level,at,span,.128,matte?.465:.319,8,1);
   box(A,0,level+.027,at+(matte?.227:.16),span,.061,.056);
   if(wing==='stack'||wing==='double')box(ink,0,level-.232,at+.111,span,.073,.289,3,1,-.18);
   if(wing==='whale')box(C,0,E+.18,1.982,1.967,.092,.331);
   box(q.brake?0xff401e:0x991025,0,level-.042,at+(matte?.241:.179),.826,.05,.034,4);
 }
 b.end();b.end();b.extra=0;
}
