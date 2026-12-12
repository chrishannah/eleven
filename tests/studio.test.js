import test from 'node:test';
import assert from 'node:assert/strict';
import studioObjects from '../config/studio.js';

function post(url, title, date, content, data = {}) {
  return { url, date: new Date(date), content, data: { title, tags: ['post'], ...data } };
}

test('room stories follow new publications, edits and permalink changes without reordering the collection', () => {
  const older = post('/old/', 'A fountain pen', '2025-01-01', '<p>The original.</p>');
  const newer = post('/new/', 'Another Lamy', '2026-06-15T23:15Z', '<p>A new &amp; improved pen.</p>');
  const draft = post('/soon/', 'My new Lamy', '2026-07-01', '<p>Unpublished.</p>', { draft: true });
  const posts = [older, newer, draft];
  const [pen] = studioObjects(posts);
  assert.deepEqual(posts, [older, newer, draft]);
  assert.equal(pen.title, 'Another Lamy');
  assert.equal(pen.href, '/new/');
  assert.equal(pen.date, '16 June 2026');
  assert.equal(pen.excerpt, 'A new & improved pen.');
  newer.url = '/moved/';
  newer.content = '<p>Edited.</p>';
  const [updated] = studioObjects(posts);
  assert.equal(updated.href, '/moved/');
  assert.equal(updated.excerpt, 'Edited.');
  newer.data.draft = true;
  assert.equal(studioObjects(posts)[0].href, '/old/');
});

test('project marker uses the most recently discussed app and its catalogue artwork', () => {
  const site = 'https://example.com/';
  const projects = [
    { name: 'Bluebell', status: 'Live', url: 'https://bluebell.example', storyUrl: '/bluebell/' },
    { name: 'Acorn', status: 'Live', url: 'https://acorn.example', iconUrl: '/acorn.png' },
  ];
  const posts = [
    post('/bluebell/', 'My first app', '2026-01-01', ''),
    post('/acorn/', 'Acorn - New features', '2026-05-01', '<p>New features.</p>'),
  ];
  const [app] = studioObjects(posts, projects, site);
  assert.equal(app.name, 'Acorn');
  assert.equal(app.photo, '/acorn.png');
  assert.equal(app.href, '/acorn/');
  assert.equal(studioObjects(posts, [projects[0]], site)[0].href, '/bluebell/');
});

test('an object can use a relevant passage in a journal while skipping links and unpublished URLs', () => {
  const journal = post(
    '/journal/',
    'Saturday',
    '2024-06-09',
    '<p>Football on Saturday.</p><p>I got a bonsai.</p>',
  );
  const link = post('/link/', 'The bonsai', '2026-02-01', '', { tags: ['link'] });
  const hidden = [false, '//elsewhere.test/', 'https://example.org/', '/\\invalid'].map((url) =>
    post(url, 'A new bonsai', '2026-02-02', ''),
  );
  assert.deepEqual(studioObjects([link, ...hidden]), []);
  const result = studioObjects([journal, link, ...hidden]);
  assert.equal(result.length, 1);
  assert.equal(result[0].excerpt, 'I got a bonsai.');
  assert.equal(result[0].href, '/journal/');
});

test('a secondary reference cannot take a story from its main subject', () => {
  const film = post('/roll/', 'My 35mm film', '2026-02-02', '<p>Taken on the Minolta.</p>');
  const items = studioObjects([film]);
  assert.equal(items.length, 1);
  assert.equal(items[0].name, '35mm film');
});
