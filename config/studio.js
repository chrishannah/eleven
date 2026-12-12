import listingSummary from './listing.js';
import homepageProjects from './projects.js';

// Bounds and artwork belong to the illustration. The published stories behind
// them are resolved afresh for each build, including changes to publication status.
const markers = [
  {
    name: 'Lamy Safari',
    bounds: [32, 68, 19, 19],
    sound: 'page',
    artwork: 'lamy',
    topic: /\b(lamy|fountain pens?)\b/i,
  },
  {
    name: 'Custom keycaps',
    bounds: [68, 53, 17, 11],
    sound: 'key',
    artwork: 'keys',
    topic: /\b(key ?caps?|keychron)\b/i,
  },
  {
    name: 'Minolta Maxxum 3xi',
    bounds: [88, 60, 13, 12],
    sound: 'shutter',
    artwork: 'minolta',
    topic: /\bminolta\b/i,
  },
  {
    name: 'The bonsai',
    bounds: [36, 34, 12, 17],
    sound: 'page',
    artwork: 'bonsai',
    style: 'bonsai',
    topic: /\b(bonsai|zelkova)\b/i,
  },
  { bounds: [74, 37, 17, 17], sound: 'key', project: true },
  {
    name: '35mm film',
    bounds: [78, 19, 12, 10],
    sound: 'shutter',
    artwork: 'downs',
    topic: /\b35\s?mm\b/i,
  },
  {
    name: 'Notebooks',
    bounds: [50, 43, 10, 10],
    sound: 'page',
    artwork: 'lamy',
    topic: /\b(notebooks?|moleskine)\b/i,
  },
  {
    name: 'MacBook Pro',
    bounds: [89, 45, 11, 14],
    sound: 'key',
    topic: /\b(macbook pro|laptops?)\b/i,
  },
];

const dateLabel = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'Europe/London' });

// Prefer a post about the object over one that just mentions it. A reference
// inside a journal entry can still supply a story for a less common object.
function matchStory(stories, topic) {
  return (
    stories.find(({ subject }) => topic.test(subject)) ||
    stories.find(({ text, reserved }) => !reserved && topic.test(text.slice(0, 200))) ||
    stories.find(({ text, reserved }) => !reserved && topic.test(text))
  );
}

function passage(story, topic) {
  if (story.description || !story.text) return story.excerpt || story.title;
  const sentences = story.text.split(/(?<=[.!?])\s+/);
  const index = topic
    ? Math.max(
        0,
        sentences.findIndex((sentence) => topic.test(sentence)),
      )
    : 0;
  const first = sentences[index];
  const second = sentences[index + 1];
  if (first.length > 175) return first.slice(0, 174).replace(/\s+\S*$/, '') + '…';
  if (first.length < 70 && second && first.length + second.length < 175) return first + ' ' + second;
  return first;
}

export default function studioObjects(posts, projects = [], siteURL) {
  const entries = posts
    .filter(({ data, url }) => !data.draft && /^\/(?!\/)[^\s\\]*$/.test(url) && !data.tags?.includes('link'))
    .sort((a, b) => b.date - a.date);
  const apps = projects.length ? homepageProjects(projects, entries, siteURL).sidebar : [];
  const stories = entries.map((post) => {
    const { title, text, excerpt } = listingSummary(post);
    const { tags, categories, description } = post.data;
    const subject = [title, tags, categories].flat().join(' ');
    // A passing mention should never take the story from its primary topic.
    const reserved =
      markers.some((marker) => marker.topic?.test(subject)) ||
      apps.some((app) => app.latestStory === post.url);
    return { title, text, excerpt, description, subject, reserved, href: post.url, date: post.date };
  });

  const objects = [];
  for (const { topic, artwork, project, ...marker } of markers) {
    let story;
    if (project) {
      for (const app of apps) {
        story = stories.find((candidate) => candidate.href === app.latestStory);
        if (!story) continue;
        marker.name = app.name;
        marker.photo = app.iconUrl;
        marker.style = 'project';
        break;
      }
    } else {
      story = matchStory(stories, topic);
      if (artwork) marker.photo = `/images/night/room/${artwork}.webp`;
    }
    if (!story) continue;
    objects.push({
      ...marker,
      href: story.href,
      title: story.title,
      date: dateLabel.format(story.date),
      excerpt: passage(story, topic),
    });
    stories.splice(stories.indexOf(story), 1);
  }
  return objects;
}
