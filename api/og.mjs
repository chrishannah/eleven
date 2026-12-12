import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderCard } from '../config/share-card.js';

// Older shares still point to /api/og. New pages link to static JPEGs.
const origin = JSON.parse(readFileSync(join(process.cwd(), '_data/site.json'), 'utf8')).url;

async function cover(artwork) {
  if (!artwork) return;
  try {
    const url = new URL(artwork, origin);
    if (url.origin !== origin || !/^\/(posts|images)\/.+\.(jpe?g|png|webp)$/i.test(url.pathname)) return;
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(2500) });
    if (response.ok && response.headers.get('content-type')?.startsWith('image/')) {
      return Buffer.from(await response.arrayBuffer());
    }
  } catch {
    /* A missing album cover still gets a readable music card. */
  }
}

export default async function handler(req, res) {
  const value = (key) => (typeof req.query?.[key] === 'string' ? req.query[key].trim().slice(0, 256) : '');
  const title = value('title');
  const artist = value('artist');
  const photo = artist ? await cover(value('artwork')) : undefined;
  const card = { title, artist, photo, kind: artist ? 'Music' : title ? 'Post' : 'Home' };
  const png = await renderCard(card, 'png');
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
  res.send(png);
}
