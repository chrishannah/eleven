import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype from '@shuding/opentype.js';
import sharp from 'sharp';

const site = JSON.parse(readFileSync(join(process.cwd(), '_data/site.json'), 'utf8'));
const width = 1200;
const height = 630;
const paper = '#0c0d1e';
const ink = '#f5f1ff';
const violet = '#c2a3ff';
const mint = '#85edd3';
const gold = '#ffca82';

function font(bytes) {
  return opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}

// Convert the site's own letterforms to paths. Social crawlers need neither
// installed fonts nor web font support, and no user input becomes SVG markup.
const display = font(readFileSync(join(process.cwd(), 'static/fonts/night/space-grotesk-bold.woff')));
const mono = font(readFileSync(join(process.cwd(), 'static/fonts/JetBrainsMono-Regular.ttf')));
const mark = readFileSync(join(process.cwd(), 'favicon.svg'), 'utf8').replace(/^<svg[^>]+>|<\/svg>/g, '');
const spacing = { letterSpacing: -0.044 };
const measure = (text, size) => display.getAdvanceWidth(text, size, spacing);

function text(value, x, y, size, fill = ink, face = display) {
  const path = face.getPath(value, x, y, size, face === display ? spacing : {});
  return `<path fill="${fill}" d="${path.toPathData(1)}"/>`;
}

// Only the graphic omits characters outside the bundled font. The original
// title (including emoji) is preserved in HTML, RSS and the card metadata.
function printable(value) {
  return [...value.normalize('NFC')]
    .filter((c) => display.charToGlyphIndex(c))
    .join('')
    .replace(/\s+/gu, ' ')
    .trim();
}

function wrap(words, size, limit) {
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && measure(next, size) > limit) {
      lines.push(line);
      line = '';
    }
    if (measure(word, size) > limit) {
      for (const c of word) {
        if (measure(line + c, size) > limit) {
          lines.push(line);
          line = '';
        }
        line += c;
      }
    } else line = line ? line + ' ' + word : word;
  }
  return [...lines, line];
}

function fitLine(line, size, limit) {
  if (measure(line, size) <= limit) return line;
  while (measure(line + '…', size) > limit && line.length) line = line.slice(0, -1);
  return line.trimEnd() + '…';
}

export function fitTitle(title, hasArtist = false) {
  const limit = 532;
  const maxHeight = hasArtist ? 263 : 330;
  const maxLines = hasArtist ? 6 : 7;
  const words = (printable(title.replace(' - ', ' — ')) || site.title).split(' ');
  for (let size = 78; size >= 38; size -= 2) {
    let lines = wrap(words, size, limit);
    if (lines.length * size * 1.08 > maxHeight && size > 38) continue;
    // Balance the lines so the last word doesn't hang by itself.
    for (let w = limit - 12; w > limit * 0.62; w -= 12) {
      if (words.some((word) => measure(word, size) > w)) break;
      const balanced = wrap(words, size, w);
      if (balanced.length !== lines.length) break;
      lines = balanced;
    }
    if (lines.length > maxLines) {
      lines.length = maxLines;
      lines[maxLines - 1] = fitLine(lines.at(-1) + '…', size, limit);
    }
    return { lines, size };
  }
}

function spark(x, y, scale, color) {
  return `<path transform="translate(${x},${y}) scale(${scale})" fill="${color}" d="M-1 -5h2v3h1v1h3v2h-3v1h-1v3h-2v-3h-1v-1h-3v-2h3v-1h1z"/>`;
}

function sky() {
  let stars = '';
  for (let i = 0; i < 112; i++) {
    const x = (i * 191 + 17) % width;
    const y = (i * i * 89 + 61) % height;
    if (x < 609 && x > 38 && y > 53 && y < 577) continue;
    stars += `<rect x="${x}" y="${y}" width="${2 + (i % 3)}" height="${2 + (i % 3)}" fill="${violet}" opacity="${0.18 + (i % 4) * 0.13}"/>`;
  }
  return `<defs>
    <radialGradient id="halo"><stop stop-color="#59409e" stop-opacity=".68"/><stop offset="1" stop-color="#473c91" stop-opacity="0"/></radialGradient>
    <radialGradient id="lamp"><stop stop-color="#f58587" stop-opacity=".26"/><stop offset="1" stop-color="#7c354d" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${paper}"/>
  <ellipse cx="916" cy="260" rx="540" ry="510" fill="url(#halo)"/>
  <ellipse cx="816" cy="389" rx="390" ry="284" fill="url(#lamp)"/>
  ${stars}
  ${spark(585, 94, 1.8, violet)}${spark(616, 65, 0.85, mint)}
  ${spark(1116, 98, 1.3, gold)}${spark(1084, 549, 2, violet)}
  ${spark(1055, 566, 0.8, mint)}${spark(633, 531, 1.15, gold)}`;
}

function svg(markup, w = width) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${height}">${markup}</svg>`,
  );
}

function image(png, x, y, w, h) {
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>`;
}

async function room() {
  const png = await sharp(readFileSync(join(process.cwd(), 'static/images/night/room/lamp-760.webp')))
    .png()
    .toBuffer();
  // Same silhouette as the canvas in room.css, in the 760 × 608 artwork's coordinates.
  return `<g transform="translate(603 89) scale(.745)">
    <clipPath id="room"><polygon points="7,108 40,97 45,85 53,85 52,77 68,67 68,61 82,55 95,55 97,49 110,49 112,44 121,46 126,54 140,50 151,58 144,61 151,67 378,3 750,114 751,460 400,608 370,608 5,465"/></clipPath>
    <g clip-path="url(#room)">${image(png, 0, 0, 760, 608)}</g>
  </g>`;
}

async function framedPhoto(source, album) {
  const { data, info } = await sharp(source, { limitInputPixels: 60000000 })
    .rotate()
    .resize(album ? 390 : 480, album ? 390 : 460, { fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const x = (album ? 846 : 882) - w / 2;
  const y = (height - h) / 2;
  let record = '';
  if (album) {
    record = `<circle cx="963" cy="315" r="192" fill="#111021" stroke="#51466d" stroke-width="3"/>`;
    for (let r = 71; r < 189; r += 5) {
      record += `<circle cx="963" cy="315" r="${r}" fill="none" stroke="#302b47" stroke-width="2"/>`;
    }
  }
  return `${record}<g transform="rotate(${album ? -4 : 3} 882 315)">
    <rect x="${x - 12}" y="${y + 4}" width="${w + 24}" height="${h + 24}" rx="13" fill="#090819" opacity=".6"/>
    <rect x="${x - 12}" y="${y - 12}" width="${w + 24}" height="${h + 24}" rx="13" fill="${album ? '#3a3357' : '#fff4e4'}"/>
    ${image(data, x, y, w, h)}
  </g>`;
}

function heading({
  title,
  kind,
  date,
  artist,
  name = site.title,
  domain = new URL(site.url).hostname,
  tagline = site.shareTagline,
}) {
  const homepage = kind === 'Home';
  const id = `<g transform="translate(66 65) scale(1.75)">${mark}</g>`;
  if (homepage) {
    return (
      id +
      text(domain, 142, 103, 26, violet, mono) +
      text(name, 62, 316, 82) +
      `<rect x="${70 + measure(name, 82)}" y="310" width="36" height="8" fill="${violet}"/>` +
      text(tagline, 67, 384, 30, '#cdcde0')
    );
  }
  const { lines, size } = fitTitle(title, !!artist);
  const accent =
    kind === 'Link' ? mint : kind === 'Music' ? '#ffaccb' : kind === 'Photography' ? gold : violet;
  const baseline = 314 - (lines.length - 1) * size * 0.54 + size * 0.35 - (artist ? 29 : 0);
  const label = kind === 'Website' ? domain : (kind || 'Writing').toUpperCase();
  let result =
    id +
    text(name, 142, 104, 34) +
    `<rect x="${146 + measure(name, 34)}" y="101" width="16" height="4" fill="${violet}"/>`;
  lines.forEach((line, i) => {
    result += text(line, 64, baseline + i * size * 1.08, size);
  });
  if (artist)
    result += text(
      fitLine(printable(artist), 34, 532),
      67,
      baseline + (lines.length - 1) * size * 1.08 + 60,
      34,
      accent,
    );
  result += spark(79, 535, 2.3, accent) + text(label, 107, 544, 24, accent, mono);
  if (date) result += text(' / ' + date, 107 + label.length * 14.4, 544, 24, '#c6c3dc', mono);
  return result;
}

// Reuse the expensive part of the drawing across the entire archive.
let studio;
async function background(source, album) {
  const art = source ? await framedPhoto(source, album) : await room();
  return sharp(svg(sky() + art))
    .ensureAlpha()
    .raw()
    .toBuffer();
}

export async function renderCard(card, format = 'jpeg') {
  const base = card.photo ? await background(card.photo, !!card.artist).catch(() => null) : null;
  const pixels = base || (await (studio ??= background()));
  const canvas = sharp(pixels, { raw: { width, height, channels: 4 } }).composite([
    { input: svg(heading(card), 612), left: 0, top: 0 },
  ]);
  return format === 'png'
    ? canvas.png().toBuffer()
    : canvas.jpeg({ quality: 87, chromaSubsampling: '4:4:4' }).toBuffer();
}
