import test from 'node:test';
import assert from 'node:assert/strict';
import musicPlayer from '../config/music-player.js';

test('the existing Paramore album.link produces an Apple album player', () => {
    assert.deepEqual(musicPlayer('https://album.link/us/i/606661046'), {
        src: 'https://embed.music.apple.com/us/album/606661046',
        provider: 'Apple Music', height: 450,
    });
});

test('Apple links preserve storefronts and distinguish songs from albums', () => {
    assert.equal(musicPlayer('https://music.apple.com/gb/album/all-we-know-is-falling/606661046?utm_source=test').src,
        'https://embed.music.apple.com/gb/album/606661046');
    for (const url of ['https://song.link/gb/i/123456', 'https://music.apple.com/gb/song/title/123456',
        'https://music.apple.com/gb/album/title/606661046?i=123456']) {
        assert.deepEqual(musicPlayer(url), {
            src: 'https://embed.music.apple.com/gb/song/123456', provider: 'Apple Music', height: 175,
        });
    }
    assert.equal(musicPlayer('https://album.link/i/606661046').src, 'https://embed.music.apple.com/us/album/606661046');
});

test('direct Spotify links generate embeds without tracking parameters', () => {
    for (const type of ['album', 'track', 'playlist']) {
        const path = `${type}/0Lr4kGOYn9l83EjuK6cZFQ`;
        const player = musicPlayer(`https://open.spotify.com/intl-gb/${path}?si=tracking`);
        assert.equal(player.src, `https://open.spotify.com/embed/${path}`);
        assert.equal(player.height, type === 'track' ? 152 : 352);
    }
});

test('unknown, shortened, malformed and untrusted URLs gracefully omit the player', () => {
    for (const url of [undefined, null, '', '/music/', 'not a URL', 'https://album.link/short-code',
        'https://example.com/us/i/606661046', 'https://music.apple.com.evil.test/us/album/606661046',
        'https://music.apple.com/us/artist/paramore/123', 'https://album.link/us/i/not-an-id',
        'ftp://album.link/us/i/606661046', 'https://user:pass@album.link/us/i/606661046']) {
        assert.equal(musicPlayer(url), null, String(url));
    }
});
