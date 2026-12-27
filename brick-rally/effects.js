export const effects=[
 ["Snow texture","Procedural noise","Layer several scales of noise to create packed snow, icy patches, fine grain and uneven tire tracks. Anchor the texture to the road so it stays in place as the car moves."],
 ["Surface detail","Normal mapping","Derive a normal map from small changes in snow depth. Use it to catch the light on bumps in the road without adding polygons."],
 ["Roughness","Surface roughness","Give shiny bricks, matte rubber and snow different surface roughness values. Use tight highlights on the bodywork and broader patches of reflected light on ice."],
 ["Contact shadows","Ambient occlusion","Use the depth of nearby pixels to darken the seams between bricks. Add contact shadows under the tires and chassis where they meet the snow."],
 ["HDR sky","HDRI sky","Create a high dynamic range sky with a bright sun and a soft gradient toward the horizon. Reflect the sky colors in the windows and on the shaded sides of bricks."],
 ["Soft shadows","Soft shadows","Render a depth map from the sun’s perspective. Blend neighboring samples to soften the edges of shadows under fir trees, barriers and the car."],
 ["Lake reflections","Planar reflections","Mirror the scene across the surface of the lake. Blend the reflection with the blue water based on the viewing angle and add subtle ripples with noise."],
 ["Light through snow","Subsurface scattering","Simulate light filtering through snow by adding a warm glow to partially shaded surfaces. Keep the deeper shadows blue to bring out snowdrifts and branches."],
 ["Snow particles","Particles","Place snowflakes at different depths and spray snow from the rear wheels. Widen the spray during drifts and scatter ice chips when the car hits a snowbank."],
 ["Sun rays","Volumetric lighting","Use scene depth to vary the density of sunlight along radial rays. Keep nearby objects clear and create a soft glow among distant fir trees."],
 ["Motion blur","Motion blur","Sample the image toward the vanishing point of the road. Increase blur at the edges as speed builds, keeping the center and instruments sharp."],
 ["Color grading","Color grading","Adjust contrast, saturation and vignette strength so red bodywork stands out against cool shadows and the white bricks retain their detail."]
];
export class Particles{
 constructor(el){
   this.c=el;this.ctx=el.getContext('2d');this.flakes=Array.from({length:104},()=>({x:Math.random(),y:Math.random(),z:Math.random()}));this.puffs=[];this.chips=[];this.fill=0;
 }
 size(w,h){
   this.w=w;this.h=h;let scale=Math.min(1.4,devicePixelRatio);
   this.c.width=w*scale;this.c.height=h*scale;this.ctx.setTransform(scale,0,0,scale,0,0);
 }
 hit(q,camera,enabled){
   if(!enabled){this.puffs.length=this.chips.length=0;return}
   const side=q.hitSide,p=camera.project(side);
   for(let i=0;i<5+q.impact*12;i++){
     this.chips.push({x:p.x*this.w,y:(p.y-.09)*this.h,vx:side*(Math.random()*.38-.09),vy:-.24-Math.random()*.55,spin:Math.random()*12-6,angle:Math.random()*3,size:3+this.h*.009*Math.random(),life:.35+Math.random()*.46});
   }
 }
 draw(dt,q,live,enabled,camera,reduce=false){
  const {ctx:g,w,h}=this;g.clearRect(0,0,w,h);if(!enabled){this.puffs.length=this.chips.length=0;return}
  const v=live&&!reduce?q.speed:0;
  g.fillStyle='#fff';
  for(let f of this.flakes){
    f.x+=dt*(.009+.021*f.z+(f.x-.5)*v*.013);f.y+=dt*(.035+f.z*.048+v*.009*(f.y-.33));
    if(f.x>1||f.x<0||f.y>1||f.y<0){f.y=v>5?Math.random()*.54:0;f.x=v>5?.116+Math.random()*.772:Math.random()}
    const xx=f.x*w,yy=f.y*h,r=.54+f.z*f.z*2.7;
    g.globalAlpha=.35+f.z*.51;
    if(v>17){g.strokeStyle='#fff';g.lineWidth=r*.76;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+(f.x-.5)*v*.36,yy+(f.y-.35)*v*.25);g.stroke()}
    else {g.beginPath();g.arc(xx,yy,r,0,Math.PI*2);g.fill()}
  }
  g.globalAlpha=1;
  if(!live){this.puffs.length=this.chips.length=0;return;}
  if(v>3)this.fill+=dt*(v*.98+q.skid*173+q.impact*260);
  let sources=this.fill>=1?[camera.project(-1),camera.project(1)]:[];
  while(this.fill>=1){
   this.fill--;
   let side=Math.random()<.5?1:-1;
   let p=sources[side===1?1:0];
   let amp=.51+q.skid*1.2+q.impact;
   this.puffs.push({x:p.x*w,y:p.y*h,sx:(side*(.06+Math.random()*.29)-q.lat*.008)*h,sy:-(Math.random()*.5+.05)*amp*h,r:(.002+Math.random()*.0075)*h,a:.61+Math.random()*.39,t:0});
  }
  for(let p of this.puffs){
   p.t+=dt;p.x+=p.sx*dt;p.sy+=h*dt*2.24;p.y+=p.sy*dt;p.r+=dt*h*.021;
   g.globalAlpha=Math.max(0,p.a-p.t*1.84);g.fillStyle=p.a>.75?'#fff':'#c3e6ff';g.fillRect(p.x,p.y,p.r,p.r);
  }
  g.globalAlpha=1;
  let n=0;
  for(let p of this.puffs)if(p.t<.55&&p.y<h)this.puffs[n++]=p;
  this.puffs.length=n;
  n=0;
  for(let p of this.chips){
   p.x+=p.vx*h*dt;p.y+=p.vy*h*dt;p.vy+=2.32*dt;p.angle+=p.spin*dt;p.life-=dt;
   if(p.life<=0||p.y>h)continue;
   const d=p.size;
   g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.globalAlpha=Math.min(1,p.life*5);
   g.fillStyle='#73b2d8';g.fillRect(-d*.5,-d*.25,d,.84*d);g.fillStyle='#f0fbff';g.fillRect(-d*.5,-d*.46,d,d*.73);
   g.fillRect(-d*.25,-d*.65,.5*d,d*.23);g.restore();this.chips[n++]=p;
  }
  this.chips.length=n;
 }
}
