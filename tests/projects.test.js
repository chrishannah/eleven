import test from 'node:test';
import assert from 'node:assert/strict';
import homepageProjects from '../config/projects.js';

const site = 'https://example.com';
const app = (name, extra = {}) => ({ name, status: 'Live', ...extra });
const story = (url, day, title, draft = false) => ({
  url,
  date: new Date(Date.UTC(2026, 0, day)),
  data: { title, draft },
});

test('new stories move live projects up the sidebar while the intro links to their websites', () => {
  const projects = [
    app('Weather', { url: 'https://weather.example', storyUrl: '/skies/' }),
    app('Disk', { url: 'https://disk.example' }),
    app('Notes', { url: '/notes/', storyUrl: '/paper/' }),
    app('Ink', { github: 'https://github.com/sample/ink' }),
  ];
  const posts = [
    story('/disks/', 8, 'Disk is now available'),
    story('/paper/', 11, 'A new project'),
    story('/skies/', 3, 'An idea'),
    story('/noise/', 16, 'Thinking about pens'),
    story('/draft/', 17, 'Ink 2.0', true),
    story(false, 18, 'Ink'),
  ];
  const before = homepageProjects(projects, posts, site);
  assert.deepEqual(
    before.sidebar.map((p) => p.name),
    ['Notes', 'Disk', 'Weather'],
  );
  assert.deepEqual(
    before.intro.map((p) => p.href),
    ['https://disk.example/', 'https://weather.example/'],
  );

  const after = homepageProjects(projects, [...posts, story('/release/', 20, 'Introducing INK 2.0')], site);
  assert.equal(after.sidebar[0].href, 'https://github.com/sample/ink');
  assert.deepEqual(after.intro, before.intro);
  assert.equal(projects[0].name, 'Weather');
});

test('draft stories, unsuitable links and unpublished apps stay out of the introduction', () => {
  const projects = [
    app('Test', { status: 'In Dev', url: 'https://test.example' }),
    app('Pending', { url: 'https://pending.example', storyUrl: '/pending/' }),
    app('Empty'),
    app('Editor', { url: 'javascript:void(0)', github: 'https://github.com/sample/editor' }),
  ];
  const result = homepageProjects(projects, [story('/pending/', 1, 'A preview', true)], site);
  assert.deepEqual(result.intro, []);
  assert.deepEqual(
    result.sidebar.map((p) => p.href),
    ['https://pending.example/', 'https://github.com/sample/editor'],
  );
  assert.deepEqual(homepageProjects([], [], site), { intro: [], sidebar: [] });
});

test('pinned betas lead the sidebar without changing the live introduction', () => {
  const projects = [
    app('Ink', { url: 'https://ink.example' }),
    app('Reader', { status: 'Beta', pinned: true, url: 'https://reader.example' }),
  ];
  const result = homepageProjects(projects, [story('/release/', 10, 'Ink update')], site);
  assert.deepEqual(result.sidebar.map((p) => p.name), ['Reader', 'Ink']);
  assert.deepEqual(result.intro.map((p) => p.name), ['Ink']);
});
