import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { load } from 'cheerio';
import { renderCard } from './share-card.js';

const names = {
  post: 'Post',
  link: 'Link',
  photography: 'Photography',
  essay: 'Essay',
  micro: 'Micro post',
  music: 'Music',
  note: 'Note',
  quote: 'Quote',
};
const dateLabel = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function snippet(value, length) {
  const text = String(value || '')
    .replace(/\s+/gu, ' ')
    .trim();
  if (text.length <= length) return text;
  const prefix = text.slice(0, length - 1);
  const boundary = prefix.lastIndexOf(' ');
  const words = (boundary > 0 ? prefix.slice(0, boundary) : prefix).trimEnd();
  const sentence = words.match(/^(.{32,}[.!?])(?:\s|$)/u);
  return sentence ? sentence[1] : words.replace(/[,;:]$/u, '') + '…';
}

// Use only the blog's own published image directories. Old WordPress URLs can
// sometimes be resolved to a migrated file. Absent and off-site covers use the room.
export function localCover(value, siteURL) {
  if (!value) return;
  try {
    const url = new URL(value, siteURL);
    if (url.hostname !== new URL(siteURL).hostname || !['http:', 'https:'].includes(url.protocol)) return;
    const path = decodeURIComponent(url.pathname).replace(/^\/wp-content\/uploads\//, '/images/');
    if (
      path.includes('..') ||
      path.includes('\\') ||
      !/^\/(images|posts)\/.+\.(jpe?g|png|webp|gif)$/i.test(path)
    )
      return;
    const file = path.startsWith('/posts/') ? path.slice(1) : 'static' + path;
    if (existsSync(file)) return file;
  } catch {
    /* Malformed historical frontmatter should not break the site. */
  }
}

export function describePage(page, data) {
  const { site, content, type, image, artist, artwork, number } = data;
  const isPost = /^([.]\/)?posts\//.test(page.inputPath);
  const home = page.url === '/';
  const kind = home ? 'Home' : isPost ? names[type] || 'Post' : 'Website';
  let title = data.title || (home ? site.title : 'Writing');
  let description = data.description;
  let photo;
  if (isPost) {
    const $ = load(content || '', {}, false);
    const body = $('.e-content').first();
    body.find('script, style, iframe, .footnotes, .footnote-ref').remove();
    body
      .find('figcaption a')
      .filter((_, link) => /^full (image|size)$/i.test($(link).text().trim()))
      .remove();
    if (type === 'quote') {
      const source = body.find('blockquote cite');
      description ||= source.first().text().trim() || `Shared by ${site.title}`;
      source.remove();
    }
    body.find('br, p, li, h2, h3, figcaption, blockquote').after(' ');
    const prose = body.text().trim() || body.find('img[alt]').first().attr('alt');
    const date = dateLabel.format(page.date);
    const quote = type === 'quote' && body.find('blockquote').first().text().trim();
    title = data.title || snippet(quote || prose, 82) || `${kind} · ${date}`;
    description ||= artist
      ? `${title} by ${artist}`
      : data.title && prose
        ? prose
        : `${kind} by ${site.title} · ${date}`;
    photo = localCover(artwork || image, site.url);
    if (!photo && type === 'photography') {
      photo = localCover(body.find('img[src]').first().attr('src'), site.url);
    }
  } else if (number > 0) title += ' · Page ' + (number + 1);
  else if (page.url === '/404.html') title = 'Page not found';

  const item = { title: String(title), kind };
  if (isPost) item.date = dateLabel.format(page.date);
  if (artist) item.artist = String(artist);
  if (photo) item.photo = photo;

  return {
    item,
    type: isPost ? 'article' : 'website',
    description: snippet(description || site.description, 170),
    alt: home
      ? 'Chris Hannah’s illustrated night studio, with a yellow armchair, a glowing desk lamp and a sunset outside.'
      : [item.title, item.artist, site.title].filter(Boolean).join(' · '),
  };
}

export default function socialCards(config) {
  const cards = new Map();
  // Change URLs when the visual design changes, including for cached link previews.
  const design = createHash('sha256')
    .update(readFileSync(new URL('./share-card.js', import.meta.url)))
    .update(readFileSync('favicon.svg'))
    .update(readFileSync('static/fonts/night/space-grotesk-bold.woff'))
    .update(readFileSync('static/fonts/JetBrainsMono-Regular.ttf'))
    .update(readFileSync('static/images/night/room/lamp-760.webp'));
  const preview = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL;
  config.addFilter('socialCard', (page, data) => {
    const result = describePage(page, data);
    const { item } = result;
    const hash = design.copy().update(JSON.stringify(item));
    if (item.photo) hash.update(readFileSync(item.photo));
    const file = hash.digest('hex').slice(0, 20) + '.jpg';
    cards.set(file, item);
    result.origin = preview ? 'https://' + preview : data.site.url;
    result.image = result.origin + '/night/share/' + file;
    return result;
  });

  config.on('eleventy.after', async ({ directories, outputMode }) => {
    if (outputMode !== 'fs') return;
    const folder = join(directories.output, 'night/share');
    await mkdir(folder, { recursive: true });
    const pending = [...cards].filter(([file]) => !existsSync(join(folder, file)));
    cards.clear();
    // A bounded queue avoids decoding dozens of full-resolution photographs at once.
    async function worker() {
      while (pending.length) {
        const [file, item] = pending.pop();
        await writeFile(join(folder, file), await renderCard(item));
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker));
  });
}
