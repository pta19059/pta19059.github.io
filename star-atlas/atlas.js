'use strict'
const shapes = {
  save:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5m0-4h.01',
  github:'M12 .4a12 12 0 0 0-3.8 23.4c.6.1.82-.25.82-.58l-.02-2.24c-3.34.72-4.04-1.42-4.04-1.42-.54-1.39-1.33-1.76-1.33-1.76-1.08-.75.08-.73.08-.73 1.21.09 1.85 1.24 1.85 1.24 1.07 1.84 2.82 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.31-5.47-1.34-5.47-5.94 0-1.31.47-2.38 1.23-3.22-.12-.31-.53-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.49 5.93.44.38.82 1.11.82 2.23l-.02 3.3c0 .33.22.69.83.57A12 12 0 0 0 12 .4Z',
  out:'M6 18 18 6M6 6h12v12', repo:'M5 18V5a2 2 0 0 1 2-2h12v18h-4m-6 0H7a2 2 0 0 1 0-4h12M9 7h6',
  cycle:'M20 6v5h-5M4 18v-5h5M4.6 9a8 8 0 0 1 14.8-1l.6 3M4 13l.6 3a8 8 0 0 0 14.8-1',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  scale:'M12 3v17M6 21h12M3 6h18M5 6l-4 9h8L5 6M19 6l-4 9h8l-4-9M1 15q4 5 8 0M15 15q4 5 8 0',
  code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 4l-4 16', down:'M6 9l6 6 6-6', sort:'M4 5h10M4 10h7M4 15h4M17 4v16m-4-4 4 4 4-4',
  grid:'M3.5 3.5h6.3v6.3H3.5zm10.7 0h6.3v6.3h-6.3zM3.5 14.2h6.3v6.3H3.5zm10.7 0h6.3v6.3h-6.3z',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
  all:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  ai:'M10 3c1.3 6.4 2.6 7.7 9 9-6.4 1.3-7.7 2.6-9 9-1.3-6.4-2.6-7.7-9-9 6.4-1.3 7.7-2.6 9-9ZM19 2v5m-2.5-2.5h5M20 16v4m-2-2h4',
  ml:'M12 2a2.5 2.5 0 1 0 .01 0M4 16a2.5 2.5 0 1 0 .01 0M20 16a2.5 2.5 0 1 0 .01 0M10 6 5 16m9-10 5 10M6.5 19h11M12 7v5l-6 5m6-5 6 5',
  agents:'M6 7h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM12 3v4M10 3h2M8 12v3m8-3v3M1 12v3m22-3v3',
  security:'M12 2 3.5 5.5V11c0 6 4.8 9.4 8.5 11 3.7-1.6 8.5-5 8.5-11V5.5ZM8.5 12l2.4 2.5 4.9-5',
  modernisation:'M6 19a5 5 0 1 1 .6-9.96A7 7 0 0 1 20 11a4.2 4.2 0 0 1-1.3 8M9 14l3-3 3 3M12 11v10',
  x:'M6 6l12 12M6 18 18 6',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  star:'m12 2.4 3 6.1 6.8 1-4.9 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z',
  fork:'M6 3a2 2 0 1 0 .01 0M18 3a2 2 0 1 0 .01 0M12 17a2 2 0 1 0 .01 0M6 7v2q0 3 3 3h6q3 0 3-3V7M12 12v5',
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
}
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(name==='github'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='github'?0:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(i => {i.outerHTML=icon(i.dataset.icon)})
const $ = id => document.getElementById(id)
const codes={all:'All',ai:'AI',ml:'Machine Learning',agents:'AI Agents',security:'Security',modernisation:'App Modernisation'}
const palette={Python:'#3572a5',JavaScript:'#eed032',TypeScript:'#3178c6',Go:'#00add8',Rust:'#ce7146',Java:'#b07219',C:'#555','C++':'#ed4e89','C#':'#178600',HTML:'#e34c26',CSS:'#663399',Shell:'#78aa40',Ruby:'#a91e28',Swift:'#f05138',Kotlin:'#a97bff',Dart:'#00a6a6',PHP:'#606c9a','Jupyter Notebook':'#e46e2e',Vue:'#41b883',Lua:'#202084',Scala:'#c22d40',Zig:'#E78B1E'}
const escapeText = text => String(text).replace(/[&<>"']/g, x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const num=n=>n.toLocaleString('en-US')
const short=n=>n<1000 ? num(n) : +(n/1000).toFixed(1)+'k'
const date=s=>new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const getItem=k=>{try{return JSON.parse(localStorage.getItem('star-atlas:'+k))}catch{return null}}
const setItem=(k,v)=>{try {localStorage.setItem('star-atlas:'+k,JSON.stringify(v));return true}catch{return false}}
const pressed=(button,on)=>{button.setAttribute('aria-pressed',String(on))}
const perPage=24, bookmarks=new Set([getItem('saved')].flat().filter(Number.isInteger))
let items=[], saved=false, view=getItem('view')==='list'?'list':'grid', category='all', page=1, timer
const query=$('search'), language=$('language'), order=$('sort'), results=$('results')
const licence=$('licence'), terms=$('terms')
const licenceId=r=>r.license && !['NOASSERTION','NONE'].includes(r.license) ? r.license : 'unknown'
const licenceLabel=id=>id==='unknown'?'Check licence':id
let activeLookup
terms.querySelector('.close').onclick=()=>terms.close()
terms.onclose=()=>activeLookup?.abort()
async function showLicence(row){
  activeLookup?.abort()
  const lookup=activeLookup=new AbortController()
  const id=licenceId(row), file=$('lic-file'), reference=$('lic-code'), status=$('lic-status')
  $('lic-project').textContent=row.fullName
  $('lic-name').textContent=id==='unknown'?'Licence unconfirmed':'Indexed licence · '+id
  $('lic-repo').href=row.url
  reference.hidden=id==='unknown'
  if(!reference.hidden) reference.href='https://spdx.org/licenses/'+encodeURIComponent(id)+'.html'
  file.hidden=true
  file.removeAttribute('href')
  status.textContent='Checking the current licence file on GitHub…'
  terms.showModal()
  const timer=setTimeout(()=>lookup.abort(),7000)
  try {
    const response=await fetch('https://api.github.com/repos/'+row.fullName+'/license',{signal:lookup.signal,referrerPolicy:'no-referrer'})
    if(!response.ok) throw Error()
    const info=await response.json()
    if(lookup!==activeLookup)return
    if(!info.html_url?.toLowerCase().startsWith(row.url.toLowerCase()+'/blob/')) throw Error()
    file.href=info.html_url
    file.hidden=false
    const current=licenceId({license:info.license?.spdx_id})
    status.textContent=current==='unknown'?'GitHub found a file but could not identify a standard licence. Review the file directly.':
      (current===id?'':'Current GitHub result differs from the index. ')+(info.license.name||current)+' ('+current+')'
  } catch {
    if(lookup===activeLookup) status.textContent='Could not confirm a licence file. Check the repository and its documentation directly.'
  } finally {clearTimeout(timer)}
}
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
function revealCards(){
  if(reducedMotion?.matches || !results.animate)return
  const cards=Array.from(results.children).slice(0,6)
  cards.forEach((card,i)=>card.animate(
    [{opacity:.36,translate:'0 6px'},{opacity:1,translate:'0 0'}],
    {duration:220,delay:i*21,fill:'backwards',easing:'cubic-bezier(.16,.76,.35,1)'}
  ))
}
const normalize=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[-_]/g,' ')
function notify(message){
  clearTimeout(timer)
  $('toast').textContent=message
  $('toast').hidden=false
  timer=setTimeout(()=>{$('toast').hidden=true},2300)
}
function buttonLabel(row){
  return (bookmarks.has(row.id)?'Remove from saved':'Save')+' · '+row.fullName
}
function bookmarkCount(){
  const count=items.reduce((n,r)=>n+bookmarks.has(r.id),0)
  $('saved-count').textContent=num(count)
  $('saved-count').hidden=!count
}
function renderCard(row) {
  const [owner,name]=row.fullName.split('/'), label=escapeText(buttonLabel(row))
  const description=row.description || (row.topics.length ? row.topics.join(' · ') : 'No description provided on GitHub.')
  const last=row.updatedAt?'Last push '+date(row.updatedAt):''
  const lang=row.language?'<span class="lang" style="--color:'+(palette[row.language]||'#959ba3')+'"><span>'+escapeText(row.language)+'</span></span>':''
  const labelId=escapeText(licenceLabel(licenceId(row)))
  const badge='<button class="tag licence-tag" data-licence="'+row.id+'" aria-haspopup="dialog" aria-label="Licence details for '+escapeText(row.fullName)+' · '+labelId+'">'+icon('scale')+labelId+'</button>'
  const tags=row.categories.map(cat=>'<span class="tag '+cat+'">'+codes[cat]+'</span>').join('')
  return '<article class="card">'+
    '<div class="card-head"><div class="avatar" aria-hidden="true">'+escapeText(owner[0].toUpperCase())+'<img alt="" width="44" height="44" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="https://avatars.githubusercontent.com/'+encodeURIComponent(owner)+'?size=96"></div>'+
    '<div class="title"><span class="owner">'+escapeText(owner)+'</span><h2><a href="'+escapeText(row.url)+'" target="_blank" rel="noopener noreferrer" title="'+escapeText(row.fullName)+' · Open on GitHub" aria-label="'+escapeText(row.fullName)+' on GitHub">'+escapeText(name)+'</a></h2></div>'+
    '<button class="bookmark" data-id="'+row.id+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+bookmarks.has(row.id)+'">'+icon('save')+'</button></div>'+
    '<p class="desc" dir="auto">'+escapeText(description)+'</p>'+
    '<div class="badges">'+tags+badge+(row.archived?'<span class="tag">Archived</span>':'')+(row.fork?'<span class="tag">Fork</span>':'')+'</div>'+
    '<div class="stats"><span class="stat stars" aria-label="'+num(row.stars)+' stars">'+icon('star')+short(row.stars)+'</span>'+
    '<span class="stat" aria-label="'+num(row.forks)+' forks">'+icon('fork')+short(row.forks)+'</span>'+lang+'</div>'+
    (order.value==='updated'&&last?'<small class="pushed">'+last+'</small>':'')+'</article>'
}
function categoryBar(rows){
  const count=Object.fromEntries(Object.keys(codes).map(c=>[c,0]))
  count.all=rows.length
  rows.forEach(r=>r.categories.forEach(c=>count[c]++))
  for(const button of $('categories').children) {
    const k=button.dataset.category
    pressed(button,category===k)
    button.querySelector('span').textContent=num(count[k])
  }
}
function pagination(total){
  const btn=(p,title,body,off=false)=>'<button class="page" data-page="'+p+'" aria-label="'+title+'"'+(off?' disabled':'')+(p===page?' aria-current="page"':'')+'>'+body+'</button>'
  let html=''
  if(total>1){
    html+=btn(page-1,'Previous page',icon('prev'),page===1)
    const start=Math.min(Math.max(2,page-1),total-3),end=Math.max(Math.min(total-1,page+1),4)
    for(let n=1;n<=total;n++){
      if(n===1 || n===total || (n>=start && n<=end)) html+=btn(n,'Page '+n,n)
      else if(n===2 || n===total-1) html+='<span>…</span>'
    }
    html+=btn(page+1,'Next page',icon('next'),page===total)
  }
  $('pages').innerHTML=html
}
function syncURL(){
  const url=new URL(location.href)
  url.search=''
  const params={q:query.value.trim(),category:category==='all'?'':category,lang:language.value,license:licence.value,sort:order.value==='stars'?'':order.value,page:page>1?page:'',saved:saved?'1':''}
  for(const [k,v] of Object.entries(params)) if(v) url.searchParams.set(k,v)
  if(location.href!==url.href) history.replaceState(null,'',url)
}
function render(){
  const words=normalize(query.value.trim()).split(/\s+/).filter(Boolean)
  const base=items.filter(r=>(!saved||bookmarks.has(r.id)) && (!language.value||(r.language||'Unknown')===language.value) && (!licence.value||licenceId(r)===licence.value) && words.every(w=>r.search.includes(w)))
  categoryBar(base)
  const rows=category==='all'?base:base.filter(r=>r.categories.includes(category))
  if(order.value==='updated') rows.sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''))
  if(order.value==='name') rows.sort((a,b)=>a.fullName.split('/')[1].localeCompare(b.fullName.split('/')[1],'en'))
  if(order.value==='forks') rows.sort((a,b)=>b.forks-a.forks)
  pressed($('explore'),!saved); pressed($('saved'),saved)
  pressed($('grid'),view==='grid');pressed($('list'),view==='list')
  const pages=Math.ceil(rows.length/perPage)
  page=Math.min(page,pages||1)
  const description=num(rows.length)+(saved?' saved':'')+(rows.length===1?' repository':' repositories')
  const filtered=!!(words.length||language.value||licence.value||category!=='all')
  $('context').hidden=!(filtered||saved)
  $('reset').hidden=!filtered
  $('result-text').textContent=description
  $('announcement').textContent=description+(pages?' · Page '+page+' of '+pages:'')
  results.className=view
  const emptySaved=saved&&!items.some(r=>bookmarks.has(r.id))
  results.innerHTML=rows.length?rows.slice((page-1)*perPage,page*perPage).map(renderCard).join(''):
    '<div class="empty"><h2>'+(emptySaved?'No saved repositories':'No matches')+'</h2><p>'+(emptySaved?'Use the bookmark on any project to save it in this browser.':'Try a different search or clear the selected filters.')+'</p><button id="empty-action">'+(emptySaved?'Explore projects':'Clear filters')+'</button></div>'
  if(!rows.length)$('empty-action').onclick=()=>reset(emptySaved?false:saved)
  results.setAttribute('aria-busy','false')
  pagination(pages)
  syncURL()
}
function start(event){page=1;render();if(event?.type!=='input')revealCards()}
function reset(toSaved){
  saved=toSaved;category='all';language.value='';licence.value='';query.value='';order.value='stars'
  start();$('categories').scrollLeft=0
}
function setup(data){
  const params=new URLSearchParams(location.search)
  items=data.repositories.filter(r=>r.stars>=10000 && /^https:\/\/github\.com\/[a-z\d_-]+\/[a-z\d._-]+$/i.test(r.url) && r.url==='https://github.com/'+r.fullName)
  if(!items.length) throw Error('Empty index')
  items.sort((a,b)=>b.stars-a.stars)
  const languages=new Map(), licences=new Map()
  for(const r of items){
    const l=r.language||'Unknown'
    licences.set(licenceId(r),(licences.get(licenceId(r))||0)+1)
    languages.set(l,(languages.get(l)||0)+1)
    r.search=normalize([r.fullName,r.description,r.language,...r.topics,...r.categories.map(c=>codes[c])].join(' '))
  }
  for(const [l,n] of [...languages].sort((a,b)=>a[0].localeCompare(b[0]))) language.add(new Option(l+' ('+num(n)+')',l))
  for(const [id,n] of [...licences].sort(([a],[b])=>a==='unknown'?1:b==='unknown'?-1:a.localeCompare(b))) licence.add(new Option(licenceLabel(id)+' ('+num(n)+')',id))
  if(licences.has(params.get('license')))licence.value=params.get('license')
  $('total').textContent=num(items.length)
  $('date').textContent='Updated '+date(data.generatedAt)
  $('method-text').textContent='On '+date(data.generatedAt)+', '+num(items.length)+' of the '+num(data.scanned)+' public repositories we checked matched at least one of the five categories.'
  $('categories').innerHTML=Object.entries(codes).map(([k,v])=>'<button class="chip" data-category="'+k+'">'+icon(k)+v+'<span></span></button>').join('')
  category=Object.hasOwn(codes,params.get('category'))?params.get('category'):'all'
  query.value=(params.get('q')||'').slice(0,160)
  if(languages.has(params.get('lang')))language.value=params.get('lang')
  if(['stars','forks','name','updated'].includes(params.get('sort')))order.value=params.get('sort')
  saved=params.get('saved')==='1'
  page=Math.max(1,parseInt(params.get('page'),10)||1)
  bookmarkCount()
  render()
  revealCards()
  if(category!=='all')$('categories').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
  query.oninput=start;language.onchange=start;licence.onchange=start;order.onchange=start
  $('explore').onclick=()=>reset(false);$('saved').onclick=()=>reset(true)
  $('reset').onclick=()=>reset(saved)
  for(const v of ['grid','list'])$(v).onclick=()=>{if(view===v)return;view=v;setItem('view',v);render();revealCards()}
  $('categories').onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    category=category===b.dataset.category?'all':b.dataset.category
    start()
    $('categories').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'})
  }
  results.onclick=e=>{
    const link=e.target.closest('[data-licence]')
    if(link)return showLicence(items.find(r=>r.id===Number(link.dataset.licence)))
    const b=e.target.closest('.bookmark')
    if(!b)return
    const id=Number(b.dataset.id),r=items.find(r=>r.id===id)
    const adding=!bookmarks.has(id)
    if(adding)bookmarks.add(id);else bookmarks.delete(id)
    const persisted=setItem('saved',[...bookmarks])
    bookmarkCount()
    pressed(b,adding);b.title=buttonLabel(r);b.setAttribute('aria-label',b.title)
    if(!saved && !reducedMotion?.matches){
      b.querySelector('svg').animate?.([
        {transform:'scale(1)'},{transform:'scale(.76)',offset:.22},
        {transform:adding?'scale(1.25) rotate(-8deg)':'scale(1.1)',offset:.58},
        {transform:'scale(1)'}
      ],{duration:320,easing:'ease-out'})
    }
    if(saved)render()
    notify(!persisted?'Browser storage unavailable. Changes last for this visit.':adding?'Saved to this browser':'Removed from saved')
  }
  $('pages').onclick=e=>{
    const button=e.target.closest('button')
    if(!button||button.disabled)return
    page=Number(button.dataset.page)
    render();$('catalog').scrollIntoView({block:'start'})
    revealCards()
    results.querySelector('a')?.focus({preventScroll:true})
  }
}
$('about').onclick=()=>$('method').showModal()
$('method').querySelector('.close').onclick=()=>$('method').close()
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!$('method').open&&!terms.open&&!['INPUT','SELECT'].includes(e.target.tagName)){
    e.preventDefault();query.focus()
  }
})
results.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true)
fetch('data/catalog.json').then(res=>{
  if(!res.ok)throw Error('HTTP '+res.status)
  return res.json()
}).then(setup).catch(err=>{
  console.error(err)
  results.setAttribute('aria-busy','false')
  results.innerHTML='<div class="empty"><h2>Could not load the index</h2><p>Check your connection and try again.</p><button id="retry">Try again</button></div>'
  $('retry').onclick=()=>location.reload()
})
