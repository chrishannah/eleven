// Persist the appearance across homepage and article navigation.
(function () {
    'use strict';
    const root = document.documentElement;
    const systemDark = matchMedia('(prefers-color-scheme: dark)');
    let preference = root.dataset.theme || 'light';
    function applyTheme(theme) {
        preference = theme;
        root.setAttribute('data-theme', theme);
        document.querySelectorAll('input[name="appearance"]').forEach(input => {
            input.checked = input.value === theme;
        });
        const mode = theme === 'auto' ? (systemDark.matches ? 'dark' : 'light') : theme;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#2b2928' : '#faf8f3');
        const iframe = document.querySelector('.blogroll-content iframe');
        if (iframe && iframe.src) {
            const url = new URL(iframe.src);
            url.searchParams.set('color_mode', mode);
            if (iframe.src !== url.toString()) iframe.src = url.toString();
        }
        document.querySelectorAll('.music-player iframe').forEach(player => {
            const url = new URL(player.src);
            if (url.hostname === 'embed.music.apple.com') {
                url.searchParams.set('theme', mode);
            } else if (url.hostname === 'open.spotify.com') {
                // Spotify offers a dark variant and its default artwork-coloured variant.
                if (mode === 'dark') url.searchParams.set('theme', '0');
                else url.searchParams.delete('theme');
            } else {
                return;
            }
            // Changing src reloads the player; avoid interrupting it if the mode is unchanged.
            if (player.src !== url.toString()) player.src = url.toString();
        });
    }
    applyTheme(preference);
    document.querySelectorAll('input[name="appearance"]').forEach(input => {
        input.addEventListener('change', () => {
            if (!input.checked) return;
            try { localStorage.setItem('theme-preference', input.value); } catch (e) {}
            applyTheme(input.value);
        });
    });
    systemDark.addEventListener('change', () => { if (preference === 'auto') applyTheme('auto'); });
})();
