// Normalize scientific names before indexing both languages. Exact spellings retain priority.
const variants = [
  ['moiré', 'moire', '摩尔超晶格', '莫爾', '莫尔'],
  ['kagome', 'kagomé', '戈薇', '笼目', '籠目'],
  ['kondo', '近藤'], ['hubbard', '哈伯德', '哈巴德'], ['berry', '贝里', '贝利', '貝里'],
  ['neutrino', '中微子'], ['dephasing', '退相干', '失相干'], ['raman', '拉曼'],
  ['superconductor', 'superconducting', 'superconductivity', '超导', '超導'],
  ['quantum bit', 'qubit', '量子比特', '量子位元'], ['phonon','声子','聲子'],
  ['chern','陈数','陳數'], ['thermal hall','热霍尔','熱霍爾'], ['valley hall','谷霍尔','谷霍爾'],
  ['fermi','费米','費米'], ['exciton','激子'], ['ising','伊辛'], ['anyon','任意子'],
  ['strontium titanate','srtio3','钛酸锶','鈦酸鍶'], ['lifshitz','利夫希茨'],
  ['sb3+','sb³⁺','三价锑','三價銻'], ['entanglement','纠缠','糾纏']
];
const strip = value => value.normalize('NFKC').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const clean = value => strip(value).replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const replacements = variants.flatMap(group => {
  const canonical = clean(group[0]);
  return [...new Set(group.map(strip))].map(term => {
    const latin = /^[a-z]/.test(term);
    const end = /[a-z0-9]$/.test(term);
    return [new RegExp((latin ? '(?<![a-z0-9])' : '') + escapeRegex(term) + (end ? '(?![a-z0-9])' : ''),'gu'),canonical];
  });
}).sort((a,b)=>b[0].source.length-a[0].source.length);
function normalize(value) {
  let s=strip(value);
  for (const [pattern, replacement] of replacements) s=s.replace(pattern,' '+replacement+' ');
  return clean(s);
}
const han = /\p{Script=Han}/u;
const segmenter = globalThis.Intl?.Segmenter ? new Intl.Segmenter('zh',{granularity:'word'}) : null;
const genericWords = new Set(['the','of','and','in','with','for','at','on','a','an','is','does','how','的','与','和','中','在','如何','可以','一个','是否','为什么']);
function queryParts(value) {
  return value.match(/\p{Script=Han}+|[\p{L}\p{N}]+/gu)?.flatMap(token => {
    if (!han.test(token) || token.length < 4 || !segmenter) return [token];
    const words=[...segmenter.segment(token)].filter(piece=>piece.isWordLike).map(piece=>piece.segment);
    return words.length>1 ? words : [token];
  }) || [];
}
// Bounded Damerau-Levenshtein (adjacent transpositions included), only for plausible word pairs.
function near(a,b,limit) {
  if (Math.abs(a.length-b.length)>limit) return false;
  let twoBack=[],prev=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++) {
    const row=[i];
    for(let j=1;j<=b.length;j++) {
      let n=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) n=Math.min(n,twoBack[j-2]+1);
      row.push(n);
    }
    if (Math.min(...row)>limit) return false;
    twoBack=prev;prev=row;
  }
  return prev[b.length]<=limit;
}
const contains=(field,term)=>han.test(term) ? field.includes(term) : (' '+field+' ').includes(' '+term+' ');
export function createWorkSearch(documents) {
  const indexed=documents.map(doc=>{
    const fields=[doc.title,doc.area,doc.summary,doc.body].map(normalize);
    const original=clean([doc.title,doc.summary,doc.area].join(' '));
    const vocabulary=[...new Set(((fields.slice(0,3).join(' ')+' '+original).match(/[a-z]{3,}/g)||[]))];
    return {id:doc.id,fields,vocabulary};
  });
  return raw=>{
    const idMatch=strip(raw).trim().match(/^(?:tb[\s_-]*w?[\s_-]*|w[\s_-]*)?0*(\d{1,3})$/);
    if(idMatch) {
      const id='TB-W'+idMatch[1].padStart(3,'0');
      return new Map(indexed.filter(doc=>doc.id===id).map(doc=>[doc.id,1000]));
    }
    const embedded=strip(raw).match(/(?<![a-z0-9])(?:tb[\s_-]*w?[\s_-]*|w[\s_-]*)0*(\d{1,3})(?![a-z0-9])/);
    const onlyId=embedded?'TB-W'+embedded[1].padStart(3,'0'):null;
    const query=normalize(embedded?strip(raw).replace(embedded[0],' '):raw);
    if(!query) return new Map(indexed.map(doc=>[doc.id,0]));
    const parts=[...new Set(queryParts(query))].filter(t=>!genericWords.has(t));
    if(!parts.length) return new Map();
    const weights=[30,12,13,5], scores=new Map();
    for(const {id,fields,vocabulary} of indexed) {
      if(onlyId && id!==onlyId) continue;
      let score=0;
      for(const term of parts) {
        let best=0;
        for(let i=0;i<fields.length;i++) {
          if(contains(fields[i],term)) best=Math.max(best,weights[i]);
          else if(term.length>=3 && !han.test(term) && (' '+fields[i]).includes(' '+term)) best=Math.max(best,weights[i]*0.72);
        }
        if(!best && /^[a-z]{4,}$/.test(term)) {
          const limit=term.length>=8?2:1;
          if(vocabulary.some(word=>near(term,word,limit))) best=4;
        }
        // A short Chinese phrase can contain one wrong character or an adjacent swap.
        if(!best && han.test(term) && term.length>=3) {
          for(const word of (fields[0]+' '+fields[2]).match(/\p{Script=Han}+/gu)||[]) {
            for(let j=0;j+term.length<=word.length;j++) {
              if(near(term,word.slice(j,j+term.length),1)) {best=3;break;}
            }
            if(best) break;
          }
        }
        if(!best) {score=0;break;}
        score+=best;
      }
      if (!score && /^\p{Script=Han}{3,12}$/u.test(query)) {
        // Segmenters may split a misspelled compound at the error. Compare the unbroken
        // phrase with title runs before returning an empty match.
        const runs=fields[0].match(/\p{Script=Han}+/gu)||[];
        const similar=runs.some(run=>{
          for(let i=0;i+query.length<=run.length;i++) {
            if(near(query,run.slice(i,i+query.length),1)) return true;
          }
          return false;
        });
        if(similar) score=3;
      }
      if(score) {
        if(contains(fields[0],query)) score+=40;
        else if(contains(fields[2],query)) score+=10;
        scores.set(id,score);
      }
    }
    return scores;
  };
}
