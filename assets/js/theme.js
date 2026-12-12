// Keep embedded players and Miniroll in sync with the resolved appearance.
// Only change a URL when necessary to avoid restarting active playback.
function syncEmbeds() {
    const mode = document.documentElement.dataset.theme;
    document.querySelectorAll('.music-player iframe, .blogroll-page iframe').forEach(player => {
        if (!player.src) return;
        const url = new URL(player.src);
        if (url.hostname === 'embed.music.apple.com') {
            url.searchParams.set('theme', mode);
        } else if (url.hostname === 'open.spotify.com') {
            if (mode === 'dark') url.searchParams.set('theme', '0');
            else url.searchParams.delete('theme');
        } else if (url.hostname === 'www.miniroll.app' || url.hostname === 'miniroll.app') {
            url.searchParams.set('color_mode', mode);
        } else {
            return;
        }
        if (player.src !== url.toString()) player.src = url.toString();
    });
}
addEventListener('daylight', syncEmbeds);

function mountEmbeds() {
    const blogroll = document.querySelector('[data-blogroll]');
    if (blogroll && !blogroll.querySelector('script')) {
        const script = document.createElement('script');
        script.src = blogroll.dataset.blogroll;
        Object.assign(script.dataset, {
            showTitle: 'true', showLatestPost: 'true', random: 'true', showSuggest: 'true',
            colorMode: document.documentElement.dataset.theme
        });
        blogroll.append(script);
    }
    syncEmbeds();
}
