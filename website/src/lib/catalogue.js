import results from '../data/records.json';
import acoustic from '../data/acoustic-works.json';
import oldWorkLinks from '../data/legacy-work-links.json';
import additional from '../data/showcase.json';
import archiveWorks from '../data/archive-works.json';
import manuscripts from '../data/manuscript-works.json';
import taxonomy from '../data/taxonomy.json';
import olderArchives from '../data/legacy-archives.json';
import internalEvaluations from '../data/internal-evaluations.json';
import mechanismFigures from '../data/mechanism-figures.json';

export const languages = ['en', 'zh'];
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const href = (part = '') => `${base}/${part}`;
export const url = (lang, part = '') => href((lang === 'zh' ? 'zh/' : '') + part);
export const tr = (lang, en, zh) => lang === 'zh' ? zh : en;
export const repository = 'https://github.com/liuxian201812/Torchbearer';
export const paperTitle = 'An autonomous theoretical research system with persistent scientific memory';
export const contactEmail = import.meta.env.PUBLIC_COLLABORATION_EMAIL?.trim() || 'wenjiaxu@mail.ustc.edu.cn';
export const verified = work => work.verification === 'human_verified';
export const status = (work, lang) => verified(work) ? tr(lang,'Human-verified','已被人类核验') : tr(lang,'Unverified','未核验');
const mostWorksFirst = (left, right) => right.count - left.count;
const fields = taxonomy.map(field => {
  const directions = field.directions.map(direction => ({
    ...direction,
    count: direction.works.length
  })).sort(mostWorksFirst);
  const members = new Set(directions.flatMap(direction => direction.works));
  return {...field, directions, count: members.size};
}).sort(mostWorksFirst);

function label({id, en, zh, count}) {
  return {id, en, zh, count};
}
export const categoryLabel = (node, lang) =>
  lang === 'zh' ? `${node.zh}（${node.count}）` : `${node.en} (${node.count})`;

const pathsByWork = new Map();
for (const field of fields) {
  for (const direction of field.directions) {
    const trail = [label(field), label(direction)];
    for (const workId of direction.works) {
      if (!pathsByWork.has(workId)) pathsByWork.set(workId, []);
      pathsByWork.get(workId).push(trail);
    }
  }
}
export const works = [...results, ...additional, ...archiveWorks, ...manuscripts, ...acoustic].map(work => ({
  ...work,
  ...mechanismFigures[work.id],
  zh:{...work.zh,...mechanismFigures[work.id]?.zh},
  taxonomy:pathsByWork.get(work.id),
  internalEvaluation:internalEvaluations.evaluations[work.id]
}));
export const localWork = (work, lang) => lang === 'en' ? work : {...work, ...work.zh};
export const workUrl = (work, lang) => url(lang, `work/${work.id}/`);
export const taxonomyPath = trail => 'fields/' + trail.map(entry => entry.id).join('/') + '/';
export const trailsFor = work => work.taxonomy;
export const trailFor = work => trailsFor(work)[0];
const startsWith = (path, prefix) => prefix.every((node, i) => path[i].id === node.id);
export const filterTrail = (records, prefix) => records.filter(work => trailsFor(work).some(path => startsWith(path, prefix)));
export function uniqueNodes(records, depth, parentTrail = []) {
  const candidates = depth === 0
    ? fields
    : fields.find(field => field.id === parentTrail[0].id).directions;
  return candidates.filter(node =>
    records.some(work => trailsFor(work).some(trail =>
      startsWith(trail, parentTrail) && trail[depth].id === node.id
    ))
  ).map(label);
}
export function figureSrc(work) {
  return href(work.highlightFigure || `figures/panel-${work.figurePanel}.svg`);
}

export function pageEntries() {
  const entries=[{path:'',view:'home'},{path:'about/',view:'about'}];
  for(const work of works) {
    entries.push({path:`work/${work.id}/`,view:'work',record:work});
  }
  for (const [path, id] of Object.entries(oldWorkLinks)) {
    entries.push({path, view:'redirect', destination:`work/${id}/`});
  }
  function addArchives(records, trail) {
    entries.push({path:taxonomyPath(trail),view:'archive',trail,records});
    if(trail.length === 2) return;
    for(const node of uniqueNodes(records,trail.length,trail)) {
      const next=[...trail,node];
      addArchives(filterTrail(records,next),next);
    }
  }
  for(const node of uniqueNodes(works,0)) addArchives(filterTrail(works,[node]),[node]);
  for (const [path, destination] of Object.entries(olderArchives)) {
    entries.push({path: path + '/', view:'redirect', destination});
  }
  return entries;
}
