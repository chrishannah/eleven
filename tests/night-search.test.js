import test from 'node:test';
import assert from 'node:assert/strict';
import { searchIndex, searchText } from '../config/search.js';
import listingSummary from '../config/listing.js';

const post = (url, content, data = {}) => ({ url, content, data, date: new Date('2026-09-11T12:00:00Z') });

test('Search and random use published permalinks in reverse order without changing the collection', () => {
  const posts = [
    post('/first/', '<p>First</p>'),
    post('/draft/', 'Private', { draft: true }),
    post(false, 'Unpublished'),
    post('/last/', '<p>Last</p>', { title: 'The last post', tags: ['link'] }),
  ];
  const { writing, other } = JSON.parse(
    searchIndex(posts, [{ name: 'Text Case' }], [{ id: 'downs', caption: 'Fields' }]),
  );
  assert.deepEqual(
    writing.map((item) => item.url),
    ['/last/', '/first/'],
  );
  assert.equal(writing[0].type, 'link');
  assert.equal(writing[1].title, 'First');
  assert.equal(posts[0].url, '/first/');
  assert.deepEqual(
    other.map((item) => item.url),
    ['/projects/#app-text-case', '/photography/#photo-downs'],
  );
  assert.deepEqual(JSON.parse(searchText(posts)), { '/first/': 'First', '/last/': 'Last' });
});

test('The full text index strips embedded scripts and preserves words omitted from short summaries', () => {
  const article = post(
    '/test/',
    '<p>One <a href="/two/">two</a></p><script>secret()</script><p>' +
      'Hello '.repeat(50) +
      'End of article</p>',
    { title: 'Article' },
  );
  const { excerpt, text } = listingSummary(article);
  assert.ok(excerpt.length < 120);
  assert.match(excerpt, /^One two Hello/);
  assert.doesNotMatch(excerpt, /End of article/);
  assert.match(text, /End of article$/);
  assert.doesNotMatch(text, /secret/);
  assert.equal(listingSummary(post('/photo/', '', { tags: ['photography'] })).title, 'Photograph');
});
