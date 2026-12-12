import { EleventyHtmlBasePlugin } from "@11ty/eleventy";
import { searchIndex, searchText } from './config/search.js';
import nightShift from './config/night.js';
import socialCards from './config/social.js';
import siteIcons from './config/site-icons.js';
import listingSummary from './config/listing.js';
import dateFilters from "./config/date.js";
import numberFilters from "./config/number.js";
import postFilters from "./config/post.js";
import statsFilters from "./config/stats.js";
import blogTools from "eleventy-plugin-blog-tools";
import { inspect } from "node:util";
import { load } from "cheerio";
import pluginRss from "@11ty/eleventy-plugin-rss";
import pluginIcons from "eleventy-plugin-icons";
import markdownIt from "markdown-it";
import markdownItFootnote from "markdown-it-footnote";

const buildStart = Date.now();

export default function (eleventyConfig) {
    const options = {
        html: true,
        breaks: false,
        linkify: false,
    };

    const md = markdownIt(options).use(markdownItFootnote);
    eleventyConfig.setLibrary("md", md);

    // Disable this error for the project.
    eleventyConfig.configureErrorReporting({ allowMissingExtensions: true });

    /* Development mode check */
    const isDevelopment = process.env.ELEVENTY_ENV === 'development';

    /* passthrough copy static folders */
    const staticFolders = ["text-shot", "2020", "cv", "prntsc", "fonts", "images", "videos"];
    staticFolders.forEach(folder => {
        eleventyConfig.addPassthroughCopy({ [`static/${folder}`]: folder });
    });
    eleventyConfig.addPassthroughCopy({ "assets/js/highlight.js": "js/highlight.js" });
    eleventyConfig.addFilter("listingSummary", listingSummary);
    eleventyConfig.addFilter("searchIndex", searchIndex);
    eleventyConfig.addFilter("searchText", searchText);
    nightShift(eleventyConfig);
    siteIcons(eleventyConfig);
    socialCards(eleventyConfig);
    eleventyConfig.addPassthroughCopy("favicon.svg");

    eleventyConfig.addPassthroughCopy("posts/**/*.{jpg,jpeg,png,gif}");

    /* Collections */
    eleventyConfig.addCollection("all", function (collectionApi) {
        return collectionApi.getAllSorted().filter(function (item) {
            const isPage = item.data.layout?.includes("page") ?? false;
            const extension = item.inputPath.split(".").pop();
            return extension === "md" && !isPage;
        });
    });

    eleventyConfig.addCollection("post", function (collectionApi) {
        return collectionApi.getFilteredByTag("post");
    });

    eleventyConfig.addCollection("essay", function (collectionApi) {
        return collectionApi.getFilteredByTag("essay");
    });

    eleventyConfig.addCollection("link", function (collectionApi) {
        return collectionApi.getFilteredByTag("link");
    });

    eleventyConfig.addCollection("micro", function (collectionApi) {
        return collectionApi.getFilteredByTag("micro");
    });

    eleventyConfig.addCollection("photography", function (collectionApi) {
        return collectionApi.getFilteredByTag("photography");
    });

    eleventyConfig.addCollection("music", function (collectionApi) {
        return collectionApi.getFilteredByTag("music");
    });

    eleventyConfig.addCollection("note", function (collectionApi) {
        return collectionApi.getFilteredByTag("note");
    });

    // Limit filter for slicing collections in templates
    eleventyConfig.addFilter("limit", function (arr, count) {
        if (!arr) return [];
        return arr.slice(0, count);
    });

    // Add this filter to exclude draft posts
    eleventyConfig.addFilter("excludeDrafts", function (posts) {
        if (!posts) return [];
        return posts.filter(post => !post.data.draft);
    });

    // Build the links and their destinations together on pages that opt in.
    eleventyConfig.addFilter("toc", function (content) {
        const $ = load(content || "", {}, false);
        const selector = "h1, h2, h3, h4";
        const reserved = new Set($("[id]").map((_, el) => el.attribs.id).get());
        const used = new Set($("[id]").not(selector).map((_, el) => el.attribs.id).get());
        used.add("title"); // Page title lives outside the Markdown.
        const headings = [];

        $(selector).each((_, el) => {
            const heading = $(el);
            const text = heading.text().trim();
            if (!text) return;
            let id = heading.attr("id");
            if (!id || used.has(id)) {
                const slug = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "section";
                id = slug;
                let index = 2;
                while (reserved.has(id) || used.has(id)) id = slug + "-" + index++;
                heading.attr("id", id);
            }
            used.add(id);
            headings.push({ id, text, level: el.tagName[1] });
        });

        return { body: $.html(), headings };
    });

    /* HTML Stuff */
    eleventyConfig.addPlugin(EleventyHtmlBasePlugin, {});

    /* RSS */
    eleventyConfig.addPlugin(pluginRss);

    /* Blog Tools */
    eleventyConfig.addPlugin(blogTools);

    /* Icons */
    eleventyConfig.addPlugin(pluginIcons, {
        sources: [
            {
                name: "simple",
                path: "node_modules/simple-icons/icons",
            },
            {
                name: "lucide",
                path: "node_modules/lucide-static/icons",
            },
        ],
    });

    /* Filters */
    eleventyConfig.addFilter("debug", (content) => `${inspect(content)}`);

    eleventyConfig.addFilter("buildDuration", () => {
        return ((Date.now() - buildStart) / 1000).toFixed(1);
    });

    Object.keys(dateFilters).forEach((filterName) => {
        eleventyConfig.addFilter(filterName, dateFilters[filterName]);
    });

    Object.keys(numberFilters).forEach((filterName) => {
        eleventyConfig.addFilter(filterName, numberFilters[filterName]);
    });

    Object.keys(postFilters).forEach((filterName) => {
        eleventyConfig.addFilter(filterName, postFilters[filterName]);
    });

    Object.keys(statsFilters).forEach((filterName) => {
        eleventyConfig.addFilter(filterName, statsFilters[filterName]);
    });

    function filterTagList(tags) {
        return (tags || []).filter(
            (tag) => ["post", "micro", "link", "essay", "music", "quote", "photography", "note"].indexOf(tag) === -1
        );
    }

    eleventyConfig.addFilter("filterTagList", filterTagList);

    /* Chronological post number — 1 = oldest, N = newest */
    const postNumberCache = new WeakMap();
    eleventyConfig.addFilter("postNumber", function (url, allPosts) {
        if (!url || !allPosts) return "";
        let map = postNumberCache.get(allPosts);
        if (!map) {
            const sorted = [...allPosts].sort((a, b) => a.date - b.date);
            map = new Map();
            sorted.forEach((p, i) => map.set(p.url, i + 1));
            postNumberCache.set(allPosts, map);
        }
        return map.get(url) || "";
    });

    /* Watch for changes */
    eleventyConfig.addWatchTarget("./assets/css/");

    /* Ignore directories and files not needed for the build */
    eleventyConfig.ignores.add("*.md");
    eleventyConfig.ignores.add("*.MD");
    eleventyConfig.ignores.add("inbox/**");
    eleventyConfig.ignores.add("inbox-links/**");
    eleventyConfig.ignores.add(".qoder/**");
    eleventyConfig.ignores.add(".claude/**");
    eleventyConfig.ignores.add("blog-editor/**");
    eleventyConfig.ignores.add("api/**");
    eleventyConfig.ignores.add("ghost-export/**");

    /* Development mode optimizations */
    if (isDevelopment) {
        // Ignore old posts to speed up initial dev build
        // Only build posts from the last 2 years
        const currentYear = new Date().getFullYear();
        const oldYears = [2013, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022]
            .filter(year => year < currentYear - 1);
        oldYears.forEach(year => {
            eleventyConfig.ignores.add(`posts/${year}/**`);
        });
    }

    return {
        passthroughFileCopy: true,
        dir: {
            input: ".",
            output: "public",
            includes: "_includes",
            data: "_data",
        },
        templateFormats: ["njk", "md", "liquid"],
    };
}
