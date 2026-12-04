import {createWorkSearch} from './fuzzy-search.js';
import {normalizeWorkSort,sortWorkCards} from './work-sort.js';

export function mountCatalogue() {
  const input=document.getElementById('catalogue-search');
  if (!input) return;
  const list=document.getElementById('work-list');
  const cards=[...list.querySelectorAll('[data-work-id]')];
  const rank=createWorkSearch(JSON.parse(document.getElementById('catalogue-index').textContent));
  const selects=Object.fromEntries(['topic','direction','status'].map(k=>[k,document.getElementById(k+'-filter')]));
  const sort=document.getElementById('work-sort');
  const filterFields={...selects,q:input};
  const fields={...filterFields,sort};
  const empty=document.getElementById('empty'),clear=document.getElementById('reset'),count=document.getElementById('count');
  const zh=document.documentElement.lang.startsWith('zh');
  let previousQuery, scores;
  function loadFilters() {
    const params=new URLSearchParams(location.search);
    const oldTrail=params.get('subdirection')?.split('/');
    if(oldTrail?.length>=2 && !params.has('direction')) params.set('direction',oldTrail.slice(0,2).join('/'));
    for(const [key,el] of Object.entries(fields)) el.value=params.get(key)||'';
    sort.value=normalizeWorkSort(params.get('sort'));
  }
  function apply(updateUrl) {
    const {topic,direction,status}=selects;
    for(const option of direction.options) {
      option.hidden=option.disabled=Boolean(option.value && topic.value && option.dataset.topic!==topic.value);
    }
    if(direction.selectedOptions[0]?.disabled) direction.value='';
    const selectedPath=direction.value||topic.value;
    const query=input.value.trim();
    if (previousQuery!==query) {scores=rank(query);previousQuery=query;}
    let n=0;
    for(const card of cards) {
      const d=card.dataset;
      card.hidden=!(scores.has(d.workId) && (!selectedPath||d.paths.split(' ').some(path=>path===selectedPath||path.startsWith(selectedPath+'/'))) && (!status.value||status.value===d.state));
      if(!card.hidden) n++;
    }
    const order=sortWorkCards(cards,sort.value,scores);
    if(order.some((card,i)=>card!==list.children[i])) list.append(...order);
    count.textContent=zh?'共 '+n+' 项研究':n+' research '+(n===1?'work':'works');
    empty.hidden=n>0;clear.hidden=Object.values(filterFields).every(field=>!field.value);
    const next=new URL(location.href);
    for(const [key,el] of Object.entries(fields)) {
      if(el.value) next.searchParams.set(key,el.value); else next.searchParams.delete(key);
    }
    next.searchParams.delete('subdirection');
    next.searchParams.delete('collection');
    const currentParams=new URLSearchParams(location.search);
    if((updateUrl||currentParams.has('subdirection')||currentParams.has('collection')||(currentParams.get('sort')||'')!==sort.value) && location.protocol!=='file:') {
      try {history.replaceState(null,'',next);} catch {}
    }
    const link=document.querySelector('[data-language]');
    const alternate=new URL(link.href);
    alternate.search=next.search;alternate.hash=next.hash;
    if(location.protocol==='file:') alternate.searchParams.set('tb-lang',link.dataset.language);
    link.href=alternate.href;
  }
  input.addEventListener('input',event=>{if (!event.isComposing) apply(true);});
  input.addEventListener('compositionend',()=>apply(true));
  Object.values(selects).forEach(el=>el.addEventListener('change',()=>apply(true)));
  sort.addEventListener('change',()=>apply(true));
  clear.addEventListener('click',()=>{Object.values(filterFields).forEach(el=>el.value='');apply(true);input.focus();});
  window.addEventListener('popstate',()=>{loadFilters();apply(false);});
  loadFilters();apply(false);
}
