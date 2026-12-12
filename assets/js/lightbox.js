// Reuse the gallery dialog for inline article photographs. Linked images
// keep their original destinations. Bind to the current article on each visit.
function initLightbox() {
    const viewer = $('#viewer');
    const images = $$('main article img:not(.u-photo, .project-icon, .app-icon, [width="24"], [height="24"])');
    for (const image of images) {
        if (image.closest('button, a, [data-view]')) continue;
        image.tabIndex = 0;
        image.dataset.zoom = '';
        image.setAttribute('role', 'button');
        image.setAttribute('aria-label', image.alt ? 'Enlarge ' + image.alt : 'Enlarge image');
        image.setAttribute('aria-haspopup', 'dialog');
        image.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                image.click();
            }
        });
        image.addEventListener('click', () => {
            delete viewer.dataset.gallery;
            viewer.innerHTML = `<button aria-label="Close" class="dismiss" data-dismiss>${icon('close',23)}</button>
                <img alt=""><div class="view-caption"></div>`;
            const full = $('img', viewer);
            full.src = image.currentSrc || image.src;
            full.alt = image.alt;
            full.onclick = () => viewer.close();
            $('.view-caption', viewer).textContent = image.alt;
            viewer.showModal();
        });
    }
}
