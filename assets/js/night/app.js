function mountPage() {
  route = document.body.dataset.page;
  appearance.draw();
  room.afterPage();
  mountEmbeds();
  initLightbox();
  if ($('main pre code')) {
    if (window.hljs) window.hljs.highlightAll();
    else if (!$('script[src="/js/highlight.js"]')) {
      const script = document.createElement('script');
      script.src = '/js/highlight.js';
      document.head.append(script);
    }
  }
  for (const feed of $$('main a[href^="feed://"]')) {
    const button = document.createElement('button');
    button.className = 'feed-copy';
    const url = feed.href.replace(/^feed:/, 'https:');
    const label = icon('copy', 15) + ' Copy URL';
    button.innerHTML = label;
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        button.textContent = 'Copied';
        setTimeout(() => {
          button.innerHTML = label;
        }, 1600);
      } catch {
        const field = document.createElement('input');
        field.readOnly = true;
        field.value = url;
        button.replaceWith(field);
        field.select();
      }
    };
    feed.after(button);
  }
}

// Links normally use the browser. While sound is running, keep the same audio
// context and replace only the site markup with the next Eleventy document.
let currentPath = location.pathname + location.search;
let pending;
const pageMeta = 'link[rel=canonical],meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]';
const positions = new Map();
let pageKey = 0;
let sequence = 0;

async function visit(href, back = false) {
  const url = new URL(href, location.href);
  pending?.abort();
  const request = new AbortController();
  pending = request;
  try {
    const response = await fetch(url, { signal: request.signal });
    if (!response.ok || response.redirected || !response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('Use browser navigation');
    }
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (request.signal.aborted) return;
    const next = doc.querySelector('#site');
    // Posts containing their own active scripts need a full page load.
    if (!next || next.querySelector('script')) throw new Error('Use browser navigation');

    appearance.close();
    for (const dialog of $$('dialog[open]')) dialog.close();
    positions.set(pageKey, scrollY);
    if (!back) {
      history.scrollRestoration = 'manual';
      history.replaceState({ ...history.state, nightKey: pageKey }, '');
      history.pushState({ nightKey: ++sequence }, '', url);
    }
    pageKey = history.state?.nightKey ?? ++sequence;
    currentPath = url.pathname + url.search;
    room.beforePage();
    document.title = doc.title;
    for (const el of $$(pageMeta)) el.remove();
    document.head.append(...$$(pageMeta, doc));
    document.body.dataset.page = doc.body.dataset.page;
    if (doc.body.dataset.pageType) document.body.dataset.pageType = doc.body.dataset.pageType;
    else delete document.body.dataset.pageType;
    $('#site').replaceWith(next);
    mountPage();

    const target = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
    $('#main-content').focus({ preventScroll: true });
    if (back && positions.has(pageKey)) window.scrollTo(0, positions.get(pageKey));
    else if (target) {
      const details = target.closest('details');
      if (details) details.open = true;
      target.scrollIntoView();
    }
    else window.scrollTo(0, 0);
  } catch (error) {
    if (!request.signal.aborted) {
      if (back || url.href === location.href) location.reload();
      else location.assign(url.href);
    }
  }
}
window.visit = visit;
addEventListener('popstate', () => {
  pending?.abort();
  if (location.pathname + location.search !== currentPath) visit(location.href, true);
});

function toggleMenu() {
  const menu = $('#mobile-menu');
  const button = $('[data-menu]');
  menu.hidden = !menu.hidden;
  button.setAttribute('aria-expanded', !menu.hidden);
  button.innerHTML = icon(menu.hidden ? 'menu' : 'close', 23);
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button, a');
  if (event.defaultPrevented || !button) return;
  if (button.hasAttribute('data-menu')) toggleMenu();
  if (button.hasAttribute('data-search')) search.open();
  if (button.hasAttribute('data-random')) search.random();
  if (button.hasAttribute('data-dismiss')) button.closest('dialog')?.close();
  if (
    !button.matches('a[href]') ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    button.target ||
    button.hasAttribute('download')
  )
    return;
  const url = new URL(button.href, location.href);
  if (url.origin !== location.origin) return;
  if (url.pathname + url.search === currentPath) {
    button.closest('dialog')?.close();
    if (!$('#mobile-menu').hidden) toggleMenu();
    if (url.hash) return;
  }
  if (!room.playing || !url.pathname.endsWith('/') || /^\/(feed|api|text-shot)\//.test(url.pathname)) return;
  event.preventDefault();
  visit(url.href);
});

for (const dialog of [$('#finder'), $('#viewer')]) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
}
document.addEventListener('keydown', (event) => {
  if (
    event.defaultPrevented ||
    $('dialog[open]') ||
    event.target.isContentEditable ||
    event.target.matches('input,textarea,select')
  )
    return;
  if (event.key === 'Escape' && !$('#mobile-menu').hidden) {
    toggleMenu();
    $('[data-menu]').focus();
  }
  if (
    (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) ||
    (event.key === 'k' && (event.metaKey || event.ctrlKey))
  ) {
    event.preventDefault();
    search.open();
  }
});
mountPage();
