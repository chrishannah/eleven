import { readFileSync } from 'node:fs';
import studioObjects from './studio.js';
import { icon } from '../assets/js/night/icons.js';

// Serve one cacheable stylesheet and two scripts. Only the small solar
// calculation has to run before paint. The room and player load as a module.
const bundles = {
  'sun.js': ['night/zones', 'night/solar'],
  'night.js': [
    'night/icons',
    'night/core',
    'night/appearance',
    'night/sound',
    'night/scene',
    'night/studio',
    'night/room',
    'night/listing',
    'theme',
    'lightbox',
    'night/search',
    'night/app',
  ],
  'night.css': [
    'night/common',
    'night/night',
    'night/room',
    'night/appearance',
    'highlight',
    'tinylytics',
    'night/reader',
    'night/listing',
    'night/shell',
  ],
};

export default function nightShift(config) {
  config.addShortcode('nightIcon', icon);
  config.addWatchTarget('./assets/js/');
  config.addFilter('roomStories', (posts, projects, siteURL) =>
    JSON.stringify(studioObjects(posts, projects, siteURL)),
  );
  config.addShortcode('nightAsset', (name) => {
    const ext = name.split('.').pop();
    return bundles[name]
      .map((file) => {
        const path = `assets/${ext}/${file}.${ext}`;
        return readFileSync(path, 'utf8');
      })
      .join(ext === 'js' ? '\n;\n' : '\n');
  });
  for (const name of Object.keys(bundles)) {
    if (name === 'night.js') continue; // pages/night.njk also consumes published post content.
    config.addTemplate(`bundle-${name}.njk`, `{% nightAsset "${name}" %}`, {
      permalink: `/night/${name}`,
      eleventyExcludeFromCollections: true,
    });
  }
}
