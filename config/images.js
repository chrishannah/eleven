import { existsSync } from 'node:fs';

// Use only the blog's own published image directories. Old WordPress URLs can
// sometimes be resolved to a migrated file. Absent and off-site covers use the room.
export function localCover(value, siteURL) {
  if (!value) return;
  try {
    const url = new URL(value, siteURL);
    if (url.hostname !== new URL(siteURL).hostname || !['http:', 'https:'].includes(url.protocol)) return;
    const path = decodeURIComponent(url.pathname).replace(
      /^\/(?:wp-content\/uploads|content\/images)\//,
      '/images/',
    );
    if (
      path.includes('..') ||
      path.includes('\\') ||
      !/^\/(images|posts)\/.+\.(jpe?g|png|webp|gif|avif)$/i.test(path)
    )
      return;
    const file = path.startsWith('/posts/') ? path.slice(1) : 'static' + path;
    if (existsSync(file)) return file;
  } catch {
    /* Malformed historical frontmatter should not break the site. */
  }
}
