export const normalizeWorkSort = value => value === 'score-desc' ? value : '';

function internalScore(card) {
  const score = Number.parseFloat(card.dataset.internalScore);
  return Number.isFinite(score) ? score : -1;
}

export function sortWorkCards(cards, mode, relevance = new Map()) {
  // Sorting a fresh copy retains the original order of equal scores.
  if (mode === 'score-desc') {
    return [...cards].sort((left, right) => internalScore(right) - internalScore(left));
  }
  return [...cards].sort((left, right) =>
    (relevance.get(right.dataset.workId) || 0) - (relevance.get(left.dataset.workId) || 0)
  );
}

export function mountArchiveSort() {
  const select = document.getElementById('work-sort');
  const list = document.getElementById('work-list');
  if (!select || !list) return;
  const cards = [...list.querySelectorAll('[data-work-id]')];

  function loadSelection() {
    select.value = normalizeWorkSort(new URLSearchParams(location.search).get('sort'));
  }

  function apply(updateUrl) {
    const order = sortWorkCards(cards, select.value);
    if (order.some((card, index) => card !== list.children[index])) list.append(...order);

    const next = new URL(location.href);
    const previous = next.searchParams.get('sort') || '';
    if (select.value) next.searchParams.set('sort', select.value);
    else next.searchParams.delete('sort');
    if ((updateUrl || previous !== select.value) && location.protocol !== 'file:') {
      try { history.replaceState(null, '', next); } catch {}
    }

    const link = document.querySelector('[data-language]');
    const alternate = new URL(link.href);
    alternate.search = next.search;
    alternate.hash = next.hash;
    if (location.protocol === 'file:') alternate.searchParams.set('tb-lang', link.dataset.language);
    link.href = alternate.href;
  }

  select.addEventListener('change', () => apply(true));
  window.addEventListener('popstate', () => { loadSelection(); apply(false); });
  loadSelection();
  apply(false);
}
