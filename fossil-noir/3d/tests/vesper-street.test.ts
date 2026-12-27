import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CAMPAIGN} from '../src/campaign';
import {buildStreetProp,dressFreight} from '../src/vesper-street';
import type {SetDressingAPI} from '../src/set-dressing';

const level=CAMPAIGN[0];

test('the patrol car has one hidden cover volume and no dummy figures remain in Vesper',()=>{
 const car=level.props.find(p=>p.kind==='car')!;
 const cover=level.walls.filter(w=>w.collisionOnly);
 assert.equal(cover.length,1);
 assert.deepEqual([cover[0].x,cover[0].z,cover[0].w,cover[0].d,cover[0].h],[car.x,car.z,2,3.6,1.1]);
 assert.ok(!level.props.some(p=>['skeleton','corpse','street-mark'].includes(p.kind)));
 assert.equal(level.props.filter(p=>p.kind==='sample-case').length,2);
});

test('street meshes are batched, grounded, finite and clear of doorways',()=>{
 let parts:THREE.BufferGeometry[]=[];
 const solid=new THREE.MeshLambertMaterial(),unlit=new THREE.MeshBasicMaterial();
 const api:SetDressingAPI={
  box(x,y,z,w,h,d,m,ry){this.addGeometry(new THREE.BoxGeometry(w,h,d),m,x,y,z,0,ry)},
  addGeometry(g,_m,x,y,z,rx=0,ry=0,rz=0){
   g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)));
   g.translate(x,y,z);parts.push(g);
  },
  mat:()=>solid,basic:()=>unlit,sign:()=>{},decal:()=>{}
 };
 let triangles=0;
 function check(){
  const bounds=new THREE.Box3();
  for(const g of parts){
   assert.ok(g.index);
   assert.deepEqual(Object.keys(g.attributes).sort(),['normal','position','uv']);
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
   triangles+=g.index.count/3;
   g.computeBoundingBox();bounds.union(g.boundingBox!);
   g.dispose();
  }
  for(const d of level.doors){
   const portal=new THREE.Box3(new THREE.Vector3(d.x-d.w/2,0,d.z-d.d/2),new THREE.Vector3(d.x+d.w/2,3.2,d.z+d.d/2));
   assert.ok(!portal.intersectsBox(bounds),'prop clear of '+d.id);
  }
  parts=[];
  return bounds;
 }
 for(const p of level.props){
  if(!buildStreetProp(api,p))continue;
  const {min,max}=check();
  if(p.kind==='rubble')continue;
  assert.ok(Math.abs(min.y-(p.z<-20?.035:-.02))<.001,p.kind+' on the floor');
  if(p.kind==='car'){
   assert.ok(max.x-min.x<2.22&&max.z-min.z<3.96,'car remains inside player collision clearance');
   assert.ok(max.y<1.65);
  }
  if(p.kind==='drain')assert.ok(max.y-min.y<.035);
 }
 for(const w of level.walls)if(w.z>-20&&w.z<4&&w.material==='crate'){dressFreight(api,w);check()}
 assert.ok(triangles<7200,'street props use '+triangles+' triangles');
 solid.dispose();unlit.dispose();
});
