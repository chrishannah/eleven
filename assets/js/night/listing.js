(() => {
    // The reader swaps main on navigation. Always use the current page's gallery.
    function filterWriting(button) {
        const filter = button.dataset.log;
        for (const option of document.querySelectorAll("[data-log]")) {
            option.setAttribute("aria-pressed", option === button);
        }
        let count = 0;
        for (const row of document.querySelectorAll("#log [data-entry]")) {
            row.hidden = filter !== "all" && row.dataset.entry !== filter;
            if (!row.hidden) count++;
        }
        const status = document.querySelector(".log-status");
        status.classList.toggle("empty", count === 0);
        status.textContent = count
            ? count + (count === 1 ? " entry shown." : " entries shown.")
            : "No " + filter + "s on this page.";
    }

    // Render the first slide in HTML. Load the rest only when someone browses photos.
    let loading, photos;
    function loadPhotos() {
        return loading ??= fetch('/night/photos.json')
            .then(response => {
                if (!response.ok) throw new Error('Photo index unavailable');
                return response.json();
            })
            .then(items => {
                if (!items.length) throw new Error('No photos');
                photos = items;
            })
            .catch(error => { loading = null; throw error; });
    }

    function setSlide(carousel, photo) {
        const link = carousel.querySelector('[data-view]');
        const image = link.querySelector('img');
        link.id = 'photo-' + photo.id;
        link.dataset.view = photo.id;
        link.href = photo.post;
        link.setAttribute('aria-label', 'View ' + photo.caption);
        image.width = photo.width;
        image.height = photo.height;
        image.alt = photo.alt;
        image.src = photo.thumb;
        carousel.querySelector('.photo-caption span').textContent = photo.caption;
    }

    async function browse(button) {
        const carousel = button.closest('[data-carousel]');
        const link = carousel?.querySelector('[data-view]') || button;
        try {
            await loadPhotos();
        } catch {
            if (!button.isConnected) return;
            if (button.hasAttribute('data-step')) location.assign('/photography/');
            else location.assign(link.href);
            return;
        }
        if (!link.isConnected) return;
        const at = photos.findIndex(photo => photo.id === link.dataset.view);
        if (button.hasAttribute('data-step')) {
            const index = (at + Number(button.dataset.step) + photos.length) % photos.length;
            setSlide(carousel, photos[index]);
        } else if (at >= 0) showPhoto(at);
        else location.assign(link.href);
    }

    function showPhoto(index) {
        const viewer = document.getElementById("viewer");
        const current = (index + photos.length) % photos.length;
        const photo = photos[current];
        if (!photo) return;
        if (!viewer.hasAttribute("data-gallery") || !viewer.querySelector("[data-slide]")) {
            viewer.dataset.gallery = "";
            viewer.innerHTML = `
                <button aria-label="Close" class="dismiss" data-dismiss>${icon("close", 23)}</button>
                <img alt="" referrerpolicy="no-referrer">
                <div class="view-caption" aria-live="polite">
                    <a></a>
                    <button aria-label="Previous" data-slide="-1">${icon("back", 22)}</button>
                    <span></span>
                    <button aria-label="Next" data-slide="1">${icon("arrow", 22)}</button>
                </div>`;
        }
        viewer.dataset.index = current;
        const image = viewer.querySelector("img");
        image.alt = photo.alt;
        image.onerror = () => {
            image.onerror = null;
            image.src = photo.thumb;
        };
        image.src = photo.src;
        const link = viewer.querySelector("a");
        link.href = photo.post;
        link.textContent = photo.caption + " ";
        link.insertAdjacentHTML("beforeend", icon("arrow", 15));
        viewer.querySelector("span").textContent = String(current + 1).padStart(2, "0") + " / " + photos.length;
        if (!viewer.open) viewer.showModal();
    }

    document.addEventListener("click", event => {
        const target = event.target.closest("button, a");
        if (!target || event.defaultPrevented) return;
        if (target.matches("[data-log]")) filterWriting(target);
        if (target.matches("[data-carousel] [data-step]")) browse(target);
        if (target.matches("main .open-photo[data-view]") && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            if (!document.getElementById("viewer")?.showModal) return;
            event.preventDefault();
            browse(target);
        }
        if (target.matches("#viewer[data-gallery] [data-slide]")) {
            showPhoto(Number(target.closest("#viewer").dataset.index) + Number(target.dataset.slide));
        }
    });

    document.addEventListener("keydown", event => {
        const viewer = document.querySelector("#viewer[open][data-gallery]");
        if (!viewer || event.defaultPrevented || event.metaKey || event.altKey || event.ctrlKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            showPhoto(Number(viewer.dataset.index) + (event.key === "ArrowLeft" ? -1 : 1));
        }
    });

    // Search links can land on a photograph inside the collapsed archive.
    function revealTarget() {
        const target = document.querySelector('.photo-grid .open-photo:target');
        const details = target?.closest('details');
        if (details && !details.open) {
            details.open = true;
            target.scrollIntoView();
        }
    }
    addEventListener('hashchange', revealTarget);
    revealTarget();
    document.documentElement.classList.add("listing-enabled");
})();
