import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function setup(theme = 'light', dark = false) {
    const players = ['https://embed.music.apple.com/us/album/606661046',
        'https://open.spotify.com/embed/album/0Lr4kGOYn9l83EjuK6cZFQ'].map(src => ({
        value: src, reloads: 0,
        get src() { return this.value; },
        set src(value) { this.value = value; this.reloads++; },
    }));
    const inputs = ['light', 'dark', 'auto'].map(value => ({
        value, checked: false, addEventListener(event, callback) { this.change = callback; },
    }));
    const system = { matches: dark, addEventListener(event, callback) { this.change = callback; } };
    const root = { dataset: { theme }, setAttribute(name, value) { this.dataset.theme = value; } };
    const saved = {};
    runInNewContext(readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8'), {
        URL, matchMedia: () => system,
        localStorage: { setItem(key, value) { saved[key] = value; } },
        document: {
            documentElement: root,
            querySelector: () => null,
            querySelectorAll: selector => selector === '.music-player iframe' ? players : inputs,
        },
    });
    return { players, system, saved, select(value) {
        const input = inputs.find(input => input.value === value);
        input.checked = true;
        input.change();
    } };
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
    assert.equal(saved['theme-preference'], 'light');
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
    const reloads = players.map(player => player.reloads);
    select('auto');
    system.change();
    assert.deepEqual(players.map(player => player.reloads), reloads);
});
