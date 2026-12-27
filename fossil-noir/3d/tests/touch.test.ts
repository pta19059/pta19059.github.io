import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stickVector,swipeGain} from '../src/touch';
import {validateSettings} from '../src/ui';
import {Simulation} from '../src/simulation';
import {LEVEL} from '../src/level';
import {EMPTY_INPUT} from '../src/types';
import {buildCreatureRig} from '../src/creature-rig';
import * as THREE from 'three';

test('movement dead zone, straight-line tolerance, fine control and bounded diagonals',()=>{
  assert.deepEqual(stickVector(2,-4,40),{x:0,y:0});
  assert.equal(stickVector(3, -35,40).x,0);
  assert.equal(stickVector(30, 2,40).y,0);
  assert.ok(stickVector(6,0,40).x>0 && stickVector(6,0,40).x<.02);
  const a=stickVector(100,-100,40);
  assert.ok(Math.abs(Math.hypot(a.x,a.y)-1)<1e-8);
  assert.equal(a.x,-a.y);
});
test('rotation is stable across orientation and event frequency',()=>{
  const gain=swipeGain(844,390);
  assert.equal(gain,swipeGain(390,844));
  assert.ok(Math.abs(390*gain-Math.PI)<1e-9);
  assert.ok(Math.abs(20*(7*gain)-140*gain)<1e-9);
  assert.ok(Number.isFinite(swipeGain(0,0)));
});
test('old settings enable optional touch assistance, explicit manual aim survives saving',()=>{
  assert.equal(validateSettings({}).aimAssist,true);
  const manual=validateSettings({aimAssist:'off',sensitivity:1.7});
  assert.equal(manual.aimAssist,false);
  assert.deepEqual(validateSettings(JSON.parse(JSON.stringify(manual))),manual);
});
function lane(x=.85,z=-8) {
  return new Simulation({...LEVEL,spawn:{x:0,z:0},doors:[],destructibles:[],pickups:[],walls:[],hazards:[],
    defaultLoadout:['revolver'],enemies:[{kind:'raptor',id:'runner',x,z}]});
}
const aim={...EMPTY_INPUT,touch:true,assist:true};
const shoot={...aim,fire:true};
test('assist corrects a near miss, leaves the camera alone and never fires by itself',()=>{
  const s=lane(),e=s.state.enemies[0],p=s.state.player;
  s.update(1/60,aim);
  assert.equal(s.assistActive,true);
  assert.equal(e.health,e.maxHealth);
  assert.equal(p.ammo.revolver,6);
  s.update(1/60,shoot);
  assert.equal(e.maxHealth-e.health,36);
  assert.equal(p.ammo.revolver,5);
  assert.equal(p.yaw,0);assert.equal(p.pitch,0);
});
test('manual aim, targets off screen and targets outside the cone are never redirected',()=>{
  for(const [x,z,assist] of [[.85,-8,false],[3,-8,true],[.3,4,true]] as const) {
    const s=lane(x,z),e=s.state.enemies[0];
    s.update(1/60,{...shoot,assist});
    assert.equal(s.assistActive,false);
    assert.equal(e.health,e.maxHealth);
  }
});
test('closed doors, walls and intact glass shield a target, a directly aimed prop takes priority',()=>{
  for (const kind of ['door','wall','glass','aimed-glass']) {
    const s=lane(),e=s.state.enemies[0];
    const box={x:0,z:-4,w:3,d:.12,h:3,y:0};
    if(kind==='door') s.state.doors.push({...box,id:'gate',label:'gate',open:0,target:0});
    else if(kind==='wall')s.level.walls.push({...box,material:'metal'});
    else s.state.destructibles.push({...box,kind:'glass',id:'pane',w:kind==='aimed-glass'?.15:3,health:25,maxHealth:25,destroyed:false});
    s.update(1/60,shoot);
    assert.equal(s.assistActive,false);
    assert.equal(e.health,e.maxHealth);
    if(kind.includes('glass'))assert.equal(s.state.destructibles[0].destroyed,true);
  }
});
test('level aim reliably hits a nearby raptor despite the eye being at its upper edge',()=>{
  const s=lane(0,-2.5);
  for(let shot=0;shot<3;shot++){s.state.player.cooldown=0;s.update(1/60,shoot)}
  assert.equal(s.state.kills,1);
});
test('phone models keep articulated jaws and feet within the geometry budget',()=>{
  for(const kind of ['raptor','mutant','soldier','brute'] as const){
    const material=new THREE.MeshLambertMaterial();
    const rig=buildCreatureRig(kind,false,()=>material,true);
    let tris=0;
    rig.root.traverse(o=>{if(o instanceof THREE.Mesh){
      tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
      o.geometry.dispose();
    }});
    assert.ok(tris<6600,kind+' uses '+tris+' triangles');
    if(kind==='raptor')assert.equal(rig.tail.length,6);
    assert.equal(rig.legs.length,2);
    material.dispose();
  }
});
