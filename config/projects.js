function webLink(value, siteURL) {
  if (!value) return;
  try {
    const url = new URL(value, siteURL);
    if (['http:', 'https:'].includes(url.protocol)) return url;
  } catch {
    // A project with an invalid or missing website can still link to its repository.
  }
}

// Keep the catalogue's order for ties and projects without a published story.
export function projectUpdates(projects, posts, siteURL) {
  const site = new URL(siteURL);
  const published = posts.filter((post) => !post.data.draft && /^\/(?!\/)/.test(post.url));
  const updates = [];

  for (const project of projects) {
    if (!project.name) continue;
    const website = webLink(project.url, site);
    const repository = webLink(project.github, site);
    const destination = website || repository;

    const story = webLink(project.storyUrl, site);
    const name = project.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mentions = new RegExp(`(?:^|[^\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])`, 'iu');
    let latest = 0;
    let latestStory;
    for (const post of published) {
      const linked = story?.origin === site.origin && story.pathname === post.url;
      if ((linked || mentions.test(post.data.title || '')) && post.date.getTime() >= latest) {
        latest = post.date.getTime();
        latestStory = post.url;
      }
    }
    const ownSite = website && website.origin !== site.origin && website.origin !== repository?.origin;
    updates.push({
      ...project,
      href: destination?.href,
      latest,
      latestStory,
      introduce: latestStory && ownSite,
    });
  }

  return updates;
}

export default function homepageProjects(projects, posts, siteURL) {
  const updates = projectUpdates(projects, posts, siteURL);
  const ranked = updates
    .filter((project) => project.status === 'Live' && project.href)
    .sort((a, b) => b.latest - a.latest);
  return {
    intro: ranked.filter((project) => project.introduce).slice(0, 2),
    sidebar: [
      ...updates.filter((project) => project.pinned && project.href),
      ...ranked.filter((project) => !project.pinned),
    ].slice(0, 3),
  };
}
