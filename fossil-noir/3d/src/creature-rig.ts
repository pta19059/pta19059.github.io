import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {EnemyKind} from './types';

type Point=[number,number,number];
type Surface=(color:number,emissive?:number)=>THREE.Material;
type Leg={hip:THREE.Group;knee:THREE.Group;hock:THREE.Group;foot:THREE.Group;side:number;upper:number;lower:number;metatarsal:number;anchor:THREE.Vector2;swingStart:THREE.Vector2;worldFoot:THREE.Vector2;height:number;previous:number;initialized:boolean};
type Hold={shoulder:THREE.Quaternion;elbow:THREE.Quaternion;rest:THREE.Quaternion;rifle?:THREE.Group;aim?:THREE.Quaternion};
type Arm={upper:THREE.Group;lower:THREE.Group;side:number;hold?:Hold};
export type CreatureFrame={x:number;z:number;heading:number;speed:number;attack:number;hurt:number;alive:boolean;time:number;dt:number};
export interface CreatureRig {
 root:THREE.Group;kind:EnemyKind;mount:boolean;
 /** Articulation is retained on the rig, with no per-frame geometry allocation. */
 model:THREE.Group;pelvis:THREE.Group;chest:THREE.Group;neck:THREE.Group;head:THREE.Group;jaw:THREE.Group;legs:Leg[];arms:Arm[];tail:THREE.Group[];
 distance:number;heading:number;previousX:number;previousZ:number;previousTime:number;previousAlive:boolean;initialized:boolean;walkStarted:boolean;motion:number;death:number;attackPose:number;turn:number;hipHeight:number;stride:number;
}
const TAU=Math.PI*2;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const damp=(a:number,b:number,rate:number,dt:number)=>a+(b-a)*(1-Math.exp(-rate*dt));
const angleDelta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const ikGround=new THREE.Vector2(),relaxed=new THREE.Quaternion();
const downRifle=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
const ikDown=new THREE.Vector3(0,-1,0),ikForward=new THREE.Vector3(0,0,-1),ikPitchAxis=new THREE.Vector3(1,0,0);
const ikTarget=new THREE.Vector3(),ikDirection=new THREE.Vector3(),ikPole=new THREE.Vector3(),ikKnee=new THREE.Vector3(),ikLower=new THREE.Vector3(),ikMeta=new THREE.Vector3();
const ikPelvisInverse=new THREE.Quaternion(),ikUpperRotation=new THREE.Quaternion(),ikLowerRotation=new THREE.Quaternion(),ikMetaRotation=new THREE.Quaternion(),ikFootRotation=new THREE.Quaternion(),ikTempRotation=new THREE.Quaternion();

/** Bake all rigid details that share a joint/material into one draw call. */
function batchJoint(group:THREE.Group,compact:boolean){
 for(const child of [...group.children])if(child instanceof THREE.Group)batchJoint(child,compact);
 const batches=new Map<THREE.Material,THREE.Mesh[]>();
 for(const child of [...group.children])if(child instanceof THREE.Mesh&&!Array.isArray(child.material)){
  const meshes=batches.get(child.material)??[];meshes.push(child);batches.set(child.material,meshes);
 }
 for(const [material,meshes]of batches){
  if(meshes.length<2)continue;
  // Mobile primitives already share vertices around every ring and joint.
  // Keep the index across merges so each unique vertex only needs skinning once.
  const indexed=compact&&meshes.every(m=>m.geometry.index!==null);
  const geometries=meshes.map(mesh=>{mesh.updateMatrix();const copy=mesh.geometry.clone().applyMatrix4(mesh.matrix);if(indexed||!copy.index)return copy;const flat=copy.toNonIndexed();copy.dispose();return flat});
  const geometry=mergeGeometries(geometries,false);
  if(geometry){for(const mesh of meshes){group.remove(mesh);mesh.geometry.dispose()}group.add(new THREE.Mesh(geometry,material))}
  for(const g of geometries)g.dispose();
 }
}

export function buildCreatureRig(kind:EnemyKind,mount:boolean,material:Surface,compact=false):CreatureRig {
 const root=new THREE.Group(),model=new THREE.Group(),pelvis=new THREE.Group(),chest=new THREE.Group(),neck=new THREE.Group(),head=new THREE.Group(),jaw=new THREE.Group();
 root.add(model);model.add(pelvis);pelvis.add(chest);chest.add(neck);neck.add(head);head.add(jaw);
 const rig:CreatureRig={root,model,pelvis,chest,neck,head,jaw,legs:[],arms:[],tail:[],kind,mount,distance:0,heading:0,previousX:0,previousZ:0,previousTime:0,previousAlive:true,initialized:false,walkStarted:false,motion:0,death:0,attackPose:0,turn:0,hipHeight:kind==='raptor'?1.02:1.025,stride:kind==='raptor'?1.65:kind==='brute'?1.3:1.24};
 root.name=`creature-${kind}${mount?'-strider':''}`;model.name='creature-model';pelvis.name='pelvis';chest.name='chest';neck.name='neck';head.name='head';jaw.name='jaw';
 root.scale.setScalar(mount?1.45:kind==='brute'?1.47:kind==='soldier'?.96:1);
 pelvis.position.y=rig.hipHeight;
 const mesh=(parent:THREE.Group,geometry:THREE.BufferGeometry,color:number,pos:Point=[0,0,0],emissive=0)=>{
  const m=new THREE.Mesh(geometry,material(color,emissive));m.position.set(...pos);parent.add(m);return m;
 };
 const box=(p:THREE.Group,pos:Point,size:Point,color:number,emissive=0)=>{
  if(compact)return mesh(p,new THREE.BoxGeometry(...size),color,pos,emissive);
  // Small chamfers catch directional light on equipment instead of a cube edge.
  const [w,h,d]=size,r=Math.min(.025,w*.17,h*.17,d*.17),shape=new THREE.Shape();
  shape.moveTo(-w/2+r,-h/2+r);shape.lineTo(w/2-r,-h/2+r);shape.lineTo(w/2-r,h/2-r);shape.lineTo(-w/2+r,h/2-r);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:d-r*2,steps:1,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:1,curveSegments:1});
  geometry.translate(0,0,-(d-r*2)/2);
  const posAttr=geometry.getAttribute('position'),normals=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv');
  for(let i=0;i<posAttr.count;i++){const nx=Math.abs(normals.getX(i)),ny=Math.abs(normals.getY(i)),nz=Math.abs(normals.getZ(i));uv.setXY(i,nx>nz&&nx>ny?posAttr.getZ(i)/d+.5:posAttr.getX(i)/w+.5,ny>nz&&ny>nx?posAttr.getZ(i)/d+.5:posAttr.getY(i)/h+.5)}
  return mesh(p,geometry,color,pos,emissive);
 };
 const oval=(p:THREE.Group,pos:Point,size:Point,color:number)=>{const m=mesh(p,new THREE.SphereGeometry(1,compact?(size[0]>.15?10:7):14,compact?(size[0]>.15?6:4):9),color,pos);m.scale.set(...size);return m};
 const segment=(p:THREE.Group,a:Point,b:Point,r1:number,r2:number,color:number,sides=12)=>{
  if(compact)sides=Math.min(6,sides);
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.sub(start),length=delta.length();
  const geometry=new THREE.CylinderGeometry(r2,r1,length,sides,sides>=10?3:1),positions=geometry.getAttribute('position');
  if(sides>=10){for(let i=0;i<positions.count;i++){const t=clamp((positions.getY(i)+length/2)/Math.max(.001,length),0,1),swell=1+Math.sin(t*Math.PI)*.085;positions.setXYZ(i,positions.getX(i)*swell,positions.getY(i),positions.getZ(i)*swell)}geometry.computeVertexNormals();}
  const m=mesh(p,geometry,color);
  m.position.copy(start).addScaledVector(delta,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;
 };
 const cone=(p:THREE.Group,pos:Point,radius:number,length:number,color:number,rx=0,rz=0)=>{const m=mesh(p,new THREE.ConeGeometry(radius,length,compact?5:8),color,pos);m.rotation.set(rx,0,rz);return m};
 const curved=(p:THREE.Group,points:Point[],radius:number,color:number,taper=true,steps=7)=>{
  if(compact)steps=Math.min(4,steps);
  const curve=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point))),frames=curve.computeFrenetFrames(steps,false),positions:number[]=[],uv:number[]=[],indices:number[]=[],sides=compact?4:8;
  for(let i=0;i<=steps;i++){
   const center=curve.getPointAt(i/steps),r=radius*(taper?Math.max(.018,1-i/steps):1);
   for(let side=0;side<=sides;side++){const a=side*TAU/sides,vertex=center.clone().addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r);positions.push(vertex.x,vertex.y,vertex.z);uv.push(side/sides,i/steps)}
  }
  for(let i=0;i<steps;i++)for(let side=0;side<sides;side++){const a=i*(sides+1)+side,b=a+sides+1;indices.push(a,b,a+1,a+1,b,b+1)}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return mesh(p,geometry,color);
 };
 const joint=(parent:THREE.Group,pos:Point)=>{const group=new THREE.Group();group.position.set(...pos);parent.add(group);return group};
 // Connected sixteen-sided profiles form a coherent skull, throat and foot silhouette.
 const profile=(p:THREE.Group,rings:{z:number;y:number;x:number;h:number}[],color:number)=>{
  const positions:number[]=[],uv:number[]=[],indices:number[]=[],sides=compact?(p===head?16:10):16;
  for(let j=0;j<rings.length;j++)for(let i=0;i<sides;i++){const a=i*TAU/sides,r=rings[j];
   const sy=Math.sin(a),cx=Math.cos(a);
   // A broad, nearly flat palate and raised nasal arch, with defined cheek planes.
   const skull=p===head||p===jaw;
   const lateral=skull?Math.sign(cx)*Math.pow(Math.abs(cx),.78):cx;
   const height=skull?Math.sign(sy)*Math.pow(Math.abs(sy),sy<0?.58:.89):sy;
   positions.push(lateral*r.x,r.y+height*r.h,r.z);uv.push(i/sides,j/(rings.length-1))}
  const forward=rings.at(-1)!.z>rings[0].z;
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides,c=a+sides,d=b+sides;if(forward)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d)}
  for(let i=1;i<sides-1;i++){const o=(rings.length-1)*sides;if(forward)indices.push(0,i+1,i,o,o+i,o+i+1);else indices.push(0,i,i+1,o,o+i+1,o+i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(p,g,color);
 };
 const torso=(p:THREE.Group,width:number,color:number)=>{
  const rings=[{y:.005,w:width*.71,d:.175},{y:.12,w:width*.69,d:.181},{y:.24,w:width*.75,d:.196},{y:.37,w:width*.92,d:.223},{y:.49,w:width,d:.243},{y:.59,w:width*.96,d:.219},{y:.67,w:width*.64,d:.158},{y:.72,w:.114,d:.105}],positions:number[]=[],uv:number[]=[],indices:number[]=[],sides=compact?10:20;
  for(let j=0;j<rings.length;j++)for(let i=0;i<=sides;i++){
   const a=i*TAU/sides,ring=rings[j],x=Math.cos(a)*ring.w,front=Math.max(0,-Math.sin(a));
   const pec=Math.exp(-Math.pow((ring.y-.48)/.12,2))*.026,sternum=Math.exp(-Math.pow(x/.039,2))*.022;
   positions.push(x,ring.y,.025+Math.sin(a)*ring.d-front*(pec-sternum));uv.push(i/sides,j/(rings.length-1));
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){const a=j*(sides+1)+i,b=a+sides+1;indices.push(a,b,a+1,a+1,b,b+1);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return mesh(p,geometry,color);
 };

 const dinosaur=kind==='raptor',soldier=kind==='soldier',brute=kind==='brute';
 const skin=dinosaur?(mount?0x958252:0x60794b):soldier?0xa18c70:brute?0x9a6f64:0x86965e;
 const belly=dinosaur?(mount?0xc4ae73:0x9baf74):skin;
 const armor=soldier?0x496276:brute?0x7b383d:0x4e5d43;
 const dark=dinosaur?(mount?0x514333:0x403d2c):soldier?0x202e39:brute?0x4b3029:0x44362f;
 const bone=dinosaur?0xc2ac85:soldier?0x80938e:0xddd0b4;
 if(dinosaur){
  // Horizontal ribcage, narrow chest and muscular pelvic mass; the skull is small relative to the body.
  profile(pelvis,[{z:.73,y:.145,x:.125,h:.124},{z:.55,y:.14,x:.222,h:.22},{z:.31,y:.112,x:.322,h:.301},{z:.05,y:.106,x:.329,h:.321},{z:-.21,y:.09,x:.278,h:.264},{z:-.4,y:.093,x:.20,h:.205}],skin);
  profile(chest,[{z:.045,y:.09,x:.248,h:.242},{z:-.19,y:.091,x:.28,h:.289},{z:-.39,y:.075,x:.27,h:.279},{z:-.54,y:.09,x:.202,h:.226},{z:-.665,y:.117,x:.144,h:.158}],skin);
  oval(chest,[0,-.035,-.24],[.235,.135,.45],belly);oval(pelvis,[0,-.015,.17],[.29,.17,.36],belly);
  neck.position.set(0,.13,-.5);
  profile(neck,[{z:.07,y:.06,x:.155,h:.16},{z:-.055,y:.11,x:.145,h:.15},{z:-.14,y:.22,x:.13,h:.125},{z:-.22,y:.3,x:.11,h:.105},{z:-.34,y:.31,x:.103,h:.1}],skin);
  curved(neck,[[0,-.07,.015],[0,.085,-.065],[0,.22,-.24],[0,.245,-.31]],.064,belly,false,6);
  head.position.set(0,.32,-.3);
  head.scale.set(1.16,1.16,.94);
  // Raised nuchal scutes follow the neck and taper into the shoulders.
  for(let i=0;i<5;i++){
   const t=i/4;
   cone(neck,[0,.246+.188*t,-.03-.24*t],.044-.014*t,.14-.054*t,dark,.72);
  }
  profile(head,[{z:.13,y:0,x:.14,h:.135},{z:.045,y:.022,x:.161,h:.143},{z:-.06,y:.035,x:.172,h:.15},{z:-.15,y:.022,x:.15,h:.121},{z:-.23,y:.015,x:.138,h:.113},{z:-.36,y:.003,x:.12,h:.103},{z:-.46,y:-.007,x:.104,h:.092},{z:-.535,y:-.007,x:.11,h:.09},{z:-.594,y:-.015,x:.096,h:.075},{z:-.63,y:-.037,x:.063,h:.047}],skin);
  oval(head,[0,-.092,-.325],[.115,.027,.30],0x592c28);
  oval(head,[0,-.088,-.138],[.126,.092,.147],0x462025);
  oval(jaw,[0,-.013,-.349],[.082,.031,.298],0x793d35);
  jaw.position.set(0,-.073,.08);
  profile(jaw,[{z:0,y:-.035,x:.115,h:.036},{z:-.24,y:-.061,x:.102,h:.035},{z:-.6,y:-.056,x:.071,h:.028},{z:-.69,y:-.049,x:.05,h:.025}],belly);
  for(const side of [-1,1]){
   const brow=oval(head,[side*.145,.102,-.095],[.059,.048,.155],skin);
   brow.rotation.z=side*.24;brow.rotation.x=-.25;
   curved(head,[[side*.14,.061,.041],[side*.184,.054,-.082],[side*.154,.044,-.185],[side*.124,.01,-.33]],.033,dark,true,6);
   curved(head,[[side*.135,.107,.041],[side*.159,.128,-.074],[side*.149,.09,-.212],[side*.099,.057,-.424]],.018,belly,true,7);
   curved(head,[[side*.13,-.062,-.142],[side*.103,-.078,-.32],[side*.072,-.07,-.575]],.016,0x793d35,false,6);
   oval(head,[side*.162,.055,-.135],[.025,.042,.059],dark);
   oval(head,[side*.176,.055,-.155],[.013,.018,.025],mount?0xffd99a:0xf6c57d);
   oval(head,[side*.187,.054,-.161],[.003,.018,.005],dark);
   oval(head,[side*.189,.063,-.165],[.002,.004,.004],0xfff4cc);
   oval(head,[side*.073,.042,-.557],[.023,.015,.03],dark);
   const nostril=oval(head,[side*.074,.001,-.603],[.021,.014,.014],0x211c19);
   nostril.rotation.z=side*.45;
   curved(head,[[side*.037,.063,-.543],[side*.044,.09,-.351],[side*.079,.103,-.24],[side*.144,.134,-.102]],.021,skin,true,6);
   curved(head,[[side*.093,.038,-.549],[side*.11,.064,-.34],[side*.147,.053,-.23]],.013,belly,false,5);
   oval(head,[side*.116,-.024,-.158],[.064,.099,.138],skin);
   curved(jaw,[[side*.096,-.052,-.05],[side*.095,-.085,-.31],[side*.058,-.072,-.63]],.011,skin,false,6);
   for(let i=0;i<9;i++){
    const z=-.205-i*.046,x=side*(.105-i*.004);
    cone(head,[x,-.101,z],.016,.046+(i%3)*.011,bone,Math.PI-.17);
    cone(jaw,[x*.93,-.018,z-.06],.013,.044,bone);
   }
   // Large haunches belong to the thigh joint, so their silhouette compresses with each step.
   const hip=joint(pelvis,[side*.238,0,.16]),knee=joint(hip,[0,-.5,0]),hock=joint(knee,[0,-.55,0]),foot=joint(hock,[0,-.28,0]);
   oval(hip,[0,-.145,0],[.185,.311,.244],skin);segment(hip,[0,-.05,0],[0,-.5,0],.15,.075,skin);
   oval(hip,[side*.045,-.25,-.073],[.125,.233,.148],skin);
   oval(knee,[0,-.015,0],[.094,.10,.098],skin);segment(knee,[0,-.02,0],[0,-.55,0],.088,.05,skin);
   oval(knee,[0,-.185,.01],[.071,.211,.085],skin);
   segment(hock,[0,0,0],[0,-.28,0],.046,.039,skin);
   oval(foot,[0,.035,-.08],[.107,.063,.139],belly);
   for(let toe=0;toe<=1;toe++){
    const tx=side*(toe*.063-.01);
    curved(foot,[[tx,.033,-.023],[tx*1.16,.035,-.105],[tx*1.35,.022,-.225]],.03,belly,false,5);
    oval(foot,[tx*1.16,.034,-.125],[.033,.024,.035],skin);
    curved(foot,[[tx*1.35,.023,-.22],[tx*1.48,.037,-.267],[tx*1.48,.014,-.304]],.028,bone,true,5);
   }
   // The inner second toe is held clear of the floor, with a hooked sickle claw.
   segment(foot,[-side*.08,.068,-.025],[-side*.104,.128,-.12],.031,.023,skin,5);
   curved(foot,[[-side*.104,.135,-.12],[-side*.106,.162,-.182],[-side*.105,.143,-.22],[-side*.105,.073,-.254]],.037,bone,true,8);
   rig.legs.push({hip,knee,hock,foot,side,upper:.5,lower:.55,metatarsal:.28,anchor:new THREE.Vector2(),swingStart:new THREE.Vector2(),worldFoot:new THREE.Vector2(),height:0,previous:0,initialized:false});
   const upper=joint(chest,[side*.23,.055,-.415]),lower=joint(upper,[0,-.22,0]);
   segment(upper,[0,0,0],[0,-.22,0],.061,.043,skin);segment(lower,[0,0,0],[0,-.21,0],.043,.033,belly);
   for(let i=-1;i<=1;i++){segment(lower,[i*.029,-.205,0],[i*.038,-.265,-.08],.016,.011,skin,5);segment(lower,[i*.038,-.265,-.08],[i*.04,-.29,-.11],.018,.001,bone,5)}
   rig.arms.push({upper,lower,side});
  }
  for(let i=0;i<10;i++){
   const z=-.42+i*.108,fall=Math.abs(z-.08);
   cone(pelvis,[0,.447-fall*fall*.54,z],.049,.126-fall*.09,dark,.76);
  }
  // Six overlapping tapered pieces give the counterbalance a curved silhouette.
  let parent=joint(pelvis,[0,.14,.62]);
  const lengths=[.35,.35,.34,.32,.29,.21],radii=[.164,.135,.109,.08,.052,.026,.004];
  for(let i=0;i<lengths.length;i++){
   rig.tail.push(parent);profile(parent,[{z:-.015,y:0,x:radii[i],h:radii[i]},{z:lengths[i]*.35,y:-.01,x:radii[i]*.91,h:radii[i]*.86},{z:lengths[i]*.72,y:-.018,x:radii[i+1]*1.2,h:radii[i+1]*1.1},{z:lengths[i],y:-.025,x:radii[i+1],h:radii[i+1]}],skin);
   curved(parent,[[0,-radii[i]*.62,0],[0,-.017-radii[i+1]*.7,lengths[i]*.6],[0,-.025-radii[i+1]*.6,lengths[i]]],radii[i]*.41,belly,true,5);
   parent=joint(parent,[0,-.025,lengths[i]]);
  }
  if(mount){
   box(pelvis,[0,.41,.08],[.51,.1,.53],0x41382c);box(pelvis,[0,.48,.3],[.52,.18,.085],0x64503d);
   for(const side of [-1,1]){box(pelvis,[side*.325,.12,.075],[.045,.45,.16],0x41382c);box(pelvis,[side*.385,-.085,.075],[.13,.045,.21],bone);segment(chest,[side*.12,.39,-.68],[side*.24,.3,-.1],.012,.012,0x41382c,5)}
  }
 }else{
  const width=brute?.46:.31,shoulder=brute?.51:.345;
  // Pelvis, abdominal cylinder and ribcage form separate masses, rather than a single inflated capsule.
  oval(pelvis,[0,.025,.04],[width*.88,.19,.225],soldier?dark:skin);
  torso(chest,width,soldier?dark:skin);
  segment(chest,[0,.58,0],[0,brute?.66:soldier?.68:.75,-.015],.12,.102,skin);neck.position.set(0,brute?.64:soldier?.65:.73,-.018);head.position.set(0,brute||soldier?.1:.14,0);
  oval(head,[0,.025,0],[.145,.19,.159],skin);oval(head,[0,-.092,-.025],[.123,.1,.13],skin);
  jaw.position.set(0,-.062,-.012);
  if(soldier){
   for(const side of [-1,1]){
    const breastplate=box(chest,[side*.135,.47,-.174],[.267,.35,.13],armor);breastplate.rotation.z=-side*.075;
    box(chest,[side*.165,.098,-.185],[.14,.19,.085],armor);
    box(pelvis,[side*.245,.015,-.185],[.13,.16,.1],dark);
   }
   for(let i=0;i<3;i++)box(chest,[0,.28-i*.065,-.206],[.32,.045,.065],armor);
   box(chest,[0,.44,-.266],[.065,.22,.046],bone);box(pelvis,[0,.015,-.03],[.59,.07,.39],dark);box(pelvis,[0,.025,-.23],[.082,.06,.024],bone);
   for(const side of [-1,1]){
    box(chest,[side*.255,.337,.012],[.074,.211,.356],dark);
    box(chest,[side*.267,.339,.02],[.077,.072,.317],armor);
   }
   box(chest,[0,.38,.258],[.31,.43,.17],dark);box(chest,[0,.48,.356],[.2,.24,.042],armor);
   oval(head,[0,.083,.026],[.18,.174,.187],armor);box(head,[0,.014,-.16],[.255,.065,.026],dark);
   box(head,[0,.054,-.171],[.257,.016,.025],bone);
   box(head,[0,.021,-.18],[.216,.024,.01],0xe5b66b,0x553713);
   box(head,[.073,.021,-.189],[.036,.029,.009],0xffd68a,0x594019);
   oval(head,[0,-.118,-.143],[.089,.045,.059],dark);
   for(const side of [-1,1]){
    oval(head,[side*.086,-.046,-.151],[.04,.052,.042],skin);
    segment(head,[side*.078,-.105,-.149],[side*.078,-.105,-.21],.03,.028,bone);oval(head,[side*.179,.03,.007],[.025,.072,.064],dark);
   }
   segment(head,[.15,.15,.034],[.15,.32,.034],.009,.007,dark,5);
   box(chest,[-.136,.51,-.268],[.052,.053,.012],0xf1c489);
   for(const side of [-1,1]){
    curved(chest,[[side*.11,.62,-.155],[side*.245,.635,-.115],[side*.33,.52,-.073]],.017,dark,false,5);
    box(chest,[side*.135,.57,-.252],[.11,.023,.023],bone);
    oval(head,[side*.143,-.018,-.133],[.02,.027,.012],0x80938e);
   }
  }else{
   // Asymmetric pectorals, rib arcs and a heavy implant distinguish the infected silhouettes.
   oval(chest,[width*.66,.38,-.139],[width*.31,.165,.082],armor);
   for(let i=0;i<4;i++)for(const side of [-1,1])curved(chest,[[side*.025,.49-i*.069,-.201],[side*(width*.37),.505-i*.067,-.219],[side*(width*.75-i*.018),.48-i*.064,-.164]],.0125,bone,false,5);
   curved(chest,[[0,.51,-.214],[0,.37,-.225],[0,.245,-.182]],.014,dark,false,5);
   for(const side of [-1,1]){
    curved(chest,[[0,.64,-.13],[side*.12,.64,-.176],[side*.31,.58,-.107]],.028,skin,false,6);
    for(let i=0;i<3;i++)oval(chest,[side*.071,.27-i*.083,-.145],[.061,.038,.035],skin);
    curved(chest,[[side*.11,.18,-.163],[side*.2,.29,-.173],[side*.24,.43,-.183]],.008,dark,false,7);
    for(let i=0;i<3;i++){const z=.195+i*.018;curved(chest,[[side*.18,.34,z],[side*.13,.46,z+.015],[side*.065,.61,z-.006]],.01,armor,false,5);}
   }
   box(chest,[width*.82,.43,.042],[.14,.26,.27],armor);box(chest,[.055,.47,.239],[.19,.3,.08],0x788375);
   for(let i=0;i<4;i++)box(chest,[.053,.58-i*.062,.287],[.15,.023,.02],i===0?0x79b597:dark,i===0?0x163526:0);
   oval(head,[-.053,.029,-.107],[.065,.054,.065],skin);oval(head,[.124,.043,-.043],[.034,.071,.047],armor);
   for(const side of [-1,1]){
    oval(head,[side*.073,.047,-.144],[.055,.041,.025],dark);
    oval(head,[side*.073,.086,-.13],[.074,.028,.047],skin);
    oval(head,[side*.08,-.006,-.135],[.051,.034,.031],skin);
    oval(head,[side*.071,.04,-.173],[.023,.017,.01],0xf2cf94);
    oval(head,[side*.07,.04,-.182],[.008,.013,.006],dark);
    oval(head,[side*.066,.046,-.186],[.0025,.003,.002],0xffefd0);
   }
   profile(head,[{z:-.118,y:.002,x:.035,h:.063},{z:-.183,y:-.003,x:.03,h:.046},{z:-.213,y:-.021,x:.026,h:.025}],skin);
   for(const side of [-1,1])oval(head,[side*.018,-.033,-.207],[.013,.007,.01],dark);
   oval(head,[0,-.069,-.142],[.073,.029,.027],dark);
   oval(jaw,[0,-.052,-.122],[.096,.045,.055],skin);
   for(const side of [-1,1])curved(head,[[side*.073,-.018,-.167],[side*.107,-.083,-.126],[side*.095,-.13,-.035]],.013,skin,false,6);
   for(let i=0;i<5;i++){cone(head,[(i-2)*.024,-.084,-.163],.011,.044,bone,Math.PI);cone(jaw,[(i-2)*.024,-.017,-.153],.011,.036,bone)}
   if(brute){oval(chest,[-.36,.56,.035],[.25,.22,.27],armor);for(let i=0;i<3;i++)cone(chest,[-.36+i*.093,.76,.05],.035,.17-i*.018,bone,0,-.15)}
   curved(chest,[[width*.72,.51,.17],[width*.4,.64,.24],[.08,.51,.292]],.023,0x788375,false,8);
   for(let i=0;i<3;i++)oval(chest,[-width*.77,.53-i*.05,-.048],[.06,.028,.065],skin);
   curved(head,[[.145,.071,.014],[.157,-.01,.025],[.138,-.105,.004]],.013,0x788375,false,6);
  }
  for(const side of [-1,1]){
   // The boot soles and hip height set the standing reach. A long shin here
   // forced the guard into a deep, permanent squat even when standing still.
   const thigh=soldier?.485:.52,shin=soldier?.5:.54;
   const hip=joint(pelvis,[side*(brute?.23:.176),-.025,.018]),knee=joint(hip,[0,-thigh,0]),hock=joint(knee,[0,-shin,0]),foot=joint(hock,[0,0,0]);
   oval(hip,[0,-.2,.01],[brute?.158:.119,.253,.13],soldier?dark:skin);segment(hip,[0,-.05,0],[0,-thigh,0],brute?.142:soldier?.12:.105,soldier?.09:.071,soldier?dark:skin);
   oval(knee,[0,-.008,-.032],soldier?[.113,.113,.113]:[.085,.085,.095],armor);
   segment(knee,[0,-.014,0],[0,-shin,0],soldier?.096:.08,soldier?.072:.052,soldier?dark:skin);
   if(soldier){
    // Overlapping kneecap, calf and boot cuff keep the silhouette connected at full flexion.
    box(hip,[0,-.205,-.105],[.173,.26,.061],armor);
    segment(hip,[0,-.282,0],[0,-.329,0],.123,.116,dark,8);
    oval(knee,[0,-.173,.022],[.104,.181,.107],dark);
    box(knee,[0,-.016,-.126],[.142,.129,.047],armor);
    box(knee,[0,-.202,-.081],[.13,.205,.048],armor);
    segment(knee,[0,-.325,0],[0,-shin,0],.098,.088,dark,8);
    segment(knee,[0,-.329,0],[0,-.357,0],.106,.102,armor,8);
    box(foot,[0,.027,-.081],[.184,.149,.335],dark);
    box(foot,[0,-.054,-.082],[.192,.046,.346],dark);
    box(foot,[0,.011,-.2],[.181,.097,.106],armor);
   }else{
    oval(knee,[0,-.15,.017],[brute?.082:.066,.155,.085],skin);
    profile(foot,[{z:.041,y:.029,x:brute?.082:.068,h:.071},{z:-.05,y:.03,x:brute?.103:.082,h:.07},{z:-.145,y:.017,x:brute?.114:.09,h:.052},{z:-.22,y:.009,x:brute?.088:.07,h:.038}],skin);
    for(let toe=-1;toe<=1;toe++){
     curved(foot,[[toe*.045,.022,-.137],[toe*.053,.018,-.196],[toe*.053,.012,-.224]],.025,skin,false,4);
     curved(foot,[[toe*.053,.012,-.216],[toe*.059,.024,-.258],[toe*.062,-.01,-.286]],.023,bone,true,5);
    }
   }
   rig.legs.push({hip,knee,hock,foot,side,upper:thigh,lower:shin,metatarsal:0,anchor:new THREE.Vector2(),swingStart:new THREE.Vector2(),worldFoot:new THREE.Vector2(),height:0,previous:0,initialized:false});
   const upper=joint(chest,[side*shoulder,.56,.015]),lower=joint(upper,[0,-.34,0]);
   const bulky=!soldier&&side<0;
   oval(upper,[0,-.075,0],[bulky?.17:.12,.16,.14],soldier?(side<0?0x8b555b:armor):skin);segment(upper,[0,-.06,0],[0,-.34,0],bulky?.137:.105,.073,soldier?dark:skin);
   segment(lower,[0,0,0],[0,-.33,0],bulky?.115:.075,.048,soldier?dark:skin);oval(lower,[0,-.34,-.014],[.06,.09,.055],soldier?dark:skin);
   if(!soldier){
    oval(upper,[0,-.194,-.044],[bulky?.112:.075,.124,.075],skin);
    oval(lower,[0,-.125,-.025],[bulky?.099:.07,.126,.064],skin);
    curved(upper,[[side*.048,-.067,-.065],[side*.069,-.18,-.076],[side*.035,-.297,-.039]],.008,dark,false,7);
    for(let finger=-1;finger<=1;finger++){curved(lower,[[finger*.034,-.373,-.025],[finger*.041,-.408,-.038],[finger*.041,-.43,-.065]],.018,skin,false,5);curved(lower,[[finger*.041,-.43,-.062],[finger*.043,-.445,-.087],[finger*.043,-.443,-.117]],.018,bone,true,6);}
    curved(lower,[[side*.034,-.318,.004],[side*.063,-.351,-.015],[side*.071,-.388,-.045]],.022,skin,true,5);
   }
   else box(lower,[0,-.16,-.05],[.11,.18,.06],armor);
   const arm:Arm={upper,lower,side};
   rig.arms.push(arm);
   if(soldier){
    // Solve the two equal arm segments once in chest space. The left palm
    // meets the foregrip and follows the right hand through recoil and gait.
    const delta=new THREE.Vector3(0,.47,side===1?-.34:-.55).sub(upper.position);
    const reach=delta.length(),axis=delta.clone().normalize();
    const pole=new THREE.Vector3(side*.43,-1,0);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const elbow=delta.clone().multiplyScalar(.5).addScaledVector(pole,Math.sqrt(.34**2-reach**2/4));
    const a=new THREE.Quaternion().setFromUnitVectors(ikDown,elbow.clone().normalize());
    const b=new THREE.Quaternion().setFromUnitVectors(ikDown,delta.sub(elbow).normalize());
    arm.hold={shoulder:a,elbow:a.clone().invert().multiply(b),
     rest:new THREE.Quaternion().setFromEuler(new THREE.Euler(-.31,0,side*.54))};
    oval(lower,[0,0,0],[.083,.082,.084],dark);
    oval(lower,[0,-.339,0],[.074,.082,.064],dark);
    if(side===1){
     const gun=joint(lower,[0,-.34,0]);gun.name='rifle';
     arm.hold.rifle=gun;arm.hold.aim=b.clone().invert();
     box(gun,[0,.063,-.102],[.096,.107,.416],dark);
     box(gun,[0,.124,-.082],[.076,.025,.306],armor);
     box(gun,[0,.16,-.024],[.072,.053,.085],dark);
     box(gun,[0,.041,-.231],[.093,.092,.146],armor);
     segment(gun,[0,.062,-.288],[0,.062,-.592],.026,.018,dark,8);
     segment(gun,[0,.062,-.558],[0,.062,-.628],.033,.032,armor,8);
     box(gun,[0,-.068,-.102],[.062,.17,.085],dark);
     box(gun,[0,.121,-.267],[.026,.036,.038],0xd8bb73,0x302000);
    }
   }
  }
 }
 rig.legs.forEach(leg=>{const side=leg.side<0?'left':'right';leg.hip.name=`${side}-thigh`;leg.knee.name=`${side}-knee`;leg.hock.name=`${side}-hock`;leg.foot.name=`${side}-foot`});
 rig.arms.forEach(arm=>{const side=arm.side<0?'left':'right';arm.upper.name=`${side}-upper-arm`;arm.lower.name=`${side}-elbow`});
 rig.tail.forEach((tail,i)=>tail.name=`tail-${i}`);
 batchJoint(model,compact);
 updateCreatureRig(rig,{x:0,z:0,heading:0,speed:0,attack:0,hurt:0,alive:true,time:0,dt:0});
 rig.initialized=false;for(const leg of rig.legs)leg.initialized=false;
 return rig;
}

/** Convert a local ground position through the current (smoothed) facing. */
function toWorld(rig:CreatureRig,x:number,z:number,out:THREE.Vector2){
 const scale=rig.root.scale.x,c=Math.cos(rig.heading),s=Math.sin(rig.heading);
 return out.set(rig.root.position.x+(x*c+z*s)*scale,rig.root.position.z+(-x*s+z*c)*scale);
}

function poseLeg(rig:CreatureRig,leg:Leg,footX:number,footY:number,footZ:number,toePitch:number){
 // Solve in three dimensions with a forward knee pole. Planted feet also remain fixed through turns
 // and pelvis weight shifts; a sagittal-only swing would skate sideways when the creature pivots.
 const dinosaur=rig.kind==='raptor',metaAngle=dinosaur?.47:0;
 const hockY=footY+(dinosaur?Math.cos(metaAngle)*leg.metatarsal:0),hockZ=footZ+(dinosaur?Math.sin(metaAngle)*leg.metatarsal:0);
 ikPelvisInverse.copy(rig.pelvis.quaternion).invert();
 ikTarget.set(footX,hockY,hockZ).sub(rig.pelvis.position).applyQuaternion(ikPelvisInverse).sub(leg.hip.position);
 const rawDistance=ikTarget.length(),distance=clamp(rawDistance,Math.abs(leg.upper-leg.lower)+.01,leg.upper+leg.lower-.002);
 ikDirection.copy(ikTarget).multiplyScalar(1/Math.max(.0001,rawDistance));ikTarget.copy(ikDirection).multiplyScalar(distance);
 ikPole.copy(ikForward).applyQuaternion(ikPelvisInverse);ikPole.addScaledVector(ikDirection,-ikPole.dot(ikDirection));
 if(ikPole.lengthSq()<.00001)ikPole.set(0,1,0);ikPole.normalize();
 const along=(leg.upper*leg.upper-leg.lower*leg.lower+distance*distance)/(2*distance),bend=Math.sqrt(Math.max(0,leg.upper*leg.upper-along*along));
 ikKnee.copy(ikDirection).multiplyScalar(along).addScaledVector(ikPole,bend);ikLower.copy(ikTarget).sub(ikKnee).normalize();
 ikUpperRotation.setFromUnitVectors(ikDown,ikKnee.normalize());ikLowerRotation.setFromUnitVectors(ikDown,ikLower);
 leg.hip.quaternion.copy(ikUpperRotation);leg.knee.quaternion.copy(ikUpperRotation).invert().multiply(ikLowerRotation);
 ikMeta.set(0,-Math.cos(metaAngle),-Math.sin(metaAngle)).applyQuaternion(ikPelvisInverse);ikMetaRotation.setFromUnitVectors(ikDown,ikMeta);
 leg.hock.quaternion.copy(ikLowerRotation).invert().multiply(ikMetaRotation);
 ikTempRotation.setFromAxisAngle(ikPitchAxis,toePitch);ikFootRotation.copy(ikPelvisInverse).multiply(ikTempRotation);
 leg.foot.quaternion.copy(ikMetaRotation).invert().multiply(ikFootRotation);
}

export function updateCreatureRig(rig:CreatureRig,frame:CreatureFrame):void {
 const dt=clamp(frame.dt,0,.1),dinosaur=rig.kind==='raptor',soldier=rig.kind==='soldier',brute=rig.kind==='brute';
 const restarted=rig.initialized&&(frame.time<rig.previousTime-.001||(!rig.previousAlive&&frame.alive));
 if(restarted){rig.initialized=false;rig.walkStarted=false;rig.distance=0;rig.motion=0;rig.attackPose=0;rig.turn=0;rig.death=0;for(const leg of rig.legs)leg.initialized=false}
 if(dt===0&&rig.initialized&&!restarted)return;
 const scale=rig.root.scale.x,travel=rig.initialized?Math.hypot(frame.x-rig.previousX,frame.z-rig.previousZ):0;
 const reset=!rig.initialized||travel>2.5||(!frame.alive&&rig.death===0)
  ||(!dinosaur&&frame.time-rig.previousTime>.25);
 if(!rig.initialized){rig.heading=frame.heading;rig.distance=0}
 const turnDelta=angleDelta(rig.heading,frame.heading),turnStep=turnDelta*(1-Math.exp(-(dinosaur?8:10)*dt));
 rig.heading+=turnStep;rig.turn=damp(rig.turn,dt?turnStep/dt:0,7,dt);
 rig.root.position.set(frame.x,0,frame.z);rig.root.rotation.set(0,rig.heading,0);
 rig.previousX=frame.x;rig.previousZ=frame.z;rig.previousTime=frame.time;rig.previousAlive=frame.alive;rig.initialized=true;
 rig.motion=damp(rig.motion,frame.alive?clamp(frame.speed/(dinosaur?3.2:2.1),0,1):0,9,dt);
 if(frame.alive&&frame.speed>.02&&!rig.walkStarted){rig.distance=(dinosaur?.62:.66)*.5*rig.stride;rig.walkStarted=true}
 if(frame.alive&&frame.speed>.02&&travel<2.5)rig.distance+=travel/scale;
 rig.attackPose=damp(rig.attackPose,clamp(frame.attack,0,1),frame.attack>rig.attackPose?20:12,dt);
 rig.death=damp(rig.death,frame.alive?0:1,frame.alive?25:6.2,dt);
 const cycle=rig.distance/rig.stride,phase=cycle*TAU,attack=rig.attackPose;
 const breathing=Math.sin(frame.time*2.3)*.006*(1-rig.motion)*(1-rig.death);
 // Weight drops on contact; all leg targets remain on the ground through pelvis motion.
 rig.pelvis.position.y=rig.hipHeight+Math.cos(phase*2)*(dinosaur?.026:.017)*rig.motion+breathing;
 rig.pelvis.rotation.set(0,0,Math.sin(phase)*(dinosaur?.02:.027)*rig.motion);
 rig.chest.rotation.set((dinosaur?-.035:-.055)*rig.motion-(dinosaur?.07:soldier?.035:.13)*attack,Math.sin(phase)*(soldier?.018:.045)*rig.motion,0);
 rig.neck.rotation.set((dinosaur?-.23:-.11)*attack+breathing*.9,-rig.turn*.013,0);
 const scan=dinosaur?Math.sin(frame.time*2.35+rig.distance*.24)*.16*(1-attack)*(1-rig.death):0;
 rig.head.rotation.set((frame.hurt>0?Math.sin(frame.time*40)*.055:0)+(dinosaur?-.085:0),scan,frame.hurt>0?-.055:scan*.25);
 rig.jaw.rotation.x=dinosaur?-.083-attack*.56-Math.sin(frame.time*3)*.021:soldier?0:-attack*.38;
 if(soldier){
  // Settle onto the pack. Rolling onto the shoulder left the upper boot suspended.
  rig.model.rotation.set(rig.death*1.6,0,0);rig.model.position.y=rig.death*.307;
 }else{
  rig.model.rotation.set(rig.death*(dinosaur?-.07:.08),0,rig.death*(dinosaur?1.49:1.52));
  rig.model.position.y=rig.death*(dinosaur?.43:brute?.64:.485);
 }
 const stance=dinosaur?.62:.66,supportSpan=rig.stride*stance,half=supportSpan*.5;
 const scratch=ikGround;
 for(const leg of rig.legs){
  const q=(cycle+(leg.side>0?.5:0))%1;
  if(reset||!leg.initialized){
   const z=rig.walkStarted?(q<stance?-half+q/stance*supportSpan:half-(q-stance)/(1-stance)*supportSpan):0;
   toWorld(rig,leg.hip.position.x,z+leg.hip.position.z,leg.anchor);leg.worldFoot.copy(leg.anchor);leg.swingStart.copy(leg.anchor);leg.height=0;leg.previous=q;leg.initialized=true;
  }
  let toePitch=0;
  const moving=frame.alive&&frame.speed>.035&&rig.motion>.02;
  if(moving){
   if(q<stance){
    if(leg.previous>=stance)toWorld(rig,leg.hip.position.x,-half+leg.hip.position.z,leg.anchor);
    leg.worldFoot.copy(leg.anchor);leg.height=0;
    toePitch=-Math.pow(clamp((q/stance-.77)/.23,0,1),2)*.2;
   }else{
    if(leg.previous<stance)leg.swingStart.copy(leg.anchor);
    const t=(q-stance)/(1-stance),ease=t*t*(3-2*t);
    toWorld(rig,leg.hip.position.x,-half+leg.hip.position.z,scratch);
    leg.worldFoot.copy(leg.swingStart).lerp(scratch,ease);
    leg.height=Math.pow(Math.sin(t*Math.PI),1.3)*(dinosaur?.23:brute?.16:.18)*Math.sqrt(rig.motion);
    toePitch=Math.sin(t*Math.PI)*.28;
    leg.anchor.copy(leg.worldFoot);
   }
  }else{
   // A halted creature settles the lifted foot; stationary enemies never march in place.
   if(!dinosaur&&frame.alive){
    // Replant under the new facing on a stationary turn, even if the stride clock has stopped.
    toWorld(rig,leg.hip.position.x,leg.hip.position.z+leg.side*.072,scratch);
    leg.worldFoot.lerp(scratch,reset?1:1-Math.exp(-dt*13));
   }
   leg.height=damp(leg.height,0,17,dt);leg.anchor.copy(leg.worldFoot);
  }
  leg.previous=q;
  const wx=(leg.worldFoot.x-frame.x)/scale,wz=(leg.worldFoot.y-frame.z)/scale,c=Math.cos(rig.heading),s=Math.sin(rig.heading);
  let footX=wx*c-wz*s,footZ=wx*s+wz*c;
  if(!dinosaur){
   // During sharp pivots a planted foot must never cross the other knee.
   const lateral=leg.side*clamp(leg.side*footX,.116,Math.abs(leg.hip.position.x)+.16);
   const reach=leg.hip.position.z+clamp(footZ-leg.hip.position.z,-half,half);
   if(Math.abs(lateral-footX)>.0001||Math.abs(reach-footZ)>.0001){
    footX=lateral;footZ=reach;
    toWorld(rig,footX,footZ,leg.worldFoot);leg.anchor.copy(leg.worldFoot);
   }
  }
  poseLeg(rig,leg,footX,(dinosaur?.025:.077)+leg.height,footZ,toePitch);
  if(soldier&&rig.death>0){
   const bend=leg.side>0?.36:.105;
   leg.hip.rotation.set(leg.hip.rotation.x*(1-rig.death)+bend*rig.death,0,leg.side*.11*rig.death);
   leg.knee.rotation.set(leg.knee.rotation.x*(1-rig.death)-(2*bend+(leg.side>0?.6:.511))*rig.death,0,0);
   leg.hock.rotation.x+=(bend*.9-leg.hock.rotation.x)*rig.death;
  }else if(rig.death>.05){leg.hip.rotation.x+=rig.death*.35;leg.knee.rotation.x-=rig.death*.25}
 }
 for(const arm of rig.arms){
  const swing=Math.sin(phase+(arm.side>0?Math.PI:0))*rig.motion;
  if(dinosaur){arm.upper.rotation.x=-.5-swing*.19+attack*1.12;arm.lower.rotation.x=1.69-attack*.63;arm.upper.rotation.z=-arm.side*(.18+attack*.24)}
  else if(arm.hold){
   const {shoulder,elbow,rest,rifle,aim}=arm.hold;
   arm.upper.quaternion.copy(shoulder).slerp(rest,rig.death);
   arm.lower.quaternion.copy(elbow).slerp(relaxed,rig.death);
   if(rifle&&aim)rifle.quaternion.copy(aim).slerp(downRifle,rig.death);
  }
  else{arm.upper.rotation.x=.13-swing*.36+attack*(arm.side<0?1.3:.86);arm.upper.rotation.z=-arm.side*(.14+attack*.34);arm.lower.rotation.x=.22+attack*(arm.side<0?.51:.76)}
  if(!soldier){arm.upper.rotation.x-=rig.death*.27;arm.lower.rotation.x+=rig.death*.42}
 }
 for(let i=0;i<rig.tail.length;i++){
  const tail=rig.tail[i];tail.rotation.y=-clamp(rig.turn,-3.2,3.2)*(.06+i*.018)+Math.sin(phase-i*.55)*rig.motion*(.045+i*.017);
  tail.rotation.x=.012+attack*(.045+i*.018)+Math.sin(frame.time*1.4-i*.5)*.008*(1-rig.motion);
 }
}
