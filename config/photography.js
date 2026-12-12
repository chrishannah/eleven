import { createHash } from 'node:crypto';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { load } from 'cheerio';
import sharp from 'sharp';
import { localCover } from './images.js';

const digest = (value) => createHash('sha256').update(value).digest('hex').slice(0, 16);
const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Europe/London' });
const text = (value) =>
  String(value || '')
    .replace(/\s+/gu, ' ')
    .trim();
const caption = (value) => (value.length > 85 ? value.slice(0, 84).replace(/\s+\S*$/, '') + '…' : value);

// Screenshots can have EXIF too. Check the primary TIFF directory for camera
// make/model tags without decoding, exposing or retaining any metadata values.
export function hasCamera(exif) {
  if (!exif) return false;
  const data = exif.subarray(exif.toString('ascii', 0, 4) === 'Exif' ? 6 : 0);
  if (data.length < 8) return false;
  const order = data.toString('ascii', 0, 2);
  if (!['II', 'MM'].includes(order)) return false;
  const view = new DataView(data.buffer, data.byteOffset, data.length);
  const le = order === 'II';
  if (view.getUint16(2, le) !== 42) return false;
  const start = view.getUint32(4, le);
  if (start < 8 || start + 2 > data.length) return false;
  const count = view.getUint16(start, le);
  for (let i = 0; i < count; i++) {
    const at = start + 2 + 12 * i;
    if (at + 12 > data.length) break;
    const tag = view.getUint16(at, le);
    if ((tag === 0x10f || tag === 0x110) && view.getUint32(at + 4, le) > 1) return true;
  }
  return false;
}

function candidates(post, siteURL) {
  const { data, date, url } = post;
  if (data.draft || !/^\/(?!\/)/.test(url) || data.cameraRoll === false) return [];
  const tags = [data.tags, data.categories].flat();
  const explicit = data.cameraRoll || tags.some((tag) => ['photography', 'photo', 'note'].includes(tag));
  if (!explicit && (tags.includes('link') || tags.includes('music'))) return [];
  const items = [];
  function add(source, full, title, alt, cover = false) {
    const file = localCover(source, siteURL);
    if (!file) return;
    // Legacy syndicated cover art is mixed into the migrated WordPress library.
    const cameraName = /\/(?:IMG[_-]|DSCF?|PXL[_-])\d.*\.jpe?g$/i.test(file);
    const migrated = String(source).includes('/wp-content/uploads/');
    if (!explicit && !cameraName && (migrated || (cover && !file.startsWith('posts/')))) return;
    const original = localCover(full, siteURL) || file;
    const path = (f) => '/' + f.replace(/^static\//, '');
    items.push({
      file,
      path: path(file),
      src: path(original),
      date,
      post: url,
      explicit,
      cameraName,
      title: text(title),
      alt: text(alt),
      story: text(data.title),
    });
  }
  if (data.image) add(data.image, null, '', data.imageAlt, true);
  if (!/<img\b/i.test(post.content)) return items;
  const $ = load(post.content, {}, false);
  $('img[src]').each((_, img) => {
    const image = $(img);
    if (image.closest('noscript, .footnotes').length || image.attr('role') === 'presentation') return;
    const figure = image.closest('figure');
    const label = figure.find('figcaption').first().clone();
    let full = image.closest('a').attr('href') || label.find('a[href]').first().attr('href');
    label
      .find('a')
      .filter((_, el) => /^full (image|size)$/i.test(text($(el).text())))
      .remove();
    let title = label.text() || image.attr('caption') || image.attr('title');
    // Older photo essays put the description and a full-size link below the image.
    const next = image.closest('p').next('p');
    if (
      !title &&
      next
        .find('a')
        .text()
        .match(/^full (size|image)$/i)
    ) {
      full ||= next.find('a').attr('href');
      title = next
        .clone()
        .children('a')
        .remove()
        .end()
        .text()
        .replace(/\s*\|\s*$/, '');
    }
    const alt = text(image.attr('alt'));
    add(image.attr('src'), full, title, /^(?:https?:|\/)|\.(jpg|png|jpeg)$/i.test(alt) ? '' : alt);
  });
  return items;
}

// The public feed can be absent, captionless, or contain albums and videos.
function instagramPhotos(feed) {
  const result = [];
  for (const post of feed?.posts || []) {
    const date = new Date(post.timestamp);
    if (
      !Number.isFinite(+date) ||
      post.visibility !== 'visible' ||
      !/^https:\/\/(?:www\.)?instagram\.com\//i.test(post.permalink)
    )
      continue;
    const children = post.mediaType === 'CAROUSEL_ALBUM' ? post.children : [post];
    for (const item of children || []) {
      if (item.mediaType !== 'IMAGE' || (item.visibility && item.visibility !== 'visible')) continue;
      const preview = item.sizes?.medium || item.sizes?.small || item.sizes?.large;
      const original = item.sizes?.full || item.sizes?.large || preview;
      if (
        ![preview, original].every((size) =>
          /^https:\/\/(?:[\w-]+\.)*behold\.pictures\//.test(size?.mediaUrl),
        )
      )
        continue;
      const label =
        text(item.prunedCaption || item.caption || post.prunedCaption || post.caption) ||
        'Instagram · ' + dateLabel.format(date);
      result.push({
        id: 'ig-' + digest(String(item.id || preview.mediaUrl)),
        date,
        post: post.permalink,
        thumb: preview.mediaUrl,
        src: original.mediaUrl,
        width: preview.width,
        height: preview.height,
        caption: caption(label),
        alt: label.slice(0, 250),
      });
    }
  }
  return result;
}

async function photograph(item, details, folder) {
  const { file, path, src, date, post, explicit, title, alt, story } = item;
  const image = sharp(file, { limitInputPixels: 60000000 });
  const meta = await image.metadata();
  // Some exports strip the camera tags. Accept camera-named JPEGs unless
  // their dimensions suggest a tall phone screenshot.
  const cameraFile =
    item.cameraName && Math.max(meta.width, meta.height) / Math.min(meta.width, meta.height) < 1.8;
  if (!explicit && !cameraFile && !hasCamera(meta.exif)) return;
  if (meta.width < 100 || meta.height < 100) return;
  const info = details[path] || details[src];
  const label = title || alt || info?.caption || story || dateLabel.format(date);
  const id = info?.id || digest(path);
  const thumb = '/night/photos/' + digest(await readFile(file)) + '.webp';
  let width = meta.width,
    height = meta.height;
  if (folder) {
    const target = join(folder, thumb);
    const cached = await stat(target).catch(() => null);
    if (!cached) {
      await image
        .rotate()
        .resize({ width: 720, height: 1080, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 83 })
        .toFile(target);
    }
    ({ width, height } = await sharp(target).metadata());
  }
  return {
    id,
    date,
    post,
    src: src.split('/').map(encodeURIComponent).join('/'),
    thumb,
    width,
    height,
    caption: caption(label),
    alt: alt || info?.alt || label,
  };
}

export async function collectPhotos(posts, siteURL, feed, details = {}, folder) {
  const candidatesByDate = posts.flatMap((post) => candidates(post, siteURL)).sort((a, b) => b.date - a.date);
  if (folder) await mkdir(join(folder, 'night/photos'), { recursive: true });
  const results = [];
  let index = 0;
  // Keep large original photographs out of memory until a worker is available.
  async function worker() {
    while (index < candidatesByDate.length) {
      const i = index++;
      const item = candidatesByDate[i];
      try {
        results[i] = await photograph(item, details, folder);
      } catch (error) {
        if (error.code) throw error;
        console.warn('[photos] Could not read', item.path);
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
  const seen = new Set();
  return [...results.filter(Boolean), ...instagramPhotos(feed)]
    .sort((a, b) => b.date - a.date)
    .filter(({ src, id, thumb }) => {
      if (seen.has(src) || seen.has(id) || seen.has(thumb)) return false;
      seen.add(src);
      seen.add(id);
      seen.add(thumb);
      return true;
    });
}

export default function photography(config) {
  let roll, output;
  config.on('eleventy.before', ({ directories, outputMode }) => {
    roll = undefined;
    output = outputMode === 'fs' ? directories.output : undefined;
  });
  config.addAsyncFilter(
    'photoRoll',
    async (posts, siteURL, feed, details) =>
      (roll ??= collectPhotos(posts, siteURL, feed, details, output).catch((error) => {
        roll = undefined;
        throw error;
      })),
  );
}
