// Orthographic projection of a tilted sphere, with a second layer of inclined orbits.
(() => {
  const c = document.getElementById('sky'), ctx = c.getContext('2d')
  if (!ctx) return
  const lights=document.getElementById('lights'), toggle=document.getElementById('motion')
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let width=0, height=0, visible=true, paused=false, effects=[]
  try { paused=localStorage.getItem('star-atlas:sky')==='paused' } catch {}
  function syncMotion() {
    if (!toggle) return
    toggle.hidden=!effects.length
    toggle.classList.toggle('paused',paused)
    toggle.title=paused?'Play sky animation':'Pause sky animation'
    toggle.setAttribute('aria-label',toggle.title)
    for (const effect of effects) {
      if(paused || !visible || document.hidden) effect.pause()
      else effect.play()
    }
  }
  // Only the light sprites and a cached canvas layer move. The mesh is drawn once per size.
  function illuminate(cx,cy,k,tracks,radius,stars) {
    lights.style.transform='translate('+cx+'px,'+cy+'px) scale('+k+')'
    const add=(node,frames,duration,delay=0)=>{
      effects.push(node.animate(frames,{duration,delay,iterations:Infinity}))
    }
    add(c.parentElement,[
      {transform:'translateY(3px)',easing:'ease-in-out'},
      {transform:'translateY(-3px)',easing:'ease-in-out'},
      {transform:'translateY(3px)'}
    ],13000)
    stars.forEach(([x,y,r],i)=>{
      const el=document.createElement('span')
      el.className='spark'
      el.style.cssText='left:'+(x-r)+'px;top:'+(y-r*1.25)+'px;width:'+2*r+'px;height:'+2.5*r+'px'
      lights.append(el)
      add(el,[
        {opacity:.55,transform:'scale(.75)',easing:'ease-in-out'},
        {opacity:1,transform:'scale(1.09)',easing:'ease-in-out'},
        {opacity:.55,transform:'scale(.75)'}
      ],3900+(i%4)*640,-1280*i)
    })
    // Sample the same tilted ellipses as the static tracks. Fade on the far side.
    for (const [track,period,phase] of [[0,38000,.39],[2,30000,.16],[3,54000,.72]]) {
      const [rx,ry,angle,offset]=tracks[track]
      const point=document.createElement('span')
      point.className='satellite'
      lights.append(point)
      const frames=Array.from({length:161},(_,i)=>{
        const t=Math.PI*2*i/160
        const u=Math.cos(t)*rx, v=Math.sin(t)*ry
        const x=u*Math.cos(angle)-v*Math.sin(angle)
        const y=u*Math.sin(angle)+v*Math.cos(angle)+offset
        const opacity=v>=0?1:Math.max(0,Math.min(.8,(Math.hypot(x,y)-radius)/15))
        return {transform:'translate('+x+'px,'+y+'px)',opacity}
      })
      add(point,frames,period,-period*phase)
    }
  }
  function draw() {
    const w=c.clientWidth, h=c.clientHeight
    if (!w || (w===width && h===height)) return
    width=w; height=h
    effects.forEach(effect=>effect.cancel())
    effects=[]
    lights?.replaceChildren()
    const scale=Math.min(2,window.devicePixelRatio || 1)
    c.width=w*scale; c.height=h*scale
    const mobile=w<680, k=mobile ? .72 : Math.min(1.25,Math.max(.8,w/1360))
    const cx=mobile ? w+42 : w/2+Math.min(w*.265,361), cy=mobile ? h*.88 : h*.61
    let seed=2481361
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    ctx.scale(scale,scale)
    ctx.translate(cx,cy); ctx.scale(k,k)
    const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
    const mist=(x,y,r,col)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#00000000');ctx.fillStyle=g;circle(x,y,r)}
    const star=(x,y,r,tint)=>{
      mist(x,y,r*3.4,'rgba(177,255,86,.27)')
      ctx.beginPath();ctx.moveTo(x,y-r*1.25)
      for (let i=0;i<4;i++){ctx.quadraticCurveTo(x,y,x+Math.cos(i*Math.PI/2)*r*(i%2?1.25:1),y+Math.sin(i*Math.PI/2)*r*(i%2?1.25:1))}
      ctx.fillStyle=tint;ctx.fill();ctx.fillStyle='#feffde';circle(x,y,r*.2)
    }
    const R=171
    mist(-60,-65,310,'rgba(112,229,86,.15)')
    mist(135,45,295,'rgba(22,181,173,.14)')
    for(let i=0;i<1120;i++){
      const x=rand()*1420-820, y=rand()*420-210
      ctx.fillStyle='rgba(211,240,214,'+(rand()**3*.62+.06)+')'
      circle(x,y,rand()**4*1.02+.31)
    }
    function orbit(rx,ry,a,y,front,color,dash){
      ctx.save();ctx.translate(0,y);ctx.rotate(a)
      ctx.strokeStyle=color;ctx.lineWidth=.85
      ctx.setLineDash(dash||[])
      ctx.beginPath()
      ctx.ellipse(0,0,rx,ry,0,front?0:Math.PI,front?Math.PI:Math.PI*2)
      ctx.stroke();ctx.restore()
    }
    const tracks=[[368,65,-.247,-8,'#bdf8888c'],[467,99,-.335,-1,'#91d5b14d',[2,5]],[262,66,-.48,-4,'#aff78862'],[418,70,.191,15,'#58c9bf54']]
    tracks.forEach(([a,b,d,y,col,dash])=>orbit(a,b,d,y,false,col,dash))
    const body=ctx.createRadialGradient(65,64,5,0,0,R)
    body.addColorStop(0,'#0b1417');body.addColorStop(.63,'#0c1918');body.addColorStop(.98,'#132b22');body.addColorStop(1,'#3c7336')
    ctx.fillStyle=body;circle(0,0,R)
    ctx.save();ctx.rotate(-.43)
    // Each latitude has its own pitch and phase, giving the surface a flowing mesh.
    for(let j=0;j<=126;j++){
      const lat=(j/126-.5)*Math.PI
      for(let i=0;i<=148;i++){
        const lon=(i/148-.5)*Math.PI
        const wave=.10*Math.sin(3*lon+4*lat+.14)+.055*Math.cos(4*lon-6*lat)
        const a=lat+wave*Math.cos(lat)
        const x=R*Math.cos(a)*Math.sin(lon),y=R*Math.sin(a),z=Math.cos(lon)*Math.cos(a)
        const t=Math.max(0,Math.min(1,.51+(x*.83+y*.3)/260))
        const b=Math.max(.08,Math.min(1,.40+.32*Math.sin(3*lon+5*a+.6)+.19*Math.sin(7*a-3*lon)+.44*(1-z)-.22*x/R))
        const opacity=Math.min(1,(b*.95+.12)*(.77+.23*rand()))
        ctx.fillStyle='rgba('+Math.round(202-161*t)+','+Math.round(255-19*t)+','+Math.round(72+137*t)+','+opacity+')'
        circle(x,y,(.33+.94*b)*(.64+.36*z))
      }
    }
    ctx.restore()
    for(let i=0;i<2300;i++){
      const phi=rand()*Math.PI*2,r=R+Math.pow(rand(),3)*142
      ctx.fillStyle='rgba(161,250,124,'+(rand()*.65*(1-(r-R)/153))+')'
      circle(r*Math.sin(phi),r*Math.cos(phi),.17+rand()*.7)
    }
    tracks.forEach(([a,b,d,y,col,dash])=>orbit(a,b,d,y,true,col,dash))
    const stars=[[-324,43,9],[-222,-74,5],[88,-88,13],[280,33,7],[-86,89,6],[193,-12,4],[-412,-42,3],[-134,-11,4],[365,-102,3],[-20,-123,3]]
    if (lights && toggle && c.animate && !motion?.matches) illuminate(cx,cy,k,tracks,R,stars)
    else for(const [x,y,r] of stars) star(x,y,r,'#daffa2')
    for(const [x,y,r] of [[-294,103,3.8],[231,-117,4],[143,62,3],[-219,26,2],[48,-32,2.6],[306,-44,2]]){
      mist(x,y,13,'#c3fc6266');ctx.fillStyle='#d5ff7f';circle(x,y,r)
    }
    syncMotion()
  }
  toggle?.addEventListener('click',()=>{
    paused=!paused
    try { localStorage.setItem('star-atlas:sky',paused?'paused':'playing') } catch {}
    syncMotion()
  })
  motion?.addEventListener?.('change',()=>{width=0;draw()})
  document.addEventListener('visibilitychange',syncMotion)
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncMotion()}).observe(c.parentElement.parentElement)
  }
  draw()
  if('ResizeObserver' in window) new ResizeObserver(draw).observe(c)
  else window.addEventListener('resize',draw)
})()
