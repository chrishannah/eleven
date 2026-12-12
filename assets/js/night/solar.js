// Loaded before CSS so an explicit override also applies on the very first paint.
const sunlight = (() => {
  const root = document.documentElement;
  const media = matchMedia('(prefers-color-scheme: dark)');
  const modes = ['sun', 'system', 'sunrise', 'light', 'sunset', 'dark'];
  const key = 'night-shift.appearance',
    locationKey = 'night-shift.area';
  const minute = 60000,
    rad = Math.PI / 180;
  const { sin, cos, asin, round } = Math;
  function readPreference() {
    try {
      const value = localStorage.getItem(key);
      if (modes.includes(value)) return value;
      // Keep the choice of returning readers who used the previous theme.
      const legacy = localStorage.getItem('theme-preference');
      if (legacy === 'auto') return 'system';
      if (legacy === 'dark' || legacy === 'light') return legacy;
    } catch {}
    return 'sun';
  }
  function valid(pair) {
    return (
      Array.isArray(pair) &&
      pair.length === 2 &&
      pair.every(Number.isFinite) &&
      Math.abs(pair[0]) <= 90 &&
      Math.abs(pair[1]) <= 180
    );
  }
  function readArea() {
    try {
      const value = JSON.parse(sessionStorage.getItem(locationKey));
      if (valid(value)) return value;
    } catch {}
    return null;
  }
  let preference = readPreference(),
    area = readArea(),
    cache,
    nowState;

  // Geometric altitude, east-positive longitude. NOAA solar position equations.
  // https://gml.noaa.gov/grad/solcalc/solareqns.PDF
  // Work in UTC throughout so moving the clock for DST never moves the sun.
  function altitude(ms, lat, lon) {
    const d = new Date(ms),
      y = d.getUTCFullYear(),
      start = Date.UTC(y, 0, 1);
    const g = (2 * Math.PI * (ms - start - 720 * minute)) / (Date.UTC(y + 1, 0, 1) - start);
    const eq =
      229.18 *
      (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g));
    const tilt =
      0.006918 -
      0.399912 * cos(g) +
      0.070257 * sin(g) -
      0.006758 * cos(2 * g) +
      0.000907 * sin(2 * g) -
      0.002697 * cos(3 * g) +
      0.00148 * sin(3 * g);
    const h = rad * ((((ms / minute) % 1440) + eq) / 4 + lon - 180);
    return (
      asin(Math.min(1, Math.max(-1, sin(lat * rad) * sin(tilt) + cos(lat * rad) * cos(tilt) * cos(h)))) / rad
    );
  }

  // Bracket crossings of the apparent horizon and bisect to within a second.
  // A buffer around midnight handles twilight, short days and cross-date events.
  function events(start, end, coords) {
    const out = [];
    const above = (t) => altitude(t, ...coords) >= -0.833;
    let prior = above(start);
    for (let time = start + 5 * minute; time <= end; time += 5 * minute) {
      const next = above(time);
      if (next === prior) continue;
      let a = time - 5 * minute,
        b = time;
      while (b - a > 1000) {
        const m = (a + b) / 2;
        if (above(m) === prior) a = m;
        else b = m;
      }
      out.push({ time: round((a + b) / 2), phase: next ? 'sunrise' : 'sunset' });
      prior = next;
    }
    return out;
  }

  function getSun(ms, coords) {
    const a = new Date(ms),
      b = new Date(ms);
    a.setHours(0, 0, 0, 0);
    b.setHours(24, 0, 0, 0);
    const id = [+a, +b, ...coords].join('/');
    if (cache?.id !== id) cache = { id, list: events(+a - 60 * minute, +b + 60 * minute, coords) };
    const today = cache.list.filter((e) => e.time >= a && e.time < b);
    const closest = cache.list.reduce(
      (prev, e) => (!prev || Math.abs(e.time - ms) < Math.abs(prev.time - ms) ? e : prev),
      null,
    );
    const elevation = altitude(ms, ...coords);
    const phase =
      closest && Math.abs(closest.time - ms) < 30 * minute
        ? closest.phase
        : elevation >= -0.833
          ? 'day'
          : 'night';
    return {
      phase,
      rise: today.find((e) => e.phase === 'sunrise')?.time,
      set: today.find((e) => e.phase === 'sunset')?.time,
      elevation,
    };
  }

  function refresh() {
    const now = Date.now();
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const centre = zoneCentres[zone],
      fallback = !centre;
    const coords = area || centre || zoneCentres['Europe/London'];
    const city = area ? 'Your area' : fallback ? 'London' : zone.split('/').at(-1).replaceAll('_', ' ');
    const source = area ? 'Device' : fallback ? 'Default city' : 'Time zone';
    const sun = getSun(now, coords);
    const fixed = { light: 'day', dark: 'night', sunrise: 'sunrise', sunset: 'sunset' };
    const phase =
      preference === 'sun'
        ? sun.phase
        : preference === 'system'
          ? media.matches
            ? 'night'
            : 'day'
          : fixed[preference];
    const theme = ['day', 'sunrise'].includes(phase) ? 'light' : 'dark';
    const changed = phase !== root.dataset.phase;
    nowState = { preference, phase, theme, sun, city, source, located: !!area, now };
    root.dataset.preference = preference;
    root.dataset.phase = phase;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]').content = {
      day: '#faf9f5',
      night: '#0c0d1e',
      sunset: '#25192c',
      sunrise: '#fff5ed',
    }[phase];
    dispatchEvent(new CustomEvent('daylight', { detail: { ...nowState, changed } }));
  }
  function choose(choice) {
    if (!modes.includes(choice)) return;
    preference = choice;
    try {
      localStorage.setItem(key, choice);
    } catch {}
    refresh();
  }
  function locate(pair) {
    if (pair && !valid(pair)) return;
    area = pair?.map((n) => round(n * 10) / 10) || null;
    try {
      if (area) sessionStorage.setItem(locationKey, JSON.stringify(area));
      else sessionStorage.removeItem(locationKey);
    } catch {}
    if (area) choose('sun');
    else refresh();
  }
  addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) {
      preference = readPreference();
      refresh();
    }
  });
  media.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  addEventListener('pageshow', refresh);
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 30000);
  refresh();
  return {
    get current() {
      return nowState;
    },
    choose,
    locate,
    refresh,
  };
})();
