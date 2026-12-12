import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function setup(theme = 'light', dark = false) {
  const players = [
    'https://embed.music.apple.com/us/album/606661046',
    'https://open.spotify.com/embed/album/0Lr4kGOYn9l83EjuK6cZFQ',
  ].map((src) => ({
    value: src,
    reloads: 0,
    get src() {
      return this.value;
    },
    set src(value) {
      this.value = value;
      this.reloads++;
    },
  }));
  const system = {
    matches: dark,
    addEventListener(event, callback) {
      this.change = callback;
    },
  };
  const saved = { 'theme-preference': theme };
  const tab = {};
  const storage = (values) => ({
    getItem: (key) => values[key] ?? null,
    setItem(key, value) {
      values[key] = value;
    },
    removeItem(key) {
      delete values[key];
    },
  });
  let now = Date.UTC(2026, 11, 12, 12);
  class TestDate extends Date {
    static now() {
      return now;
    }
  }
  const listeners = {};
  const root = { dataset: {}, style: {} };
  const code = ['night/zones', 'night/solar', 'theme']
    .map((name) => readFileSync(new URL('../assets/js/' + name + '.js', import.meta.url), 'utf8'))
    .join('\n;\n');
  const sun = runInNewContext(code + '\nmountEmbeds(); sunlight', {
    URL,
    Date: TestDate,
    matchMedia: () => system,
    setInterval() {},
    localStorage: storage(saved),
    sessionStorage: storage(tab),
    CustomEvent: class {
      constructor(type, init) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    dispatchEvent(event) {
      listeners[event.type]?.(event);
    },
    document: {
      documentElement: root,
      addEventListener() {},
      querySelector: (selector) => (selector.startsWith('meta') ? {} : null),
      querySelectorAll: (selector) => (selector.includes('.music-player iframe') ? players : []),
    },
  });
  return {
    players,
    system,
    saved,
    tab,
    sun,
    select: sun.choose,
    at(ms) {
      now = ms;
      sun.refresh();
    },
  };
}

test('saved appearance sets the player themes on initial load', () => {
  const { players } = setup('dark');
  assert.equal(new URL(players[0].src).searchParams.get('theme'), 'dark');
  assert.equal(new URL(players[1].src).searchParams.get('theme'), '0');
});

test('switching appearance updates both players and persists the site setting', () => {
  const { players, select, saved } = setup('dark');
  select('light');
  assert.equal(new URL(players[0].src).searchParams.get('theme'), 'light');
  assert.equal(new URL(players[1].src).searchParams.has('theme'), false);
  assert.equal(saved['night-shift.appearance'], 'light');
});

test('System follows OS changes while explicit appearance ignores them', () => {
  const { players, system, select } = setup('auto', true);
  assert.equal(new URL(players[0].src).searchParams.get('theme'), 'dark');
  system.matches = false;
  system.change();
  assert.equal(new URL(players[0].src).searchParams.get('theme'), 'light');
  select('dark');
  system.change();
  assert.equal(new URL(players[0].src).searchParams.get('theme'), 'dark');
});

test('the same resolved mode does not reload a playing iframe', () => {
  const { players, select, system } = setup('light');
  const reloads = players.map((player) => player.reloads);
  select('system');
  system.change();
  assert.deepEqual(
    players.map((player) => player.reloads),
    reloads,
  );
});

test('Sun mode changes theme at dawn and dusk, with rounded tab-local coordinates', () => {
  const { sun, players, at, saved, tab } = setup(null);
  assert.equal(sun.current.preference, 'sun');
  sun.locate([51.5023, -0.107]);
  const { rise, set } = sun.current.sun;
  assert.ok(rise < set);
  assert.equal(saved['night-shift.area'], undefined);
  assert.deepEqual(JSON.parse(tab['night-shift.area']), [51.5, -0.1]);
  assert.equal(sun.current.located, true);
  for (const [time, phase, mode] of [
    [rise - 31 * 60000, 'night', 'dark'],
    [rise, 'sunrise', 'light'],
    [rise + 31 * 60000, 'day', 'light'],
    [set, 'sunset', 'dark'],
    [set + 31 * 60000, 'night', 'dark'],
  ]) {
    at(time);
    assert.equal(sun.current.phase, phase);
    assert.equal(new URL(players[0].src).searchParams.get('theme'), mode);
  }
  sun.locate(null);
  assert.equal(tab['night-shift.area'], undefined);
  assert.equal(sun.current.located, false);
});

test('Fixed sunrise and sunset override polar day and night', () => {
  const { sun, select, at } = setup(null);
  sun.locate([78, 15]);
  assert.equal(sun.current.sun.rise, undefined);
  assert.equal(sun.current.phase, 'night');
  select('sunrise');
  assert.equal(sun.current.theme, 'light');
  at(Date.UTC(2026, 5, 21, 12));
  assert.equal(sun.current.phase, 'sunrise');
  select('sunset');
  assert.equal(sun.current.theme, 'dark');
  select('sun');
  assert.equal(sun.current.phase, 'day');
});
