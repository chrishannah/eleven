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

function candidates(post, siteURL) {
  const { data, date, url } = post;
  if (data.draft || !/^\/(?!\/)/.test(url) || data.cameraRoll === false) return [];
  if (![data.tags].flat().includes('photography')) return [];
  const items = [];
  function add(source, full, title, alt) {
    const file = localCover(source, siteURL);
    if (!file) return;
    const original = localCover(full, siteURL) || file;
    const path = (f) => '/' + f.replace(/^static\//, '');
    items.push({
      file,
      path: path(file),
      src: path(original),
      date,
      post: url,
      title: text(title),
      alt: text(alt),
      story: text(data.title),
    });
  }
  if (data.image) add(data.image, null, '', data.imageAlt);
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

async function photograph(item, details, folder) {
  const { file, path, src, date, post, title, alt, story } = item;
  const image = sharp(file, { limitInputPixels: 60000000 });
  const meta = await image.metadata();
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

export async function collectPhotos(posts, siteURL, details = {}, folder) {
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
  return results.filter(Boolean).filter(({ src, id, thumb }) => {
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
    async (posts, siteURL, details) =>
      (roll ??= collectPhotos(posts, siteURL, details, output).catch((error) => {
        roll = undefined;
        throw error;
      })),
  );
}
