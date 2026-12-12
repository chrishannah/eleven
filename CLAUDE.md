# CLAUDE.md

## Project Overview

Personal blog at [chrishannah.me](https://chrishannah.me), built with Eleventy (11ty) v3 as an ES module. Night Shift uses CSS custom properties and resolves its appearance from the sun, the device or an explicit choice. Outputs static HTML to `public/`, deployed on Vercel from `master` (auto-deploy on push).

## Build & Dev Commands

```bash
npm run dev                 # Incremental dev server with live reload
npm start                   # Dev server (full build, no dev optimizations)
npm run build               # Production build
node --test tests/*.test.js # Rendering, search, player and solar checks
./new_post.sh "Post Title"  # Create a new post (opens in Neovim)
./new_link.sh               # Create a new link post in inbox-links/
./process-inbox.sh          # Process inbox/ and inbox-links/ into posts/
```

## Architecture

### Night Shift

The site ships static HTML. `_includes/layouts/base.njk` owns all metadata and the shared header, navigation, main landmark, dialogs and footer. The header and footer live in `_includes/partials/night/`. The homepage puts a responsive, animated room alongside the introduction. Smaller screens stack the illustration above the introduction and put projects and photography after the timeline.

`assets/js/night/solar.js` applies the appearance before paint. New visitors follow the sun. The browser time zone selects a representative city from `zones.js` (IANA zone.tab with aliases), with London as fallback. Solar altitude and horizon crossings are computed locally, including polar days and nights. Sunrise and sunset last 30 minutes either side of the crossing. Day and sunrise use light controls. Sunset and night use dark controls.

`appearance.js` offers fixed phases, device mode and solar mode. Only the location button invokes geolocation. Coordinates are rounded to 0.1° in the current tab's session storage. Forgetting them restores the time zone estimate. No location service is called by the site. `night-shift.appearance` persists the mode, with support for earlier `theme-preference` settings.

### Icons and sharing

`favicon.svg` is the master mark. `config/site-icons.js` generates the ICO, PNGs, Apple touch icon, masked launcher icon and 144px RSS icon during file builds. `pages/site.webmanifest.njk` and all six RSS channels reference those files.

`_includes/partials/night/social.njk` uses `config/social.js` for Open Graph and X metadata, including excerpts for untitled entries. `config/share-card.js` renders 1200 × 630 JPEGs under `public/night/share/` with Sharp and the bundled fonts. The filename hashes the layout, artwork, fonts and page details so unchanged cards can be reused. Local covers and album art are framed over the Night Shift sky. Missing and external artwork use the illustrated room. Vercel previews link to their own image assets while keeping canonical page URLs on chrishannah.me.

### Layouts (`_includes/layouts/`)

| Layout | Used for |
|--------|----------|
| `base.njk` | All content pages — full `<head>`, site header/nav, footer |
| `listing.njk` | Homepage, older pages and content-type indexes, extending `base` |
| `post.njk` | Standard posts — extends `base`, wraps content in `h-entry`, includes post-footer + transmit form |
| `link.njk` | Link posts |
| `micro.njk` | Microblog posts |
| `quote.njk` | Quote posts |
| `music.njk` | Music posts (artwork, artist metadata) |
| `page.njk` | Static pages (about, colophon, uses, etc.) — no transmit form, no post-footer |
| `archive.njk` | Archive listings |

Music post pages derive an optional official player from the existing `musicUrl` using `config/music-player.js` (registered through `config/post.js`). Supports Apple Music album/song URLs, Apple IDs in `album.link`/`song.link` URLs, and direct Spotify album/track/playlist URLs. Players appear after the writing, load lazily and do not autoplay. Unsupported or shortened URLs retain only the existing Listen link; there are no network lookups, API keys or additional Markdown fields. Players are not added to feeds or index previews. `theme.js` synchronises Apple Music’s light/dark theme and Spotify’s dark/default artwork-coloured variants with the resolved site appearance, including OS changes in System mode. Switching modes reloads the iframe and resets playback; reapplying the same mode does not reload it.

`pages/blog.njk` renders ten entries per page and preserves `/page/N/` permalinks. `config/listing.js` derives plain-text summaries for the timeline, archive and search. All, Posts and Links filter the current page. The homepage sidebar, project links and room stories are derived from published content on each build.

`config/projects.js` ranks live projects by the dates of their published stories and title mentions, preserving catalogue order for ties. The intro uses projects with their own websites. The sidebar links to the live website or repository. `config/studio.js` matches the objects in the room to the newest relevant published articles. It reads dates, excerpts, project artwork and links from their source records. Objects with no matching article are omitted.

`config/photography.js` builds one newest-first photo index for the homepage, viewer, Photos page and search. It uses publication dates and preserves image order within a post. Photography posts, notes and posts with `cameraRoll: true` contribute local cover and inline images. For ordinary posts, camera make/model tags and camera filenames help distinguish photographs from screenshots. Use `cameraRoll: false` to exclude a post. Published photos from the configured Behold feed join the same list on the next build. If the feed is absent, the blog photos still work.

Sharp generates metadata-free, content-addressed WebP previews under `public/night/photos/`. The homepage renders only the first slide and requests `/night/photos.json` on interaction. The Photos page shows the latest batch, an expandable archive and the paginated photo journal. The journal follows the `photography` tag. Keep captions with the images in the source posts. No manual list of gallery entries or thumbnails is needed.

`pages/search.njk` and `pages/search-text.njk` generate JSON from the published collection. Opening search or choosing a random post fetches the small index. The first query also loads the full text. Keep drafts and non-public URLs out of both files. Search results link directly to posts, projects and photographs. The shortcut is `/` or Command/Ctrl-K.

### Local homepage style exploration

`npm run preview:styles` builds into `/tmp/eleven-style-prototype` and serves port 8081. Open `/?variant=1` through `/?variant=11`; the floating switcher changes URL state without saving site preferences. Source is explicitly throwaway in `_includes/prototypes/`. `_data/prototypeStyles.js` gates inclusion behind `ELEVENTY_STYLE_PROTOTYPE=1`; normal production builds omit all prototype markup, CSS and scripts. The original ten directions remain for comparison. Variant 11 is the writing-first refinement: a smaller project card in the right margin (after the first story on phones), a Projects link, and no dedicated quick-note block. Its `frame=border|mount|print|soft` URL parameter compares four photographic frames. `mode=light|dark|auto` and the preview Appearance selector compare light, dark and system modes for variant 11 without changing saved site preferences. Keep these local references separate from production styling.

### Styles, scripts and artwork

`config/night.js` specifies the order of the source files. Eleventy virtual templates generate `/night/sun.js` and `/night/night.css`. `pages/night.njk` generates `/night/night.js` after article content is available. The first script runs before paint. The second is a deferred module. Local font files and licences are in `static/fonts/night/`. `assets/css/night/` contains the shared styles, room and controls, palettes, reading column and timeline. Keep the main text column at most 700px wide and support reduced motion and phone or tablet widths.

`partials/night/studio.njk` references the two sizes of the same illustration under `static/images/night/room/`. Keep its 1402 × 1122 geometry aligned with the canvas in `scene.js` and the markers in `studio.js`. Scene updates stop when hidden, out of view or paused. `sound.js` creates a Web Audio context only after an explicit play action. `room.js` manages live weather, the player, full-screen room view, sleep timer and mix preferences. Typing is an optional layer in the room sound menu. Its switch and the Typing slider share the same gain, with zero meaning off. The mix remembers the last audible typing volume. Keystrokes are synthesised in short phrases and drive the illustrated key lights through `room-key` events. The site never persists a playing state.

`assets/js/night/app.js` normally uses native navigation. During playback the player survives same-origin page changes by replacing `#site` with the fetched Eleventy markup. Pages with embedded scripts fall back to normal navigation. Scope listeners to the current article or delegate them once. Keep player state and dialogs outside the replaced element. `assets/js/theme.js` updates embedded players and Miniroll, `assets/js/lightbox.js` enables image enlargement, and `/js/highlight.js` loads on demand for code blocks.

`partials/post-footer.njk` provides the author, permalink, source for links, email reply and older entry. `partials/transmit.njk` renders the message form. `partials/post-entries.njk` renders the type indexes. Static pages can opt into `partials/living-document-notice.njk` via `living: true` and a linked outline via `toc: true`.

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
- `toc` — return headings and HTML with matching ids for the table of contents
- `buildDuration` — seconds since build start
- `filterTagList` — strip content-type tags from display
- Plus filters from `config/date.js`, `config/number.js`, `config/post.js`, `config/stats.js`

### Data Files (`_data/`)

| File | Purpose |
|------|---------|
| `site.json` | Site title, URL, introduction and share card copy |
| `author.json` | Author info |
| `homepage.json` | Instagram feed configuration and settings for the earlier homepage layouts |
| `projects.json` | Software projects, icons and optional story links |
| `photoDetails.json` | Optional legacy anchors, alt text and fallback captions keyed by image path. These do not control inclusion or order |
| `external.js` | Other writing sites (Essays at chrishannah.dev, Journeys Through Glass) — also downloads favicons into `public/images/favicons/` at build time |
| `social.json` | Social media links |
| `instagram.js` | Reads the configured Behold feed, including visible posts and photo albums |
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

`static/<folder>/` → `public/<folder>/` via passthrough copy. Folders: `text-shot`, `2020`, `cv`, `prntsc`, `fonts`, `images`, `videos`. Post images (`.jpg/.jpeg/.png/.gif/.webp/.avif`) inside `posts/**` are also passthrough-copied.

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

Development and production use the same published archive so the camera roll, room stories and earliest year agree. `npm run dev` uses incremental rebuilds.

## Serverless API (`api/`)

Vercel serverless functions (ESM):

| File | Purpose |
|------|---------|
| `micropub.mjs` | IndieAuth Micropub endpoint. POST creates posts (commits Markdown to GitHub via `createFileInGitHub.mjs`); GET returns config. Handles regular posts and `like-of` favourites (with webmention sending). |
| `og.mjs` | Serves existing image URLs with the shared Night Shift renderer in PNG format. New shares use static JPEGs. |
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

Change the desktop and mobile links together in `partials/night/header.njk`. Keep the single shared head in `layouts/base.njk`. Check native navigation without JavaScript, then try opening an article, returning to the room and going back with audio enabled.

### Don't duplicate between `projects.json` and `external.js`
The homepage lists projects and the footer links to other writing sites. An item in both shows up twice.

### Tinylytics has no CORS
Can't be fetched from the browser. Use their embed script — add `<span class="tinylytics_hits">` / `<button class="tinylytics_kudos">` placeholders and the embed fills them. `setInterval` poll if you need to read values from JS (embed loads async).

### Behold.so response shape
`data.posts[0]`, not a flat array. Prefer `sizes.medium.mediaUrl` (stable) over raw `mediaUrl` (signed URL that expires).

### Filter performance
Filters called from `base.njk` / `listing.njk` run on every rendered page — hundreds of calls per build. Cache aggressively when inputs don't change (see `postsThisYear` in `config/stats.js` for the pattern).

### Miniroll embed
Supports `data-color-mode="light|dark|auto"`. Set the attribute **before** the script loads — create the `<script>` dynamically once theme is resolved. When toggling theme after load, update the iframe's `color_mode` query param.

### Workflow
- Feature branches over direct commits to `master`.
- Fizzy task descriptions are plain text (no Markdown rendering) — use blank lines for paragraph breaks.
- Verify behavior on the Vercel preview URL before merging UI changes.
- Update CLAUDE.md after significant architectural changes so it stays accurate.
