import listingSummary from './listing.js';

const published = (posts) => posts.filter((post) => !post.data.draft && post.url && post.url.startsWith('/'));

export function searchIndex(posts, projects, gallery) {
  const writing = published(posts)
    .reverse()
    .map((post) => {
      const { title, type } = listingSummary(post);
      return { title, type, url: post.url, date: post.date.toISOString().slice(0, 10) };
    });
  const apps = projects.map((project) => ({
    title: project.name,
    type: 'folder',
    description: project.description,
    url: '/projects/#app-' + project.name.toLowerCase().replace(/\s+/g, '-'),
  }));
  const photos = gallery.map(({ id, caption, alt }) => ({
    title: caption,
    type: 'camera',
    description: alt,
    url: '/photography/#photo-' + id,
  }));
  return JSON.stringify({ writing, other: [...apps, ...photos] });
}

// The larger full-text payload is only requested once someone types a query.
export function searchText(posts) {
  return JSON.stringify(
    Object.fromEntries(published(posts).map((post) => [post.url, listingSummary(post).text])),
  );
}
