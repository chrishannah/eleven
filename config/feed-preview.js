import { load } from 'cheerio';

const SHORT_ENTRY_WORDS = 150;

// Work from rendered HTML so previews preserve paragraphs and inline formatting.
export default function feedPreview(post) {
    const content = post?.content || '';
    const full = { html: content, isExcerpt: false };
    if (!content) return full;

    const tags = post.data?.tags || [];
    // A photograph and its caption are one entry, including multi-image galleries.
    if (tags.includes('photography')) return full;

    const $ = load(content, {}, false);
    const wordCount = $.root().text().trim().split(/\s+/u).filter(Boolean).length;
    if (wordCount <= SHORT_ENTRY_WORDS) return full;

    const firstParagraph = $('p').filter((_, element) =>
        $(element).text().trim() && !$(element).closest('figcaption, .footnotes').length
    ).first();
    let opening = firstParagraph;
    if (opening.closest('blockquote').length) opening = opening.closest('blockquote');
    if (!opening.length) {
        // Lists/code-only entries still get a complete block rather than broken HTML.
        opening = $.root().children().not('h1, h2, h3, h4, h5, h6, hr, script, style, .footnotes').first();
    }
    if (!opening.length) return full;

    let blocks = opening;
    if (/:\s*$/u.test(opening.text()) && opening.next().is('blockquote, ul, ol')) {
        blocks = opening.add(opening.next());
    }
    // A one-paragraph entry is already complete, even if that paragraph is long.
    const children = $.root().children().toArray();
    if (children.length === blocks.length && children.every(element => blocks.toArray().includes(element))) return full;

    const preview = load(blocks.toArray().map(element => $.html(element)).join('\n'), {}, false);
    // Footnotes and other fragment links must resolve on the full article.
    preview('a[href^="#"]').each((_, element) => {
        if (post.url) preview(element).attr('href', post.url + preview(element).attr('href'));
    });
    preview('[id]').removeAttr('id');
    return { html: preview.html(), isExcerpt: true };
}
