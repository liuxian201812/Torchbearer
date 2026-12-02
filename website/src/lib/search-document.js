// Both languages use the same index and rank the same set of works.
export function searchDocument(work) {
  const editions = [work, work.zh];
  const text = (keys) => editions.flatMap(edition => keys.map(key => edition[key] || '')).join(' ');
  const areas = work.taxonomy.flatMap(trail => trail.flatMap(node => [node.en, node.zh]));
  const details = editions.flatMap(edition => (edition.publicDetails || []).map(section => section.text));
  return {
    id: work.id,
    title: text(['title']),
    area: [...new Set(areas)].join(' '),
    summary: text(['summary','question']),
    body: [text(['result','context','interpretation','methodsText']), ...details].join(' ')
  };
}
