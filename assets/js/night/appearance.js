const appearance = (() => {
  const phases = { sunrise: 'Sunrise', day: 'Day', sunset: 'Sunset', night: 'Night' };
  const modes = { sunrise: 'sunrise', day: 'light', sunset: 'sunset', night: 'dark' };
  const picker = document.createElement('div');
  picker.id = 'appearance';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Appearance');
  picker.hidden = true;
  document.body.append(picker);
  const inMenu = (sel) => picker.querySelector(sel);
  const check = `<svg aria-hidden="true" class="chosen" viewBox="0 0 18 18" width="16" height="16"><path d="m3 9 4 4 8-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function sunIcon(phase) {
    const dawn = phase === 'sunrise',
      sun = phase === 'day',
      night = phase === 'night';
    const gold = sun ? '#f19a18' : dawn ? '#ee743b' : '#ff9b5e';
    const body = night
      ? '<path fill="#f6ba6b" d="M9 2h4v3h-2v5h2v3h3v2h5v3h-3v2h-3v2H8v-2H5v-2H3V8h2V5h4z"/><path fill="#ffe8a1" d="M9 2h4v3h-2v5h2v3h3v2h5v2h-8v-2h-3v-3H8V5h1z"/><path fill="#ddd0ff" d="M18 1h2v3h3v2h-3v3h-2V6h-3V4h3z"/>'
      : sun
        ? `<path fill="${gold}" d="M11 0h2v4h-2zM0 11h4v2H0zm20 0h4v2h-4zM11 20h2v4h-2zM3 3h3v3H3zm15 0h3v3h-3zM3 18h3v3H3zm15 0h3v3h-3zM9 6h6v2h3v8h-3v2H9v-2H6V8h3z"/><path fill="#ffd969" d="M9 6h6v2h1v6h-2v2H8v-2H6V8h3z"/>`
        : `<path fill="${gold}" d="M11 1h2v4h-2zM3 5h3v3H3zm15 0h3v3h-3zM8 7h8v2h2v2h2v4H4v-4h2V9h2z"/><path fill="#ffce65" d="M9 8h6v2h2v3H7v-3h2z"/><path fill="${dawn ? '#ac5474' : '#f8a7c9'}" d="M0 15h24v2H0zm4 4h16v2H4zm5 4h6v1H9z"/>`;
    return `<svg aria-hidden="true" class="sun-glyph" width="21" height="21" viewBox="0 0 24 24" shape-rendering="crispEdges">${body}</svg>`;
  }
  function label() {
    const { phase } = sunlight.current;
    return (
      sunIcon(phase) +
      `<span>${phases[phase]}</span><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6"/></svg>`
    );
  }
  function button() {
    return `<button type="button" data-appearance aria-controls="appearance" aria-expanded="false" title="Appearance" aria-label="Appearance, ${phases[sunlight.current.phase]}">${label()}</button>`;
  }
  const systemIcon = `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="2" y="3.5" width="20" height="14" rx="2"/><path d="M12 18v3M7 21h10"/></svg>`;
  const autoIcon = `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 16h20M6 20h12M3 12a9 9 0 0 1 18 0" stroke-dasharray="2 4"/><path d="M7 15a5 5 0 0 1 10 0"/></svg>`;
  const pin = `<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="6"/><path d="M10 1v4m0 10v4M1 10h4m10 0h4"/><circle cx="10" cy="10" r="1"/></svg>`;
  picker.innerHTML = `<div class="appearance-top"><h2>Appearance</h2><button type="button" data-close-theme aria-label="Close appearance">${icon('close')}</button></div>
  <div class="phase-choices">${Object.entries(phases)
    .map(
      ([key, name]) =>
        `<button type="button" data-scheme="${modes[key]}" aria-label="${name}${key === 'day' ? ', light mode' : key === 'night' ? ', dark mode' : ''}"><span class="swatch ${key}">${sunIcon(key)}</span>${name}</button>`,
    )
    .join('')}</div>
  <button class="auto-mode" type="button" data-scheme="sun">${autoIcon}Follow the sun ${check}</button>
  <button class="auto-mode" type="button" data-scheme="system">${systemIcon}Match device ${check}</button>
  <div class="sun-info">
    <div class="sun-origin"><strong></strong><small></small></div>
    <div class="sun-events"></div>
    <button class="locate" type="button" data-locate>${pin}<span></span></button>
    <p class="location-note" role="status"></p>
  </div>`;
  const locate = inMenu('[data-locate]'),
    note = inMenu('.location-note');
  let anchor,
    busy = false;
  const fmt = (ms) =>
    new Date(ms + 30000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  function draw() {
    const { sun, phase, city, source, preference, located } = sunlight.current;
    document.querySelectorAll('[data-appearance]').forEach((b) => {
      b.innerHTML = label();
      b.setAttribute('aria-label', 'Appearance, ' + phases[phase]);
    });
    for (const b of picker.querySelectorAll('[data-scheme]'))
      b.setAttribute('aria-pressed', preference === b.dataset.scheme);
    inMenu('.sun-origin strong').textContent = city;
    inMenu('.sun-origin small').textContent =
      source === 'Device' ? 'Approximate location' : source === 'Time zone' ? 'Time zone estimate' : source;
    const event = (type, ms) =>
      `<div>${sunIcon(type)}<span>${phases[type]}</span><strong>${ms ? fmt(ms) : '—'}</strong></div>`;
    inMenu('.sun-events').innerHTML =
      sun.rise || sun.set
        ? event('sunrise', sun.rise) + event('sunset', sun.set)
        : `<span>${sun.elevation >= -0.833 ? 'Midnight sun' : 'Polar night'} · No horizon crossing today</span>`;
    locate.disabled = busy;
    locate.querySelector('span').textContent = busy
      ? 'Locating…'
      : located
        ? 'Forget location'
        : 'Use my location';
    if (!note.dataset.error)
      note.textContent = located
        ? 'Rounded to 0.1° and kept in this tab.'
        : 'Use your approximate position for this tab only.';
  }
  function position() {
    if (picker.hidden) return;
    const r = anchor.getBoundingClientRect();
    picker.style.left =
      Math.max(10, Math.min(innerWidth - picker.offsetWidth - 10, r.right - picker.offsetWidth)) + 'px';
    const top = Math.max(9, Math.min(r.bottom + 12, innerHeight - picker.offsetHeight - 10));
    picker.style.top = top + 'px';
  }
  function close(restore = false) {
    if (picker.hidden) return;
    anchor.setAttribute('aria-expanded', 'false');
    picker.hidden = true;
    if (restore) anchor.focus({ preventScroll: true });
  }
  function show(b) {
    if (!picker.hidden) {
      close(true);
      return;
    }
    anchor = b;
    draw();
    picker.hidden = false;
    b.setAttribute('aria-expanded', 'true');
    picker.scrollTop = 0;
    position();
    inMenu('[aria-pressed=true]').focus({ preventScroll: true });
  }
  function unavailable(error) {
    busy = false;
    note.dataset.error = 'true';
    note.textContent =
      error?.code === 1
        ? 'Location permission is off. Using the city above.'
        : 'Location unavailable. Using the city above.';
    draw();
    position();
  }
  locate.onclick = () => {
    if (busy) return;
    delete note.dataset.error;
    if (sunlight.current.located) {
      sunlight.locate(null);
      return;
    }
    if (!navigator.geolocation) return unavailable();
    busy = true;
    draw();
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          busy = false;
          sunlight.locate([coords.latitude, coords.longitude]);
        },
        unavailable,
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 900000 },
      );
    } catch {
      unavailable();
    }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-appearance')) show(b);
    else if (b.dataset.scheme) {
      sunlight.choose(b.dataset.scheme);
      close(true);
    } else if (b.hasAttribute('data-close-theme')) close(true);
  });
  function outside(e) {
    if (!picker.hidden && !picker.contains(e.target) && !anchor.contains(e.target)) close();
  }
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('focusin', outside);
  document.addEventListener(
    'keydown',
    (e) => {
      if (picker.hidden) return;
      if (e.key === 'Escape') {
        close(true);
        e.preventDefault();
        return;
      }
      const buttons = Array.from(picker.querySelectorAll('[data-scheme]'));
      const i = buttons.indexOf(e.target);
      if (i >= 0 && ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const diff = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1;
        buttons[(i + diff + buttons.length) % buttons.length].focus();
        e.preventDefault();
      }
      if (!e.altKey && !e.ctrlKey && !e.metaKey && ['e', 'm', 'f', 'r', '/'].includes(e.key.toLowerCase()))
        e.preventDefault();
    },
    true,
  );
  addEventListener('resize', position);
  addEventListener('scroll', () => close(), { passive: true });
  addEventListener('hashchange', () => close());
  addEventListener('daylight', () => {
    draw();
    position();
  });
  return { button, close, sunIcon, draw };
})();
