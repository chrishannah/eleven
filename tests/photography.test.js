import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import photography, { collectPhotos, hasCamera } from '../config/photography.js';

const siteURL = 'https://example.com';
const image = (name) => '/images/night/room/' + name + '.webp';
const post = (day, content, data = {}) => ({
  url: '/journal/' + day + '/',
  date: new Date(Date.UTC(2026, 1, day)),
  content,
  data: { tags: ['photography'], ...data },
});

test('photographs follow published dates and order within a post, including untitled micro posts', async (t) => {
  const output = await mkdtemp(join(tmpdir(), 'night-photos-'));
  t.after(() => rm(output, { recursive: true, force: true }));
  const older = post(3, `<img src="${image('lamy')}"><img src="${image('bonsai')}" caption="Tree">`);
  const recent = post(
    5,
    `<figure><img src="${siteURL}${image('lamy')}"><figcaption>Ink &amp; paper.
    <a href="${image('lamp')}">Full image</a></figcaption></figure>`,
    { layout: 'layouts/micro' },
  );
  const draft = post(10, '', { draft: true, image: image('keys') });
  const hidden = post(12, '', { cameraRoll: false, image: image('keys') });
  const unpublished = { ...post(9, '', { image: image('keys') }), url: false };
  const cover = post(4, '', { image: image('minolta'), title: 'New camera' });
  const result = await collectPhotos(
    [older, draft, cover, recent, hidden, unpublished],
    siteURL,
    {},
    {},
    output,
  );
  assert.deepEqual(
    result.map((photo) => photo.caption),
    ['Ink & paper.', 'New camera', 'Tree'],
  );
  assert.equal(result[0].src, image('lamp'));
  assert.equal(result[0].post, recent.url);
  assert.equal(new Set(result.map((photo) => photo.id)).size, 3);
  const info = await sharp(join(output, result[0].thumb)).metadata();
  assert.equal(info.format, 'webp');
  assert.equal(info.width, result[0].width);
  assert.ok(info.width <= 720 && info.height <= 1080);
  assert.equal(info.exif, undefined);
});

test('ordinary posts distinguish camera EXIF from screenshots and allow explicit inclusion', async () => {
  const metadata = Buffer.from('45786966000049492a00080000000100100102000400000041424300', 'hex');
  assert.ok(hasCamera(metadata));
  assert.ok(!hasCamera(metadata.subarray(0, 16)));
  assert.ok(!hasCamera(Buffer.from('Exif')));
  const html = `<img src="${image('lamp-760')}">`;
  const regular = post(1, html, { tags: ['post'] });
  const optedIn = post(2, html, { tags: ['post'], cameraRoll: true });
  const other = post(3, '<img src="/images/broken.jpg"><img src="https://other.example/images/other.jpg">');
  assert.deepEqual(await collectPhotos([regular, other], siteURL), []);
  assert.equal((await collectPhotos([regular, other, optedIn], siteURL))[0].post, optedIn.url);
});

test('public feed images interleave by publication date and feed outages leave local pictures available', async () => {
  const local = post(1, '', { image: image('lamy'), title: 'Pen' });
  const item = {
    id: '123',
    timestamp: '2026-02-02T18:00:00+0000',
    mediaType: 'IMAGE',
    visibility: 'visible',
    sizes: { medium: { width: 700, height: 700, mediaUrl: 'https://behold.pictures/test.jpg' } },
    permalink: 'https://www.instagram.com/p/123/',
  };
  const feed = {
    posts: [
      item,
      { ...item, id: 'hidden', visibility: 'hidden' },
      { ...item, id: 'video', mediaType: 'VIDEO' },
    ],
  };
  const roll = await collectPhotos([local], siteURL, feed);
  assert.deepEqual(
    roll.map((photo) => photo.caption),
    ['Instagram · 2 Feb 2026', 'Pen'],
  );
  assert.equal((await collectPhotos([local], siteURL, { error: 'offline' })).length, 1);
  assert.deepEqual(await collectPhotos([], siteURL), []);
});

test('a rebuild picks up a new post automatically without changing existing anchors or sorting the collection', async () => {
  let before, build;
  photography({
    on(name, fn) {
      if (name === 'eleventy.before') before = fn;
    },
    addAsyncFilter(name, fn) {
      build = fn;
    },
  });
  const articles = [post(1, '', { image: image('lamy') })];
  before({ outputMode: 'json' });
  const first = await build(articles, siteURL);
  articles.push(post(2, `<a href="${image('lamp')}"><img src="${image('lamp-760')}"></a>`));
  before({ outputMode: 'json' });
  const again = await build(articles, siteURL);
  assert.equal(again.length, 2);
  assert.equal(again[0].src, image('lamp'));
  assert.equal(again[1].id, first[0].id);
  assert.equal(articles[0].url, again[1].post);
});
