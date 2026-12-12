const search = (() => {
  const dialog = $('#finder');
  dialog.innerHTML = `<div class="field">${icon('search', 22)}
        <input type="search" aria-label="Search the blog" placeholder="Search the blog…" autocomplete="off">
        <button data-dismiss class="tool" aria-label="Close">${icon('close', 20)}</button>
        </div><div class="matches"><div role="status" class="search-caption"></div><div id="results"></div></div>`;
  const input = $('input', dialog);
  const status = $('[role=status]', dialog);
  const results = $('#results', dialog);
  const normalize = (text) =>
    text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-');
  const dates = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const batch = 30;
  let index, loadingIndex, loadingText, fullText, hits, shown;

  async function json(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Search unavailable');
    return response.json();
  }
  function getIndex() {
    return (loadingIndex ??= json('/night/search.json')
      .then((data) => {
        for (const hit of [...data.other, ...data.writing]) {
          hit.key = normalize(hit.title + ' ' + (hit.description || ''));
        }
        index = data;
        return data;
      })
      .catch((error) => {
        loadingIndex = null;
        throw error;
      }));
  }
  function loadText() {
    loadingText = json('/night/text.json')
      .then((data) => {
        fullText = Object.fromEntries(Object.entries(data).map(([url, text]) => [url, normalize(text)]));
        if (dialog.open) update();
      })
      .catch(() => {
        if (dialog.open) status.textContent += ' · Full text unavailable';
        loadingText = null;
      });
  }
  function more(focus = false) {
    $('.search-more', results)?.remove();
    const start = shown;
    for (const hit of hits.slice(shown, shown + batch)) {
      const link = document.createElement('a');
      link.className = 'result';
      link.href = hit.url;
      link.innerHTML = icon(hit.type) + '<span></span><small></small>';
      $('span', link).textContent = hit.title;
      $('small', link).textContent = hit.date
        ? dates.format(new Date(hit.date))
        : hit.type === 'camera'
          ? 'Photo'
          : 'Project';
      results.append(link);
      shown++;
    }
    if (shown < hits.length) {
      const button = document.createElement('button');
      button.className = 'search-more';
      button.textContent = 'More results';
      button.onclick = () => more(true);
      results.append(button);
    }
    if (focus) results.children[start]?.focus();
  }
  function update() {
    if (!index) return;
    const term = normalize(input.value.trim());
    const direct = (hit) => hit.key.includes(term);
    hits = term
      ? [...index.other.filter(direct), ...index.writing.filter(direct)]
      : index.writing.slice(0, 6);
    if (term && !loadingText) loadText();
    if (term && fullText) {
      hits.push(...index.writing.filter((hit) => !direct(hit) && fullText[hit.url]?.includes(term)));
    }
    status.textContent = term
      ? `${hits.length} result${hits.length === 1 ? '' : 's'}${fullText ? '' : ' · Searching articles…'}`
      : 'Recent writing';
    results.replaceChildren();
    $('.matches', dialog).scrollTop = 0;
    shown = 0;
    more();
    if (!hits.length && fullText) results.textContent = 'No matches. Try “film” or “Miniroll”.';
  }
  function unavailable() {
    status.textContent = 'Search unavailable';
    results.innerHTML = '<a class="more" href="/archive/">Browse the full archive</a>';
  }
  async function open() {
    input.value = '';
    status.textContent = 'Loading…';
    results.replaceChildren();
    dialog.showModal();
    input.focus();
    try {
      await getIndex();
      update();
    } catch {
      unavailable();
    }
  }
  async function random() {
    try {
      const { writing } = await getIndex();
      const hit = writing[Math.floor(Math.random() * writing.length)];
      if (room.playing) await window.visit(hit.url);
      else location.assign(hit.url);
    } catch {
      location.assign('/archive/');
    }
  }
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing) $('.result', dialog)?.click();
  });
  return { open, random };
})();
