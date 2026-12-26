const DAYS=["Sun","Mon","Tue","Wed","Thu"];
const INGR=[
  {id:"chicken",label:"Chicken"},{id:"beef",label:"Beef"},
  {id:"shrimp",label:"Shrimp"},{id:"salmon",label:"Salmon"},
  {id:"veggie",label:"No meat"},{id:"pasta",label:"Pasta"},
  {id:"noodles",label:"Noodles"},{id:"cheese",label:"Cheese"},
  {id:"spicy",label:"Spicy"},
];

let weekNum=0,filters=new Set(),overrides={},isCustom=false,expandedIdx=null,catExpandedIdx=null;

function esc(s){const d=document.createElement('span');d.textContent=s;return d.innerHTML}
function howHTML(r){
  const h=HOW[r.n];if(!h)return'';
  const li=a=>a.map(x=>`<li>${esc(x)}</li>`).join('');
  return`<div class="how"><h4>Ingredients</h4><ul>${li(h.i)}</ul><h4>Method</h4><ol>${li(h.s)}</ol>${h.note?`<p><em>${esc(h.note)}</em></p>`:''}</div>`;
}
function getDomain(url){try{return new URL(url).hostname.replace(/^www\./,'')}catch{return''}}
function filtered(pool){
  if(!filters.size)return pool.map((_,i)=>i);
  return pool.map((_,i)=>i).filter(i=>pool[i].tags&&pool[i].tags.some(t=>filters.has(t)));
}

function applyDark(){
  const isDark=window.matchMedia('(prefers-color-scheme:dark)').matches||
    document.documentElement.dataset.theme==='dark';
  document.documentElement.classList.toggle('dark',isDark);
}
window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change',applyDark);
new MutationObserver(applyDark).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

function renderChips(){
  document.getElementById('chips').innerHTML=INGR.map(i=>
    `<button class="chip${filters.has(i.id)?' on':''}" data-id="${i.id}">${i.label}</button>`
  ).join('');
  const m=filtered(MIDWEEK).length,s=filtered(SATURDAY).length;
  document.getElementById('match-ct').textContent=filters.size?`${m+s} match`:'';
}
document.getElementById('chips').addEventListener('click',e=>{
  const b=e.target.closest('.chip');if(!b)return;
  const id=b.dataset.id;
  if(filters.has(id))filters.delete(id);else filters.add(id);
  overrides={};isCustom=false;expandedIdx=null;catExpandedIdx=null;
  renderChips();renderWeek();renderAllMid();
});

function computeWeek(){
  const hasFilt=filters.size>0;
  const mp=filtered(MIDWEEK),sp=filtered(SATURDAY);
  const days=[];
  for(let i=0;i<5;i++){
    if(overrides[i]!==undefined&&(!hasFilt||mp.includes(overrides[i])))days.push(overrides[i]);
    else if(!hasFilt&&!isCustom)days.push(WEEKS[weekNum].mid[i]);
    else if(mp.length)days.push(mp[(weekNum*5+i)%mp.length]);
    else days.push(null);
  }
  let sat;
  if(overrides[5]!==undefined&&(!hasFilt||sp.includes(overrides[5])))sat=overrides[5];
  else if(!hasFilt&&!isCustom)sat=WEEKS[weekNum].sat;
  else if(sp.length)sat=sp[weekNum%sp.length];
  else sat=null;
  return{days,sat};
}

function cardHTML(dayName,r,idx,isSat){
  const tl=typeof r.t==='string'?r.t:r.t+' min';
  const domain=getDomain(r.url);
  const isExp=expandedIdx===idx;
  return`<div class="day-card${isSat?' is-sat':''}${isExp?' expanded':''}" data-idx="${idx}" onclick="toggleDetail(${idx},event)">
    <div class="card-row">
      <span class="day-label">${dayName}</span>
      <div class="card-mid">
        <div class="card-name">${r.url?`<a href="${r.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(r.n)}</a>`:esc(r.n)}</div>
        <div class="card-desc">${esc(r.d)}</div>
      </div>
      <div class="card-right">
        <span class="card-time${isSat?' is-sat':''}">${tl}</span>
        <div class="card-tags">${r.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>
      </div>
      <button class="shuffle-btn" onclick="shuffle(${idx},event)" aria-label="Different recipe">\u21bb</button>
    </div>
    <div class="card-detail"><div>
      <div class="detail-inner">
        <div class="meta-grid">
          <div><span class="meta-label">Prep time</span><span class="meta-val">${tl}</span></div>
          <div><span class="meta-label">Source</span><span class="meta-val">${domain||'Family recipe'}</span></div>
          <div><span class="meta-label">Category</span><span class="meta-val">${r.tags.join(' \u00b7 ')}</span></div>
        </div>
        <p class="detail-desc">${esc(r.d)}</p>
        ${howHTML(r)}
        ${r.url?`<a class="detail-link" href="${r.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Open recipe \u2192</a>`:''}
      </div>
    </div></div>
  </div>`;
}

function catCardHTML(r,ri){
  const tl=typeof r.t==='string'?r.t:r.t+' min';
  const domain=getDomain(r.url);
  const isExp=catExpandedIdx===ri;
  const num=String(ri+1).padStart(2,'0');
  return`<div class="day-card${isExp?' expanded':''}" data-cat="${ri}" onclick="toggleCatDetail(${ri},event)" style="animation-delay:${Math.min(ri*.03,.4).toFixed(2)}s">
    <div class="card-row">
      <span class="day-label">${num}</span>
      <div class="card-mid">
        <div class="card-name">${r.url?`<a href="${r.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${esc(r.n)}</a>`:esc(r.n)}</div>
        <div class="card-desc">${esc(r.d)}</div>
      </div>
      <div class="card-right">
        <span class="card-time">${tl}</span>
        <div class="card-tags">${r.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div>
      </div>
    </div>
    <div class="card-detail"><div>
      <div class="detail-inner">
        <div class="meta-grid">
          <div><span class="meta-label">Prep time</span><span class="meta-val">${tl}</span></div>
          <div><span class="meta-label">Source</span><span class="meta-val">${domain||'Family recipe'}</span></div>
          <div><span class="meta-label">Category</span><span class="meta-val">${r.tags.join(' \u00b7 ')}</span></div>
        </div>
        <p class="detail-desc">${esc(r.d)}</p>
        ${howHTML(r)}
        ${r.url?`<a class="detail-link" href="${r.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Open recipe \u2192</a>`:''}
      </div>
    </div></div>
  </div>`;
}

function emptyHTML(dayName,idx){
  return`<div class="day-card" data-idx="${idx}" style="opacity:.4">
    <div class="card-row">
      <span class="day-label">${dayName}</span>
      <div class="card-mid">
        <div class="card-name">No match</div>
        <div class="card-desc">Try different ingredients</div>
      </div>
    </div>
  </div>`;
}

function renderWeek(){
  const w=computeWeek();
  let h='';
  for(let i=0;i<5;i++){
    const r=w.days[i]!==null?MIDWEEK[w.days[i]]:null;
    h+=r?cardHTML(DAYS[i],r,i,false):emptyHTML(DAYS[i],i);
  }
  h+=w.sat!==null?cardHTML('Sat',SATURDAY[w.sat],5,true):emptyHTML('Sat',5);
  document.getElementById('days').innerHTML=h;

  const numStr=isCustom?'\u2022\u2022':(weekNum+1<10?'0'+(weekNum+1):''+(weekNum+1));
  document.getElementById('week-num').textContent=numStr;
  document.getElementById('week-of').textContent=isCustom?'Custom':(weekNum+1)+' / 8';
  document.getElementById('prev').disabled=isCustom||weekNum===0;
  document.getElementById('next').disabled=isCustom||weekNum===7;
}

function renderAllMid(){
  const pool=filtered(MIDWEEK);
  let h='';
  pool.forEach(i=>{h+=catCardHTML(MIDWEEK[i],i)});
  document.getElementById('all-mid').innerHTML=h;
  document.getElementById('mid-count').textContent=pool.length+' recipes';
}

function toggleDetail(idx,e){
  if(e.target.closest('.shuffle-btn')||e.target.closest('a'))return;
  expandedIdx=expandedIdx===idx?null:idx;
  renderWeek();
}

function toggleCatDetail(ri,e){
  if(e.target.closest('a'))return;
  catExpandedIdx=catExpandedIdx===ri?null:ri;
  renderAllMid();
}

function shuffle(idx,e){
  e.stopPropagation();
  const pool=idx<5?filtered(MIDWEEK):filtered(SATURDAY);
  if(pool.length<=1)return;
  const w=computeWeek();
  const cur=idx<5?w.days[idx]:w.sat;
  const ci=pool.indexOf(cur);
  overrides[idx]=pool[(ci+1)%pool.length];
  renderWeek();
}

function newMenu(){
  isCustom=true;overrides={};
  const mp=filtered(MIDWEEK),sp=filtered(SATURDAY);
  const shuffled=[...mp].sort(()=>Math.random()-.5);
  for(let i=0;i<5;i++){
    if(i<shuffled.length)overrides[i]=shuffled[i];
  }
  if(sp.length)overrides[5]=sp[Math.floor(Math.random()*sp.length)];
  expandedIdx=null;renderWeek();
}

document.getElementById('prev').onclick=()=>{if(!isCustom&&weekNum>0){weekNum--;overrides={};expandedIdx=null;renderWeek()}};
document.getElementById('next').onclick=()=>{if(!isCustom&&weekNum<7){weekNum++;overrides={};expandedIdx=null;renderWeek()}};
document.getElementById('new-menu').onclick=newMenu;

document.getElementById('tabs').addEventListener('click',e=>{
  const b=e.target.closest('button[data-tab]');if(!b)return;
  document.querySelectorAll('#tabs button').forEach(t=>t.classList.remove('on'));
  b.classList.add('on');
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('on'));
  document.getElementById('v-'+b.dataset.tab).classList.add('on');
});

function renderCatalog(){
  let h='';
  SATURDAY.forEach((r,i)=>{
    h+=`<a class="recipe-row" href="${r.url}" target="_blank" rel="noopener">
      <span class="row-num">${i+1}</span>
      <div class="row-mid"><div class="row-name">${esc(r.n)}</div><div class="row-desc">${esc(r.d)}</div>
      <div class="row-tags">${r.tags.map(t=>`<span class="tag">${t}</span>`).join('')}</div></div>
      <div class="row-right"><span class="row-time is-sat">${r.t}</span></div></a>`;
  });
  document.getElementById('sat-list').innerHTML=h;

  h='';
  PORK.forEach((r,i)=>{
    h+=`<a class="recipe-row" href="${r.url}" target="_blank" rel="noopener">
      <span class="row-num">${i+1}</span>
      <div class="row-mid"><div class="row-name">${esc(r.n)}</div><div class="row-desc">${esc(r.d)}</div></div></a>`;
  });
  document.getElementById('pork-list').innerHTML=h;
}

