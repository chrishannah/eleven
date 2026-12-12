import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const background = '#0c0d1e';

// An ICO directory points to complete PNG frames at their native tab sizes.
function favicon(frames) {
    const header = Buffer.alloc(6 + 16 * frames.length);
    header.writeUInt16LE(1, 2); // Icon
    header.writeUInt16LE(frames.length, 4);
    let offset = header.length;
    frames.forEach(({ size, png }, index) => {
        const entry = 6 + index * 16;
        header[entry] = header[entry + 1] = size;
        header.writeUInt16LE(1, entry + 4); // Colour planes
        header.writeUInt16LE(32, entry + 6); // RGBA
        header.writeUInt32LE(png.length, entry + 8);
        header.writeUInt32LE(offset, entry + 12);
        offset += png.length;
    });
    return Buffer.concat([header, ...frames.map(frame => frame.png)]);
}

export default function siteIcons(config) {
    config.on('eleventy.after', async ({ directories, outputMode }) => {
        if (outputMode !== 'fs') return;
        const svg = await readFile(join(directories.input, 'favicon.svg'));
        const file = name => join(directories.output, name);
        const icon = size => sharp(svg).resize(size, size).png();

        const frames = await Promise.all([16, 32, 48].map(async size => ({
            size, png: await icon(size).ensureAlpha().toBuffer(),
        })));

        await Promise.all([
            writeFile(file('favicon.ico'), favicon(frames)),
            writeFile(file('favicon-32x32.png'), frames[1].png),
            icon(144).toFile(file('feed-icon.png')),
            icon(180).flatten({ background }).toFile(file('apple-touch-icon.png')),
            icon(192).toFile(file('icon-192.png')),
            icon(512).toFile(file('icon-512.png')),
            // Leave space around the keycap for round and other launcher masks.
            icon(352).flatten({ background })
                .extend({ top: 80, right: 80, bottom: 80, left: 80, background })
                .toFile(file('icon-maskable-512.png')),
        ]);
    });
}
