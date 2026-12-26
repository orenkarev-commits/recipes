/* Cook-from-what-you-have, grocery list, saved state. Runs after base.js. */
ING['Shoryu Ramen']=HOW['Shoryu Ramen'].i.map(x=>x.replace(/^[A-Za-z ]+: /,''));
for(const n of ["Mum\u2019s Spaghetti & Meatballs","Gabe\u2019s Shrimp Pasta","Bubala\u2019s Mushroom Skewers"])ING[n]=HOW[n].i;

const ALL=[...MIDWEEK,...SATURDAY];
const BY_NAME=Object.fromEntries(ALL.map(r=>[r.n,r]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('recipes.'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('recipes.'+k,JSON.stringify(v))}catch{}};

let have=load('have',[]),ticked=new Set(load('ticked',[]));
const week=load('week',null);
if(week){weekNum=week.weekNum;overrides=week.overrides;isCustom=week.isCustom;filters=new Set(week.filters)}

const baseRenderWeek=renderWeek;
renderWeek=function(){
  baseRenderWeek();
  save('week',{weekNum,overrides,isCustom,filters:[...filters]});
  renderShop();
};

function weekNames(){
  const w=computeWeek();
  return[...w.days.map(i=>i===null?null:MIDWEEK[i]?.n),w.sat===null?null:SATURDAY[w.sat]?.n].filter(Boolean);
}

function renderHave(){
  document.getElementById('have-chips').innerHTML=have.map((h,i)=>
    `<button class="chip on" data-i="${i}" aria-label="Remove ${esc(h)}">${esc(h)} \u00d7</button>`).join('');
  const box=document.getElementById('matches');
  if(!have.length){box.innerHTML='';return}
  const found=matchRecipes(ALL.map(r=>r.n),have);
  const partial=matchTitles(ALL,have).map(m=>{const r=BY_NAME[m.n];
    return`<div class="day-card"><div class="card-row"><span class="day-label">?</span><div class="card-mid">
      <div class="card-name">${r.url?`<a href="${r.url}" target="_blank" rel="noopener">${esc(r.n)}</a>`:esc(r.n)}</div>
      <div class="missing">Uses ${esc(m.got.join(', '))}. Full list not available, check the recipe.</div></div></div></div>`}).join('');
  box.innerHTML=found.length||partial?found.map(m=>{
    const r=BY_NAME[m.n];
    return`<div class="day-card" onclick="this.classList.toggle('expanded')">
      <div class="card-row">
        <span class="day-label">${m.got.length}/${m.got.length+m.missing.length}</span>
        <div class="card-mid"><div class="card-name">${esc(r.n)}</div>
          <div class="missing">${m.missing.length?'Missing: '+esc(m.missing.join(', ')):'You have everything'}</div></div>
      </div>
      <div class="card-detail"><div><div class="detail-inner">
        <div class="how"><h4>Ingredients</h4><ul>${ING[r.n].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
        ${HOW[r.n]?`<h4>Method</h4><ol>${HOW[r.n].s.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}</div>
        ${r.url?`<a class="detail-link" href="${r.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Open recipe \u2192</a>`:''}
      </div></div></div>
    </div>`}).join('')+partial:'<p class="hint">No recipe uses these yet. Try a main ingredient.</p>';
}

function addHave(text){
  for(const part of text.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)){
    const known=RULES.find(r=>r[0].toLowerCase()===part)?.[0]||itemsIn(part)[0]||part;
    if(!have.includes(known))have.push(known);
  }
  save('have',have);renderHave();renderShop();
}

function renderShop(){
  const names=weekNames(),list=groceryList(names);
  document.getElementById('shop-week').textContent=names.join(' \u00b7 ');
  const need=list.items.filter(i=>!have.includes(i.name)&&!STAPLES.has(i.name));
  const home=list.items.filter(i=>!need.includes(i));
  let h='',aisle=-1;
  for(const it of need){
    if(it.aisle!==aisle){aisle=it.aisle;h+=`<h3 class="aisle">${AISLES[aisle]}</h3>`}
    h+=`<label class="item"><input type="checkbox" data-item="${esc(it.name)}"${ticked.has(it.name)?' checked':''}>
      <span><b>${esc(it.name)}</b>${it.from.map(f=>`<small>${esc(f)}</small>`).join('')}</span></label>`;
  }
  if(home.length)h+=`<p class="hint">Check you have: ${esc(home.map(i=>i.name).join(', '))}</p>`;
  if(list.unknown.length)h+=`<div class="warn"><b>Also needed</b><br>${list.unknown.map(esc).join('<br>')}</div>`;
  if(list.noList.length)h+=`<div class="warn"><b>Not on this list.</b> No ingredient list could be read for these, so open the recipe: ${list.noList.map(n=>
    BY_NAME[n].url?`<a href="${BY_NAME[n].url}" target="_blank" rel="noopener">${esc(n)}</a>`:esc(n)).join(', ')}</div>`;
  document.getElementById('shop').innerHTML=h;
}

document.getElementById('have-form').addEventListener('submit',e=>{
  e.preventDefault();const i=document.getElementById('have-input');addHave(i.value);i.value='';
});
document.getElementById('have-chips').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  have.splice(+b.dataset.i,1);save('have',have);renderHave();renderShop();
});
document.getElementById('shop').addEventListener('change',e=>{
  const n=e.target.dataset.item;if(!n)return;
  e.target.checked?ticked.add(n):ticked.delete(n);save('ticked',[...ticked]);
});
document.getElementById('copy-list').addEventListener('click',async e=>{
  const list=groceryList(weekNames());
  const text=[...list.items.filter(i=>!have.includes(i.name)&&!STAPLES.has(i.name)&&!ticked.has(i.name)).map(i=>'- '+i.name),
    ...list.unknown.map(x=>'- '+x),...list.noList.map(n=>'- check recipe: '+n)].join('\n');
  try{navigator.share&&matchMedia('(pointer:coarse)').matches?await navigator.share({text}):await navigator.clipboard.writeText(text);
    e.target.textContent='Done \u2713'}catch{e.target.textContent='Could not copy'}
});

document.getElementById('known').innerHTML=RULES.map(r=>`<option value="${r[0]}">`).join('');
applyDark();renderChips();renderWeek();renderAllMid();renderCatalog();renderHave();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
