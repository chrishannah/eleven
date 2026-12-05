// Derive official embed URLs locally: no API keys, lookups or extra frontmatter.
export default function musicPlayer(musicUrl) {
    let url;
    try {
        url = new URL(musicUrl);
    } catch {
        return null;
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;

    if (['album.link', 'song.link'].includes(url.hostname)) {
        const match = url.pathname.match(/^\/(?:([a-z]{2})\/)?i\/(\d+)\/?$/i);
        if (!match) return null;
        const type = url.hostname === 'song.link' ? 'song' : 'album';
        return applePlayer(`/${(match[1] || 'us').toLowerCase()}/${type}/${match[2]}`, type);
    }

    if (url.hostname === 'music.apple.com') {
        const match = url.pathname.match(/^\/([a-z]{2})\/(album|song)\/(?:[^/]+\/)?(\d+)\/?$/i);
        if (!match) return null;
        const track = url.searchParams.get('i');
        if (track && /^\d+$/.test(track)) {
            return applePlayer(`/${match[1].toLowerCase()}/song/${track}`, 'song');
        }
        return applePlayer(`/${match[1].toLowerCase()}/${match[2].toLowerCase()}/${match[3]}`, match[2].toLowerCase());
    }

    if (url.hostname === 'open.spotify.com') {
        const match = url.pathname.match(/^\/(?:intl-[a-z]{2}\/)?(album|track|playlist)\/([a-zA-Z0-9]{22})\/?$/);
        if (!match) return null;
        return {
            src: `https://open.spotify.com/embed/${match[1]}/${match[2]}`,
            provider: 'Spotify',
            height: match[1] === 'track' ? 152 : 352,
        };
    }

    return null;
}

function applePlayer(path, type) {
    return {
        src: `https://embed.music.apple.com${path}`,
        provider: 'Apple Music',
        height: type === 'song' ? 175 : 450,
    };
}
