import * as THREE from 'three';
import type {SetDressingAPI} from './set-dressing';
import type {Prop,Wall} from './types';

type Point=[number,number,number];
// Each horizontal ring specifies height, half-width, back, front and corner chamfer.
type Ring=[number,number,number,number,number];
const sides=[-1,1];
const road=-.02;

/** Flat panel normals and indexed UVs keep the bodywork in the static street batch. */
function shell(rings:Ring[]){
 const pos:number[]=[],uv:number[]=[],index:number[]=[];
 const face=(points:Point[])=>{
  const n=pos.length/3;
  points.forEach(([x,y,z])=>{pos.push(x,y,z);uv.push(x+z,y+z)});
  for(let i=1;i<points.length-1;i++)index.push(n,n+i,n+i+1);
 };
 let last:Point[]=[];
 for(const [y,w,b,f,c] of rings){
  const ring:Point[]=[[-w+c,y,f],[w-c,y,f],[w,y,f-c],[w,y,b+c],
   [w-c,y,b],[-w+c,y,b],[-w,y,b+c],[-w,y,f-c]];
  if(!last.length)face([...ring].reverse());
  else for(let i=0;i<8;i++){const j=(i+1)%8;face([last[i],last[j],ring[j],ring[i]])}
  last=ring;
 }
 face(last);
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}

/** All panels, glass, axles and trim use one orientation, including the rear of the car. */
function frame(api:SetDressingAPI,p:Prop,y0:number){
 const yaw=p.rotation??0,c=Math.cos(yaw),s=Math.sin(yaw);
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
  api.addGeometry(g,m,p.x+x*c+z*s,y0+y,p.z+z*c-x*s,0,yaw);
 };
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,rx=0,rz=0)=>
  add(new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz),m,x,y,z);
 const strut=(a:Point,b:Point,r:number,m:THREE.Material,n=6)=>{
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
  const mid=start.clone().lerp(end,.5),axis=end.sub(start);
  const g=new THREE.CylinderGeometry(r,r,axis.length(),n,1,true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
  add(g,m,mid.x,mid.y,mid.z);
 };
 const sign=(text:string,x:number,y:number,z:number,w:number,h:number,angle=0,fg='#edf4da',bg='#122735')=>
  api.sign(text,p.x+x*c+z*s,y+y0,p.z+z*c-x*s,w,h,angle+yaw,fg,bg);
 return {add,box,strut,sign};
}

/** The reflective windows share one surface. A simple sky and window pattern
 * follows the viewing angle without capturing the scene in a second pass. */
function smokedGlass(){
 const m=new THREE.MeshBasicMaterial({color:0x122431,side:THREE.DoubleSide});
 m.onBeforeCompile=shader=>{
  const varying='varying vec3 paneNormal; varying vec3 panePosition;\n';
  shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panePosition=(modelMatrix*vec4(position,1.)).xyz;
   paneNormal=mat3(modelMatrix)*normal;
  `);
  shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(cameraPosition-panePosition);
   vec3 n=normalize(paneNormal);
   vec3 refl=reflect(-eye,n);
   float graze=1.-abs(dot(n,eye));
   float azimuth=(refl.x+refl.z*.66)*5.5;
   float roofs=.34+.17*sin(floor(azimuth)*7.);
   float sky=smoothstep(roofs-.04,roofs+.01,refl.y);
   vec2 pane=fract(vec2(azimuth*2.,refl.y*14.));
   float window=(1.-sky)*smoothstep(.19,.28,pane.x)*(1.-smoothstep(.85,.96,pane.x))
    *smoothstep(.3,.48,pane.y)*(1.-smoothstep(.67,.8,pane.y));
   outgoingLight+=vec3(.049,.103,.155)*(.77*sky+graze*graze)
    +vec3(.104,.154,.151)*window*smoothstep(-.04,.14,refl.y);
   #include <opaque_fragment>
  `);
 };
 m.customProgramCacheKey=()=> 'vesper-smoked-glass';
 return m;
}

function patrolCar(api:SetDressingAPI,p:Prop){
 const {add,box,strut,sign}=frame(api,p,road);
 const paint=api.mat(0x254556),edge=api.mat(0x537487),trim=api.mat(0x162331),rubber=api.mat(0x10151c);
 const alloy=api.mat(0xa6b8bf),pale=api.mat(0xc3c8bd),brass=api.mat(0xe4aa51),glass=smokedGlass();
 const beam=api.basic(0xffecc1),amber=api.basic(0xff912e),red=api.basic(0xde4852),ice=api.basic(0x77dfff);
 // Undertray, recessed wheel wells, fenders and a rolled shoulder under the beltline.
 add(shell([[.165,.66,-1.69,1.64,.12],[.32,.81,-1.8,1.79,.16],[.73,.81,-1.79,1.76,.11]]),trim);
 add(shell([[.645,.914,-1.81,1.79,.13],[.735,.954,-1.797,1.78,.11],
  [.853,.908,-1.702,1.618,.14],[.884,.832,-1.48,1.04,.105]]),paint);
 add(shell([[.867,.821,-1.39,.909,.089],[.911,.817,-1.316,.852,.086],
  [1.328,.675,-.936,.326,.081],[1.347,.651,-.89,.286,.07]]),glass);
 add(shell([[1.32,.695,-.955,.343,.066],[1.377,.65,-.917,.312,.106],[1.4,.554,-.828,.219,.104]]),paint);
 // Hood pressing and radiator intake.
 add(shell([[.784,.63,.83,1.735,.065],[.87,.573,.83,1.553,.074],[.894,.48,.83,1.19,.07]]),edge);
 box(0,.438,1.703,1.785,.416,.21,paint);
 box(0,.294,1.779,1.81,.119,.099,trim);
 box(0,.368,1.822,1.713,.033,.039,alloy);
 box(0,.59,1.817,.891,.262,.064,rubber);
 for(let i=0;i<5;i++)box(0,.487+i*.049,1.855,.852,.012,.014,i===4?alloy:edge);
 box(0,.6,1.878,.102,.102,.03,brass,0,Math.PI/4);
 sign('VP  049',0,.323,1.861,.376,.111);
 box(0,.454,-1.7,1.841,.421,.206,paint);
 box(0,.299,-1.796,1.866,.104,.09,trim);
 box(0,.606,-1.825,1.651,.131,.054,rubber);
 sign('VP  049',0,.477,-1.813,.38,.106,Math.PI);
 box(0,.768,-1.759,1.44,.032,.048,alloy);
 for(const side of sides){
  // Paired recessed lenses and amber indicators.
  box(side*.656,.587,1.812,.397,.199,.084,trim);
  for(const off of [-.082,.082]){
   const x=side*(.656+off);
   add(new THREE.CylinderGeometry(.075,.075,.05,12).rotateX(Math.PI/2),alloy,x,.593,1.853);
   add(new THREE.CylinderGeometry(.057,.061,.018,12).rotateX(Math.PI/2),beam,x,.593,1.88);
  }
  box(side*.665,.459,1.83,.24,.029,.045,amber);
  box(side*.585,.61,-1.852,.432,.056,.022,red);
  box(side*.305,.61,-1.852,.086,.055,.022,pale);
  box(side*.88,.472,0,.095,.493,1.538,pale);
  box(side*.9,.281,0,.085,.109,1.55,paint);
  box(side*.924,.617,0,.019,.058,1.509,brass);
  box(side*.935,.47,-.177,.016,.449,.018,trim);
  box(side*.925,.77,0,.035,.032,3.396,brass);
  box(side*.94,.34,1.53,.036,.041,.201,amber);
  for(const z of [-.609,-.039])box(side*.951,.673,z,.038,.03,.152,alloy);
  sign('VESPER PD',side*.943,.49,.263,.645,.158,side*Math.PI/2,'#192e39','#c7cdbc');
  // A, B and C pillars follow the slope of the windscreen and rear window.
  for(const [bottom,top,r] of [[.806,.306,.042],[-.182,-.22,.041],[-1.28,-.919,.064]]){
   strut([side*.81,.886,bottom],[side*.685,1.354,top],r,trim);
  }
  strut([side*.808,.89,-1.293],[side*.808,.89,.837],.019,alloy);
  strut([side*.771,.95,.56],[side*.962,.988,.53],.028,trim);
  box(side*.969,1.003,.541,.145,.081,.157,paint);
  box(side*.969,1.007,.461,.117,.058,.018,alloy);
  strut([side*.585,.846,1.646],[side*.648,.889,.903],.016,alloy);
  strut([side*.62,.926,.849],[side*.139,.966,.79],.012,trim);
  // Wheels are inset at the sides with a dark return behind the curved lip.
  for(const end of sides){
   const z=end*1.126;
   box(side*.865,.461,end*1.616,.121,.407,.275,paint);
   add(new THREE.TorusGeometry(.374,.046,4,12,Math.PI).rotateY(Math.PI/2),paint,side*.901,.339,z);
   // The tyre carries the sidewall. Inset hub rings only need their outer face.
   add(new THREE.CylinderGeometry(.345,.345,.231,20).rotateZ(Math.PI/2),rubber,side*.867,.345,z);
   const disk=(r:number,x:number,m:THREE.Material,n=14)=>
    add(new THREE.CircleGeometry(r,n).rotateY(side*Math.PI/2),m,side*x,.345,z);
   disk(.235,.989,alloy);disk(.19,.995,trim);
   for(let i=0;i<5;i++){
    const a=2*Math.PI*i/5;
    box(side*1.002,.345+.115*Math.cos(a),z+.115*Math.sin(a),.017,.165,.053,alloy,a);
   }
   disk(.078,1.014,edge,10);disk(.041,1.017,alloy,8);
  }
  box(side*.35,1.426,-.23,.136,.065,.114,trim);
  box(side*.303,1.497,-.23,.47,.088,.153,side>0?red:ice);
  for(let i=0;i<4;i++)box(side*(.12+i*.108),1.502,-.23,.018,.078,.164,alloy);
 }
 box(0,1.461,-.23,1.114,.035,.193,trim);
 box(0,1.497,-.23,.154,.086,.153,pale);
 box(0,1.55,-.23,1.09,.02,.162,edge);
 strut([.343,.878,-1.56],[.353,1.594,-1.675],.009,trim);
}

// An open sample carrier and an abandoned safety cone mark the interrupted transfer.
// Both are below knee height except for the cone and the hinged lid.
function sampleCase(api:SetDressingAPI,p:Prop){
 const lab=p.z<-20;
 const {add,box,strut,sign}=frame(api,p,lab?.035:road);
 const orange=api.mat(0xe27132),stripe=api.mat(0xffecc8),alloy=api.mat(0x9ca8a9);
 const rubber=api.mat(0x111c24),frameMetal=api.mat(0x344653),foam=api.mat(0x242f31);
 const shellPaint=lab?frameMetal:orange,liquid=api.mat(0x65aca1,0x0b4138);
 add(shell([[0,.476,-.276,.276,.055],[.176,.499,-.287,.287,.045],[.226,.492,-.278,.278,.047]]),shellPaint);
 add(shell([[.201,.507,-.296,.296,.057],[.235,.506,-.296,.296,.057]]),rubber);
 box(0,.239,0,.91,.018,.506,foam);
 for(const side of sides){
  box(side*.442,.107,0,.066,.213,.478,frameMetal);
  for(const z of [-.282,.282]){
   box(side*.411,.121,z,.073,.24,.046,rubber);
   box(side*.282,.163,z,.085,.131,.05,frameMetal);
   box(side*.282,.173,z,.065,.046,.069,alloy);
  }
  box(side*.124,.119,.327,.036,.048,.118,rubber);
  box(side*.144,.315,-.274,.053,.166,.064,frameMetal);
 }
 box(0,.118,.377,.28,.046,.044,rubber);
 // Tapered canisters in foam slots, metal collars and a striped field label.
 for(let i=0;i<5;i++){
  const x=-.337+i*.168;
  box(x,.246,0,.139,.029,.435,rubber);
  if(i===1)continue;
  for(const [z,r,len,mat] of [[0,.057,.342,liquid],[-.177,.062,.047,alloy],[.169,.059,.044,alloy],
   [.086,.059,.077,stripe],[-.088,.059,.022,orange]] as const)
   add(new THREE.CylinderGeometry(r,r,len,8,1,mat!==alloy).rotateX(Math.PI/2),mat,x,.284,z);
 }
 const tilt=-.36;
 box(0,.489,-.373,.99,.531,.079,shellPaint,tilt);
 box(0,.501,-.334,.922,.462,.035,rubber,tilt);
 for(let i=0;i<7;i++)box(-.377+i*.126,.503,-.314,.079,.376,.029,frameMetal,tilt);
 box(0,.527,-.292,.647,.17,.047,rubber,tilt);
 sign(lab?'LAZARUS  04':'HELIX  091',0,.523,-.232,.57,.136,0,'#e1e9d8','#152930');
 // A single displaced vial, with the cap still attached.
 for(const [x,r,len,m] of [[0,.052,.321,liquid],[-.173,.058,.046,alloy],[.168,.057,.042,alloy],[.043,.055,.07,stripe]] as const)
  add(new THREE.CylinderGeometry(r,r,len,8,1,m!==alloy).rotateZ(Math.PI/2),m,x-.32,.058,.613);
 if(!lab){
  const x=.791,z=.315;
  box(x,.028,z,.392,.056,.392,rubber);
  const radius=(y:number)=>.166-.195*y;
  for(const [a,b,m] of [[.055,.248,orange],[.248,.327,stripe],[.327,.415,orange],[.415,.501,stripe],[.501,.61,orange]] as const)
   add(new THREE.CylinderGeometry(radius(b),radius(a),b-a,12,1,b<.61),m,x,(a+b)/2,z);
  add(new THREE.CylinderGeometry(.032,.032,.016,10),rubber,x,.611,z);
 }
 strut([-.4,.235,-.198],[-.403,.497,-.27],.012,alloy);
}

function drain(api:SetDressingAPI,p:Prop){
 const {box,add}=frame(api,p,road);
 const iron=api.mat(0x43555a),edge=api.mat(0x788782),black=api.mat(0x0c171c);
 box(0,.005,0,1.61,.01,.632,black);
 for(const side of sides){
  box(0,.014,side*.286,1.61,.02,.057,iron);
  box(side*.77,.014,0,.074,.02,.538,iron);
  for(const end of sides)add(new THREE.CylinderGeometry(.019,.019,.01,6),edge,side*.768,.026,end*.247);
 }
 for(let i=-8;i<=8;i++)box(i*.084,.013,0,.036,.016,.539,iron);
 box(0,.015,0,1.52,.018,.036,iron);
}

function fragments(api:SetDressingAPI,p:Prop){
 const colors=[api.mat(0x7d817c),api.mat(0x616d71),api.mat(0x55585a),api.mat(0x914f3e)];
 for(let i=0;i<17;i++){
  const t=i+Math.abs(p.z),r=.037+.15*Math.pow(.5+.5*Math.sin(61*t),2);
  const x=p.x+Math.sin(11*t)*.46,z=p.z+Math.cos(38*t)*.96;
  const g=new THREE.OctahedronGeometry(1,0);
  g.setIndex(Array.from({length:g.attributes.position.count},(_,n)=>n));
  g.rotateX(.23*t).rotateZ(.27*t).scale(r,.49*r,1.36*r).rotateY(t*4.8);g.computeBoundingBox();
  api.addGeometry(g,colors[i%4],x,(Math.abs(x)>10.5?.15:road)-g.boundingBox!.min.y,z);
 }
}

/** Reinforce the wooden freight containers without changing their collision shape. */
export function dressFreight(api:SetDressingAPI,w:Wall){
 const wood=api.mat(0x957957),steel=api.mat(0x45535b),zinc=api.mat(0x99a3a2);
 const {x,z,h}=w,dx=w.w/2,dz=w.d/2;
 for(const side of sides){
  for(const y of [.054,h-.074]){
   api.box(x,y,z+side*dz,w.w,.115,.052,wood);
   api.box(x+side*dx,y,z,.052,.115,w.d,wood);
  }
  for(const end of sides){
   const sx=x+side*(dx-.08),sz=z+end*(dz-.049);
   api.box(sx,h/2,sz,.178,h+.017,.144,steel);
   api.box(sx,h-.15,sz+end*.08,.077,.055,.022,zinc);
  }
  const span=w.w-.34,rise=h-.247;
  api.addGeometry(new THREE.BoxGeometry(Math.hypot(span,rise),.096,.039),wood,x,h/2,z+side*(dz+.014),0,0,side*Math.atan2(rise,span));
  api.box(x+side*(dx-.135),h+.009,z,.09,.028,w.d,steel);
 }
 api.sign('AXIOM  091',x-.22*w.w,.69*h,z+dz+.046,.579,.191,0,'#282e33','#e7ce9a');
}

export function buildStreetProp(api:SetDressingAPI,p:Prop){
 switch(p.kind){
  case 'car':patrolCar(api,p);break;
  case 'sample-case':sampleCase(api,p);break;
  case 'drain':drain(api,p);break;
  case 'rubble':fragments(api,p);break;
  default:return false;
 }
 return true;
}

/** One shared strip of road paint, rubber marks and contact shadows. Paint is
 * authored in metres, then weathered once at load time. No per-frame canvas work. */
export function paintStreet(api:SetDressingAPI,walls:Wall[],props:Prop[]){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const g=canvas.getContext('2d')!;
 g.scale(1024/21,1024/24);g.translate(10.5,20);
 // Longitudinal seams, a single broken centre line and a pedestrian crossing at the gate.
 g.fillStyle='rgba(12,21,26,.36)';
 for(const x of [-9.9,-4.9,4.9,9.9])g.fillRect(x,-20,.037,24);
 g.fillStyle='rgba(232,185,99,.85)';
 for(let z=1.6;z>-13.8;z-=2.55)g.fillRect(-.073,z,.146,1.31);
 for(const side of sides){
  g.fillRect(side*9.97-.04,-19.8,.08,23.5);
  g.fillStyle='rgba(207,219,207,.5)';
  for(const z of [-17.2,-12.1,-7.91,-2.62,2.4]){
   g.fillRect(side*8.46-1.28,z,2.56,.071);
   g.fillRect(side*7.23-.05,z-.19,.1,.45);
  }
  g.fillStyle='rgba(232,185,99,.85)';
 }
 g.fillStyle='rgba(223,226,204,.68)';
 for(let i=-5;i<=5;i++)g.fillRect(i*.707-.177,-16.95,.354,1.67);
 g.fillRect(-3.55,-14.5,7.1,.145);
 // Painted headlight spill and a cool threshold under the laboratory awning.
 const pool=(x:number,z:number,w:number,d:number,tint:string)=>{
  g.save();g.translate(x,z);g.scale(w,d);
  const a=g.createRadialGradient(0,0,.02,0,0,1);
  a.addColorStop(0,tint);a.addColorStop(1,'rgba(95,124,122,0)');
  g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
 };
 pool(0,-19.34,3.8,2.52,'rgba(97,215,193,.47)');
 for(const side of sides)pool(-6.87+side*.66,-7.03,.674,1.73,'rgba(244,215,146,.37)');
 // Braking tracks turn into the west bay.
 for(const side of sides){
  for(let i=0;i<4;i++){
   const off=side*.855+i*.047;
   g.beginPath();g.moveTo(-2.87+off,3.8);g.bezierCurveTo(-3.25+off,-1.23,-6.78+off,-3.74,-6.92+off,-9.6);
   g.lineWidth=.041;g.strokeStyle='rgba(8,17,25,.32)';g.stroke();
  }
 }
 let seed=903;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 g.globalCompositeOperation='destination-out';
 g.fillStyle='rgba(0,0,0,.68)';
 for(let i=0;i<12500;i++)g.fillRect(random()*21-10.5,random()*24-20,random()*.23,.017+random()*.054);
 g.globalCompositeOperation='source-over';
 const shadow=(x:number,z:number,w:number,d:number,angle=0)=>{
  g.save();g.translate(x,z);g.rotate(-angle);g.scale(w,d);
  const a=g.createRadialGradient(0,0,.1,0,0,.76);
  a.addColorStop(0,'rgba(4,11,18,.96)');a.addColorStop(.57,'rgba(4,11,18,.88)');a.addColorStop(1,'rgba(4,11,18,0)');
  g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
 };
 for(const wall of walls)if(wall.z>-20&&wall.z<4&&wall.material==='crate')shadow(wall.x,wall.z,wall.w+.44,wall.d+.48);
 for(const p of props)if(p.z>-20&&p.z<4){
  if(p.kind==='car')shadow(p.x,p.z,2.12,3.83,p.rotation);
  if(p.kind==='sample-case'){shadow(p.x,p.z,1.175,.93,p.rotation);shadow(p.x+.71,p.z+.46,.43,.45)}
 }
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 api.addGeometry(new THREE.PlaneGeometry(21,24),mat,0,road+.002,-8,-Math.PI/2);
}

/** Keep all four corners of the actual damage area readable through the spill. */
export function spillTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const g=canvas.getContext('2d')!;
 g.fillStyle='#498878';g.fillRect(0,0,256,256);
 for(let i=0;i<12;i++){
  const x=125+Math.sin(i*3.1)*63,y=119+Math.cos(i*13.4)*77;
  const pool=g.createRadialGradient(x,y,0,x,y,86);
  pool.addColorStop(0,'#b9ec74');pool.addColorStop(.81,'#7fc988aa');pool.addColorStop(1,'#30765600');
  g.fillStyle=pool;g.fillRect(0,0,256,256);
 }
 for(let i=0;i<115;i++){
  const x=122+Math.sin(i*21.56)*110,y=121+Math.cos(i*19.25)*110;
  g.beginPath();g.ellipse(x,y,1+i%8,.8+i%6,0,0,2*Math.PI);
  g.lineWidth=1.3;g.strokeStyle=i%2?'#defc95b5':'#33997497';g.stroke();
 }
 g.strokeStyle='#c9e885';g.lineWidth=2;g.strokeRect(4,4,248,248);
 for(let i=0;i<4;i++){
  g.fillStyle='#18342d';g.fillRect(0,0,256,9);g.fillStyle='#efff99';
  for(let x=0;x<256;x+=22){
   g.beginPath();g.moveTo(x,0);g.lineTo(x+10,0);g.lineTo(x+17,9);g.lineTo(x+7,9);g.fill();
  }
  g.translate(256,0);g.rotate(Math.PI/2);
 }
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;return t;
}
