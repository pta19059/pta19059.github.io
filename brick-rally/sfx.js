// Motor harmonics, snow and start lights are synthesised at play time.
import {gearOf,revs} from './race.js';
export const DEFAULT_SNOW_VOLUME=30;
export function snowGain(q,percent){
 // Fade out tire noise near a stop, even if the brake is still down.
 const rolling=Math.min(1,Math.max(0,q.speed)/4);
 const tires=q.speed*.0029+rolling*q.skid*.235;
 // Leave room for the quieter engine on lift-off and the separate impact sound.
 const texture=Math.min(.43,tires+q.impact*.36);
 return texture*(q.gas?1:.8)*percent/100;
}
export class AudioRig {
 constructor(active,snowVolume=DEFAULT_SNOW_VOLUME){
  this.enabled=active;this.ctx=null;
  this.snowVolume=Number.isFinite(snowVolume)?Math.min(100,Math.max(0,Math.round(snowVolume))):DEFAULT_SNOW_VOLUME;
 }
 unlock(){
  if(!this.enabled)return;
  if(this.ctx){this.ctx.resume().catch(()=>{});return}
  try{
   let c=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
   this.out=c.createGain();this.out.gain.value=.45;this.out.connect(c.destination);
   this.motor=c.createGain();this.motor.gain.value=0;
   let filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=560;filter.Q.value=1.2;
   this.motor.connect(filter);filter.connect(this.out);
   this.voices=[.5,1.008,1.495].map((m,i)=>{
    const a=c.createOscillator();a.type=i?'triangle':'sawtooth';a.connect(this.motor);a.start();return {a,m};
   });
   const n=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);
   for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1;
   let s=c.createBufferSource(),f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=940;f.Q.value=.84;
   s.buffer=n;s.loop=true;this.snow=c.createGain();this.snow.gain.value=0;
   s.connect(f);f.connect(this.snow);this.snow.connect(this.out);s.start();
  }catch{this.ctx=null}
 }
 set(v){this.enabled=v;if(v)this.unlock();if(this.out)this.out.gain.value=v?.45:0}
 tone(freq,duration=.08,level=.18,end=freq){
  if(!this.ctx||!this.enabled)return;
  let c=this.ctx,t=c.currentTime,a=c.createOscillator(),g=c.createGain();a.type='sine';a.frequency.value=freq;a.frequency.exponentialRampToValueAtTime(end,t+duration);g.gain.value=level;g.gain.exponentialRampToValueAtTime(.0001,t+duration);a.connect(g);g.connect(this.out);a.start();a.stop(t+duration);
 }
 update(q,live){
  if(!this.ctx||!this.motor)return;
  const t=this.ctx.currentTime;
  const v=q.speed,gear=gearOf(v,q.car);
  const hz=((gear===1?68:127)+revs(v,gear,q.car)*(gear===1?154:99))*(q.car?.voice||1);
  if(live&&this.gear&&this.gear<gear&&q.gas)this.tone(116,.065,.12,46);
  this.gear=live?gear:0;
  this.voices.forEach(({a,m})=>a.frequency.setTargetAtTime(hz*m,t,.059));
  this.motor.gain.setTargetAtTime(live?(q.gas?.124:.078):0,t,.038);
  this.snow.gain.setTargetAtTime(live?snowGain(q,this.snowVolume):0,t,.032);
 }
}
