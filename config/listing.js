import { load } from "cheerio";

const summaries = new WeakMap();

function shorten(text, limit) {
    if (text.length <= limit) return text;
    const start = text.slice(0, limit);
    const boundary = start.lastIndexOf(" ");
    const words = (boundary > 0 ? start.slice(0, boundary) : start).trimEnd();
    // Prefer a complete opening sentence when it fits.
    const sentence = words.match(/^(.{45,}[.!?])(?:\s|$)/u);
    return sentence ? sentence[1] : words.replace(/[,;:]$/u, "") + "…";
}

// Plain text keeps links, footnote markers and embeds out of the clickable row.
export default function listingSummary(post) {
    const { data, content } = post;
    const cached = summaries.get(post);
    if (cached && cached.content === content && cached.data === data) return cached.value;
    const tags = data.tags || [];
    const type = tags.includes("link") ? "link" : "post";
    const $ = load(content || "", {}, false);
    $("script, style, iframe, .footnotes, .footnote-ref, .footnote-backref").remove();
    $("br, p, li, h1, h2, h3, figcaption").after(" ");
    const text = $.root().text().replace(/\s+/gu, " ").trim();
    const name = String(data.title || "").trim();
    const fallback = tags.includes("photography") ? "Photograph" : tags.includes("note") ? "Note" : "Short post";
    const title = name ? name.replace(/^"(.+)"$/u, "$1").replace(" - ", " — ") : shorten(text, 80) || fallback;
    const summary = data.description || (name ? text : "") || data.artist || "";
    const excerpt = shorten(String(summary).replace(/\s+/gu, " ").trim(), 112);
    const value = { title, excerpt, type, text };
    summaries.set(post, { content, data, value });
    return value;
}
