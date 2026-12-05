import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from 'cheerio';
import feedPreview from '../config/feed-preview.js';

const longBody = `<p>${'More of the story follows. '.repeat(40)}</p>`;
const post = (content, tags = ['post']) => ({ content, data: { tags }, url: '/a-story/' });

test('short entries retain their complete HTML and use no continue-reading prompt', () => {
    const content = '<p>A short <em>personal</em> note.</p><p>With a <a href="https://example.com">link</a>.</p>';
    assert.deepEqual(feedPreview(post(content, ['micro'])), { html: content, isExcerpt: false });
});

test('long posts end at a complete opening paragraph, retaining links and formatting', () => {
    const opening = '<p>Here is a <strong>complete introduction</strong> with a <a href="/projects/">project link</a>.</p>';
    const result = feedPreview(post('<h2>Introduction</h2>' + opening + longBody));
    assert.equal(result.html, opening);
    assert.equal(result.isExcerpt, true);
    assert.ok(!result.html.includes('…'));
});

test('an opening colon keeps the following quote or list with its introduction', () => {
    for (const continuation of ['<blockquote><p>Something worth quoting.</p></blockquote>', '<ul><li>A useful example.</li></ul>']) {
        const result = feedPreview(post('<p>I wanted to share this:</p>' + continuation + longBody));
        const $ = load(result.html, {}, false);
        assert.equal($.root().children().length, 2);
        assert.match($.root().text(), /Something worth quoting|A useful example/);
        assert.equal(result.isExcerpt, true);
    }
});

test('photography retains every photograph and its caption, including long galleries', () => {
    const content = '<figure><img src="one.jpg" alt="A hill"><figcaption>First caption.</figcaption></figure>' + longBody + '<figure><img src="two.jpg" alt="A lake"><figcaption>Second caption.</figcaption></figure>';
    assert.deepEqual(feedPreview(post(content, ['photography', 'post'])), { html: content, isExcerpt: false });
});

test('a long single paragraph is never cut or falsely labeled as an excerpt', () => {
    assert.deepEqual(feedPreview(post(longBody)), { html: longBody, isExcerpt: false });
});

test('excerpt footnotes target the full post and do not duplicate IDs in the index', () => {
    const result = feedPreview(post('<p>Introduction<a id="fnref1" href="#fn1">1</a>.</p>' + longBody));
    const $ = load(result.html, {}, false);
    assert.equal($('a').attr('href'), '/a-story/#fn1');
    assert.equal($('[id]').length, 0);
});

test('media before the prose does not replace the opening paragraph', () => {
    const result = feedPreview(post('<figure><img src="cover.jpg"><figcaption>Cover photo.</figcaption></figure><p>The story starts here.</p>' + longBody));
    assert.equal(result.html, '<p>The story starts here.</p>');
    assert.equal(result.isExcerpt, true);
});
