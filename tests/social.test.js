import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { localCover } from '../config/images.js';
import { describePage } from '../config/social.js';
import { fitTitle, renderCard } from '../config/share-card.js';
import legacyCard from '../api/og.mjs';

const site = { title: 'Chris Hannah', url: 'https://chrishannah.me', description: 'Personal blog' };
const post = { inputPath: './posts/example.md', url: '/example/', date: new Date('2026-12-12T12:00Z') };
const room = '/images/night/room/lamp-760.webp';

test('home, archive pages and articles have distinct cards', () => {
  const home = describePage({ url: '/' }, { site });
  assert.equal(home.item.kind, 'Home');
  assert.equal(home.description, site.description);
  assert.equal(home.type, 'website');
  const archive = describePage({ url: '/page/2/' }, { site, number: 1 });
  assert.equal(archive.item.title, 'Writing · Page 2');
  const link = describePage(post, {
    site,
    type: 'link',
    title: 'A & B 🌙',
    content: '<div class="e-content"><p>One &amp; two.</p><script>unused()</script><p>Three.</p></div>',
  });
  assert.equal(link.type, 'article');
  assert.equal(link.item.kind, 'Link');
  assert.equal(link.item.title, 'A & B 🌙');
  assert.equal(link.description, 'One & two. Three.');
});

test('untitled photographs and quotes use captions and preserve attribution separately', () => {
  const photo = describePage(post, {
    site,
    type: 'photography',
    content: `<div class="e-content"><img src="${room}"><figcaption>Studio<br><a>Full image</a></figcaption></div>`,
  });
  assert.equal(photo.item.title, 'Studio');
  assert.equal(photo.item.photo, 'static' + room);
  const quote = describePage(post, {
    site,
    type: 'quote',
    content:
      '<div class="e-content"><blockquote>Hello.<cite>—Example</cite></blockquote><p>Commentary.</p></div>',
  });
  assert.equal(quote.item.title, 'Hello.');
  assert.equal(quote.description, '—Example');
  assert.match(describePage(post, { site, type: 'note' }).item.title, /^Note · 12 Dec 2026$/);
});

test('covers resolve only within local published images', () => {
  assert.equal(localCover(site.url + room, site.url), 'static' + room);
  assert.equal(localCover('/wp-content/uploads/night/room/lamp-760.webp', site.url), 'static' + room);
  for (const path of [
    'https://example.com' + room,
    '/images/missing.jpg',
    '/images/%2e%2e%2fsecret.png',
    'file:///images/test.png',
  ]) {
    assert.equal(localCover(path, site.url), undefined);
  }
});

test('headlines fit even with long unbroken words or an artist credit', () => {
  assert.deepEqual(fitTitle('🌙').lines.join(' '), 'Chris Hannah');
  const long = 'W'.repeat(230);
  for (const artist of [true, false]) {
    const { lines } = fitTitle(long, artist);
    assert.equal(lines.length, artist ? 6 : 7);
    assert.match(lines.at(-1), /…$/);
  }
});

test('cards are large JPEGs with fallback art, and older share URLs still serve PNGs', async () => {
  const item = { kind: 'Music', title: 'A & B <summer>', artist: 'A band' };
  const jpeg = await renderCard(item);
  const invalid = await renderCard({ ...item, photo: Buffer.from('no image') });
  assert.deepEqual(invalid, jpeg);
  const album = await renderCard({ ...item, photo: 'static' + room });
  assert.notDeepEqual(album, jpeg);
  const headers = {};
  let png;
  await legacyCard(
    { query: { title: item.title } },
    {
      setHeader(name, value) {
        headers[name] = value;
      },
      send(bytes) {
        png = bytes;
      },
    },
  );
  assert.equal(headers['Content-Type'], 'image/png');
  for (const [bytes, format] of [
    [jpeg, 'jpeg'],
    [album, 'jpeg'],
    [png, 'png'],
  ]) {
    const info = await sharp(bytes).metadata();
    assert.deepEqual([info.width, info.height, info.format], [1200, 630, format]);
  }
});
