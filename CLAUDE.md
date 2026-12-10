# CLAUDE.md

## Project Overview

Personal blog at [chrishannah.me](https://chrishannah.me), built with Eleventy (11ty) v3 as an ES module. Dark/light/auto theme via CSS custom properties. Outputs static HTML to `public/`, deployed on Vercel from `master` (auto-deploy on push).

## Build & Dev Commands

```bash
npm run dev                 # Dev server with live reload; skips old posts for speed
npm start                   # Dev server (full build, no dev optimizations)
npm run build               # Production build
./new_post.sh "Post Title"  # Create a new post (opens in Neovim)
./new_link.sh               # Create a new link post in inbox-links/
./process-inbox.sh          # Process inbox/ and inbox-links/ into posts/
```

## Architecture

### Theme: Steno

Direction 11 is the production design: a left navigation/photo rail, a writing-led homepage and a smaller project margin. Light mode uses warm paper; dark mode uses charcoal and softer reading text. Vivid Voltage colours distinguish post types. Tokens live in `assets/css/steno.css`; shared layout rules live in `assets/css/editorial.css`.

`theme.js` stores `theme-preference` (`light`, `dark`, `auto`, default `light`). `partials/editorial/theme-head.njk` applies it before paint in both layouts. System mode follows OS changes, and the choice carries across pages. Font, palette and photo-frame comparison controls belong only to the local prototype. The actual site uses Inter and a gallery mount. Appearance is a native radio group with a segmented pill, icons, arrow-key navigation and visible focus.

### Layouts (`_includes/layouts/`)

| Layout | Used for |
|--------|----------|
| `base.njk` | All content pages — full `<head>`, site header/nav, footer |
| `home-steno.njk` | Homepage + paginated blog index (minimal head, no per-page OG tags) |
| `post.njk` | Standard posts — extends `base`, wraps content in `h-entry`, includes post-footer + transmit form |
| `link.njk` | Link posts |
| `micro.njk` | Microblog posts |
| `quote.njk` | Quote posts |
| `music.njk` | Music posts (artwork, artist metadata) |
| `page.njk` | Static pages (about, colophon, uses, etc.) — no transmit form, no post-footer |
| `archive.njk` | Archive listings |

Music post pages derive an optional official player from the existing `musicUrl` using `config/music-player.js` (registered through `config/post.js`). Supports Apple Music album/song URLs, Apple IDs in `album.link`/`song.link` URLs, and direct Spotify album/track/playlist URLs. Players appear after the writing, load lazily and do not autoplay. Unsupported or shortened URLs retain only the existing Listen link; there are no network lookups, API keys or additional Markdown fields. Players are not added to feeds or index previews. `theme.js` synchronises Apple Music’s light/dark theme and Spotify’s dark/default artwork-coloured variants with the resolved site appearance, including OS changes in System mode. Switching modes reloads the iframe and resets playback; reapplying the same mode does not reload it.

**Homepage and older index pages:** `pages/blog.njk` retains its ten-post pagination and existing `/page/N/` permalinks. The first page renders ten summaries with links to full articles and the complete archive. All index pages show Newer/Older pagination and the current page number at the bottom. Blog-index previews use `config/feed-preview.js`: entries up to 150 words and photography entries stay complete; longer entries show a complete opening paragraph, including an immediately introduced quote or list. Inline formatting and links survive, and excerpt fragment links target the full article. Only excerpts show “Continue reading”; complete entries show “Permalink”. Individual posts, RSS and type-specific indexes retain their existing content. Keep pagination unchanged unless URL changes are explicitly requested.

`partials/home-sidebar.njk` renders the homepage project margin. Its DOM position is after the first post; CSS places it in the right column above 1100px and hides the project margin at smaller widths. Text Case is configured in `_data/featuredProject.json`, and other featured project names resolve from `homepage.mainProjects` against `projects.json`.

`partials/editorial/rail.njk` is shared by both layouts. The mounted photograph and its caption/link are configured in `homepage.photo`; at 640px and below, the rail becomes a compact masthead with a native details/summary Menu for phone-sized and split-screen windows. Its photo and elsewhere blocks are hidden rather than stacked into the reading flow; external writing sites are available in the menu. Wider windows retain the navigation/photo rail, so an opened foldable acts as a small tablet in both orientations. The rail is 128px from 641–800px and 150px from 801–1000px, with reduced gutters and smaller typography to preserve reading space. Navigation links are shared through `nav-links.njk`. Individual post pages retain a single reading column. The gallery mount links to the photo page; lightbox handling is scoped to article images.

### Local homepage style exploration

`npm run preview:styles` builds into `/tmp/eleven-style-prototype` and serves port 8081. Open `/?variant=1` through `/?variant=11`; the floating switcher changes URL state without saving site preferences. Source is explicitly throwaway in `_includes/prototypes/`. `_data/prototypeStyles.js` gates inclusion behind `ELEVENTY_STYLE_PROTOTYPE=1`; normal production builds omit all prototype markup, CSS and scripts. The original ten directions remain for comparison. Variant 11 is the writing-first refinement: a smaller project card in the right margin (after the first story on phones), a Projects link, and no dedicated quick-note block. Its `frame=border|mount|print|soft` URL parameter compares four photographic frames. `mode=light|dark|auto` and the preview Appearance selector compare light, dark and system modes for variant 11 without changing saved site preferences. Direction 11 has now been adapted into the production templates and styles. Keep these local references separate from production styling.

### Partials (`_includes/partials/`)

| File | Purpose |
|------|---------|
| `post-footer.njk` | Author byline, permalink, source (link posts), reply-via-email |
| `post.njk`, `link.njk`, `micro.njk`, `quote.njk` | Rendering blocks for each post type |
| `living-document-notice.njk` | Shown on pages with `living: true` frontmatter |
| `transmit.njk` | "Transmit" message form (ntfy-backed) — included at bottom of `post.njk` |
| `steno/footer.njk` | Compact footer with subscribe/contact/RSS links and appearance controls |

### CSS (`assets/css/`, inlined via `{% include %}`)

| File | Purpose |
|------|---------|
| `steno.css` | Main stylesheet — variables, layout, typography, forms, header/nav/footer, cards, post entries, pagination, archive, 404, transmit |
| `fonts.css` | Local Inter regular and semibold font faces, loaded by both layouts |
| `highlight.css` | Code syntax highlighting (paired with highlight.js, loaded conditionally) |
| `lightbox.css` | Image lightbox overlay |
| `tinylytics.css` | Tinylytics hits/kudos widget styling |

### Client-Side JS (`assets/js/` → copied to `public/js/`)

| File | Purpose |
|------|---------|
| `theme.js` | Theme toggle handler (always loaded) |
| `highlight.js` | Syntax highlighting — injected only when page contains `<code>` |
| `lightbox.js` | Image lightbox — injected only when page contains matching `<img>` |

### Fonts

Font roles use `--font-ui`, `--font-reading` and `--font-mono`. Both UI and prose use local Inter from `static/fonts/`; code uses system monospace. Article prose is 20px on desktop, with a 65ch maximum measure. At 1000px and below, prose scales from 17–19px and index previews from 16–18px, with tighter headings and spacing. Shared CSS sets text-size-adjust to 100% to keep mobile text sizing consistent across orientation changes; the viewport meta tag permits user zoom.

### Content Structure

Posts live in `posts/YYYY/MM/` as Markdown. Frontmatter:

```yaml
---
title: Post Title
date: YYYY-MM-DD
tags:
  - post                      # or: micro, link, essay, quote, photography, music, note
layout: layouts/post
permalink: slug-here/
draft: true                   # optional, excluded via excludeDrafts filter
categories: ["Category"]      # optional
image: /path/to/hero.jpg      # optional
link: https://...             # link posts: external URL
artist: "Artist Name"         # music posts
artwork: /path/to/cover.jpg   # music posts
---
```

Tag semantics:
- `post` — standard blog post
- `micro` — short microblog entry
- `link` — link post (title links externally)
- `essay` — long-form essay
- `quote` — quote post
- `photography` — photo post
- `music` — music log entry
- `note` — photo of a field-notes notebook page (title + `image:`, no body)

### Collections (`eleventy.config.js`)

- `all` — all Markdown posts (excludes pages)
- `essay`, `link`, `micro`, `photography`, `music`, `note` — filtered by tag

Custom filters added in config:
- `excludeDrafts` — filter `draft: true`
- `limit` — array slice
- `toc` — generate table of contents from HTML headers
- `buildDuration` — seconds since build start
- `filterTagList` — strip content-type tags from display
- Plus filters from `config/date.js`, `config/number.js`, `config/post.js`, `config/stats.js`

### Data Files (`_data/`)

| File | Purpose |
|------|---------|
| `site.json` | Site title, URL |
| `author.json` | Author info |
| `homepage.json` | Tagline, status, `since` year, current focus, Instagram username, music playlist ID, curated rail photograph and main project names |
| `projects.json` | Software projects (Miniroll, Text Case, etc.) |
| `external.js` | Other writing sites (Essays at chrishannah.dev, Journeys Through Glass) — also downloads favicons into `public/images/favicons/` at build time |
| `social.json` | Social media links |
| `instagram.js` | Fetches latest photo + color palette from Behold.so |
| `github.js` | Fetches recent activity/commits from GitHub API at build time (avoids client-side rate limits) |
| `build.js` | Build timestamp |
| `env.js` | Environment variables exposed to templates |

**Projects vs external sites:** `projects.json` is software; `external.js` is other websites. The homepage project margin and navigation rail render them separately — **don't duplicate** an item into both or it'll appear twice. The `/projects/` page pulls from both.

### Config Filters (`config/`)

| File | Filters |
|------|---------|
| `date.js` | Date formatting (uses `moment`) |
| `number.js` | Number formatting |
| `post.js` | `excerpt`, `microExcerpt`, `cleanUrl` |
| `stats.js` | `daysPublishing`, `postsThisMonth`, `postsThisYear`, `daysSinceLastPost`, `volumeNumber`, `nextMilestone`, `longestStreak`, `bestMonth` |

### Static Assets

`static/<folder>/` → `public/<folder>/` via passthrough copy. Folders: `text-shot`, `2020`, `cv`, `prntsc`, `fonts`, `images`, `videos`. Post images (`.jpg/.jpeg/.png/.gif`) inside `posts/**` are also passthrough-copied.

### Top-Level Templates

- `404.njk` → `/404.html`
- `robots.njk` → `/robots.txt`
- `sitemap.njk` → `/sitemap.xml`

### RSS Feeds (`rss/`)

- `/feed/index.xml` — all posts
- `/feed/posts/index.xml` — posts tagged `post`
- `/feed/essays/index.xml` — essays
- `/feed/micro/index.xml` — micro posts
- `/feed/music/index.xml` — music posts
- `/feed/note/index.xml` — notes

### Inbox Workflow

Drafts can land in `inbox/` or `inbox-links/` (ignored by Eleventy builds). `process-inbox.sh` moves them into `posts/YYYY/MM/` with correct frontmatter. A GitHub Action mirrors this server-side.

### Pages (`pages/`)

Static pages (`about.md`, `colophon.md`, `uses.md`, etc.). The `all` collection excludes anything with `page` in its layout, so these don't pollute post lists.

### Build Ignores

`eleventy.config.js` ignores: top-level `*.md` / `*.MD`, `inbox/`, `inbox-links/`, `blog-editor/`, `api/`, `ghost-export/`.

### Dev Mode Speedup

When `ELEVENTY_ENV=development`, posts from years older than last year are ignored (dynamically computed) — makes incremental dev server much faster.

## Serverless API (`api/`)

Vercel serverless functions (ESM):

| File | Purpose |
|------|---------|
| `micropub.mjs` | IndieAuth Micropub endpoint. POST creates posts (commits Markdown to GitHub via `createFileInGitHub.mjs`); GET returns config. Handles regular posts and `like-of` favourites (with webmention sending). |
| `og.mjs` | OG image generator — `satori` + `resvg` rendering PNG cards with JetBrains Mono, dark background, orange accent. |
| `transmit.mjs` | Public "Transmit" message endpoint. POST from the `transmit.njk` form forwards `message` + optional `from` to ntfy as a push notification. Honeypot field, 500-char cap, control-char stripping, 303-redirect to `/transmitted/` on success. **Requires `NTFY_TOPIC` env var in Vercel** (optional `NTFY_SERVER`, defaults to `https://ntfy.sh`). |
| `buildPostContent.mjs` | Builds frontmatter + body for micropub-created posts |
| `createFileInGitHub.mjs` | Commits a new file to the repo via Octokit |
| `slugify.mjs` | Slug generation |
| `validateToken.mjs` | IndieAuth token validation |

## Blog Editor (`blog-editor/`)

Standalone Next.js (Chakra UI) app for editing posts via a web UI. Ignored by the Eleventy build.

## External Services

| Service | Purpose |
|---------|---------|
| Vercel | Hosting + serverless functions. Auto-deploys from `master`. |
| Tinylytics | Analytics + hits + kudos widget. Embed-only — no CORS, so client-side fetches don't work. |
| Behold.so | Instagram feed proxy (build-time fetch). |
| GitHub API | Recent activity (build-time via Octokit, to avoid client 60/hr rate limit). |
| ntfy | Push notifications for the Transmit form. Public topic on `ntfy.sh` by default; topic name acts as the secret. |
| IndieAuth | Auth for Micropub posting. |
| Minifocus | Legacy footer focus widget, no longer embedded by the shared production footer. |
| Webmention.io | Receives webmentions; `send-webmention` sends them for favourites. |

## Deployment

Vercel auto-deploys from `master`. Preview URLs on PRs. Use `npx vercel inspect <url>` to check deploy status.

**Required env vars** (Vercel → Project Settings → Environment Variables):
- `NTFY_TOPIC` — topic name for the Transmit endpoint
- GitHub token for Micropub commits (see `createFileInGitHub.mjs` for the exact variable name)

## Project-Specific Learnings

### Site navigation is shared
Both `base.njk` and `home-steno.njk` include `partials/editorial/rail.njk`. Change navigation there; the separate layout heads retain their page-specific metadata.

### Homepage ≠ dashboard
`/` is a reading-led homepage (`pages/blog.njk` + `home-steno.njk`) with ten recent summaries and a projects/elsewhere sidebar. Change content in `pages/blog.njk`, chrome in `home-steno.njk`.

### Two `<head>` sections
`base.njk` (content pages) and `home-steno.njk` (homepage) have separate `<head>` blocks with different meta tags, OG image logic, and font loading. Sitewide head changes must go in both.

### Don't duplicate between `projects.json` and `external.js`
Homepage and footer render them as separate sections. An item in both shows up twice.

### Tinylytics has no CORS
Can't be fetched from the browser. Use their embed script — add `<span class="tinylytics_hits">` / `<button class="tinylytics_kudos">` placeholders and the embed fills them. `setInterval` poll if you need to read values from JS (embed loads async).

### Behold.so response shape
`data.posts[0]`, not a flat array. Prefer `sizes.medium.mediaUrl` (stable) over raw `mediaUrl` (signed URL that expires).

### Filter performance
Filters called from `base.njk` / `home-steno.njk` run on every rendered page — hundreds of calls per build. Cache aggressively when inputs don't change (see `postsThisYear` in `config/stats.js` for the pattern).

### Miniroll embed
Supports `data-color-mode="light|dark|auto"`. Set the attribute **before** the script loads — create the `<script>` dynamically once theme is resolved. When toggling theme after load, update the iframe's `color_mode` query param.

### Workflow
- Feature branches over direct commits to `master`.
- Fizzy task descriptions are plain text (no Markdown rendering) — use blank lines for paragraph breaks.
- Verify behavior on the Vercel preview URL before merging UI changes.
- Update CLAUDE.md after significant architectural changes so it stays accurate.
