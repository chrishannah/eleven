import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import siteIcons from '../config/site-icons.js';

test('the site mark produces correctly sized feed, home-screen and tab icons', async t => {
    const output = await mkdtemp(join(tmpdir(), 'night-shift-icons-'));
    t.after(() => rm(output, { recursive: true, force: true }));
    let build;
    siteIcons({ on(event, handler) {
        assert.equal(event, 'eleventy.after');
        build = handler;
    } });
    await build({ directories: { input: '.', output }, outputMode: 'fs' });

    for (const [file, size] of [
        ['feed-icon.png', 144], ['apple-touch-icon.png', 180],
        ['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512],
    ]) {
        const image = await sharp(join(output, file)).metadata();
        assert.deepEqual([image.format, image.width, image.height], ['png', size, size]);
        if (file === 'apple-touch-icon.png' || file === 'icon-maskable-512.png') {
            assert.equal(image.hasAlpha, false);
        }
    }

    const ico = await readFile(join(output, 'favicon.ico'));
    assert.deepEqual([...ico.subarray(0, 6)], [0, 0, 1, 0, 3, 0]);
    for (const [index, size] of [16, 32, 48].entries()) {
        const entry = 6 + index * 16;
        assert.equal(ico[entry], size);
        assert.equal(ico[entry + 1], size);
        const start = ico.readUInt32LE(entry + 12);
        const frame = ico.subarray(start, start + ico.readUInt32LE(entry + 8));
        const image = await sharp(frame).metadata();
        assert.deepEqual([image.format, image.width, image.height, image.channels], ['png', size, size, 4]);
        if (size === 32) assert.deepEqual(frame, await readFile(join(output, 'favicon-32x32.png')));
    }
});
