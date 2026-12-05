// THROWAWAY: URL state only. This script is included only by preview:styles.
(() => {
    const variants = [
        ['Dispatch', 'A red editorial masthead, newspaper lead and project margin.'],
        ['Field Notes', 'Three columns, a ruled notebook and a photographic left rail.'],
        ['Contact Sheet', 'Photography sets the tone; spacious writing follows.'],
        ['Workshop', 'Try the app first, then read the stories behind the work.'],
        ['Commonplace', 'A quiet reading room, expressive titles and a personal margin.'],
        ['Swiss', 'Oversized sans-serif type, hard rules and numbered stories.'],
        ['Postcards', 'Warm paper, tactile story cards and a scrapbook of photographs.'],
        ['Library', 'A blue masthead and a three-column personal catalogue.'],
        ['Studio', 'Lilac panels, sculptural photography and a playful title.'],
        ['Index', 'A compact Tokyo-coloured journal with a project shelf.'],
        ['Combined direction', 'Writing first, a smaller project margin and four photo frames.']
    ];
    const root = document.getElementById('style-prototype');
    const select = document.getElementById('style-select');
    const stage = document.getElementById('style-stage');
    variants.forEach(([name], index) => select.add(new Option(`${String(index + 1).padStart(2, '0')} / ${name}`, String(index + 1))));
    let current = Number(new URL(location.href).searchParams.get('variant'));
    const appearance = document.getElementById('prototype-appearance');
    const systemDark = matchMedia('(prefers-color-scheme: dark)');
    let mode = new URL(location.href).searchParams.get('mode') || 'light';
    if (!['light', 'dark', 'auto'].includes(mode)) mode = 'light';
    function applyAppearance() {
        const resolved = mode === 'auto' ? (systemDark.matches ? 'dark' : 'light') : mode;
        root.setAttribute('data-preview-mode', resolved);
        appearance.value = mode;
        document.getElementById('prototype-appearance-control').hidden = current !== 11;
    }
    appearance.addEventListener('change', () => {
        mode = appearance.value;
        applyAppearance();
        const url = new URL(location.href);
        url.searchParams.set('mode', mode);
        history.replaceState(null, '', url);
    });
    systemDark.addEventListener('change', () => { if (mode === 'auto') applyAppearance(); });
    const frames = ['border', 'mount', 'print', 'soft'];
    let frame = new URL(location.href).searchParams.get('frame') || 'mount';
    if (!frames.includes(frame)) frame = 'mount';
    function applyFrame() {
        root.setAttribute('data-photo-frame', frame);
        root.querySelectorAll('.photo-frame-select').forEach(control => { control.value = frame; });
    }
    // Keep keyboard order aligned with the mobile placement after the first story.
    const phoneLayout = matchMedia('(max-width: 600px)');
    function placeProjects() {
        const feed = stage.querySelector('.combined-feed');
        const projects = stage.querySelector('.combined-projects');
        if (!feed || !projects) return;
        if (phoneLayout.matches) feed.querySelector('.story').after(projects);
        else feed.append(projects);
    }
    phoneLayout.addEventListener('change', placeProjects);
    root.addEventListener('change', event => {
        if (!event.target.matches('.photo-frame-select')) return;
        frame = event.target.value;
        applyFrame();
        const url = new URL(location.href);
        url.searchParams.set('frame', frame);
        history.replaceState(null, '', url);
    });
    function render(next, updateUrl = true) {
        current = ((next - 1 + variants.length) % variants.length) + 1;
        const template = document.getElementById(`home-style-${current}`);
        stage.replaceChildren(template.content.cloneNode(true));
        document.documentElement.setAttribute('data-style-prototype', String(current));
        root.hidden = false;
        applyFrame();
        applyAppearance();
        placeProjects();
        select.value = String(current);
        document.getElementById('style-description').textContent = variants[current - 1][1];
        if (updateUrl) {
            const url = new URL(location.href);
            url.searchParams.set('variant', String(current));
            history.replaceState(null, '', url);
        }
        scrollTo(0, 0);
    }
    select.addEventListener('change', () => render(Number(select.value)));
    document.getElementById('style-prev').addEventListener('click', () => render(current - 1));
    document.getElementById('style-next').addEventListener('click', () => render(current + 1));
    addEventListener('keydown', event => {
        if (event.target.closest('input, textarea, select, button, [contenteditable="true"]') || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            render(current + (event.key === 'ArrowRight' ? 1 : -1));
        }
    });
    if (Number.isInteger(current) && current >= 1 && current <= variants.length) render(current, false);
})();
