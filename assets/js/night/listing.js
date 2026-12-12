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

    function stepCarousel(button) {
        const carousel = button.closest("[data-carousel]");
        const order = carousel.dataset.carousel.split(",");
        const next = (Number(carousel.dataset.at) + Number(button.dataset.step) + order.length) % order.length;
        const figure = document.getElementById("photo-" + order[next]).closest("figure");
        carousel.querySelector("figure:not([hidden])").hidden = true;
        figure.hidden = false;
        carousel.dataset.at = next;
        carousel.querySelector(".photo-caption span").textContent = figure.querySelector("figcaption").textContent;
    }

    function showPhoto(index) {
        const photos = Array.from(document.querySelectorAll("main .open-photo[data-view]"));
        const viewer = document.getElementById("viewer");
        const current = (index + photos.length) % photos.length;
        const photo = photos[current];
        if (!photo) return;
        if (!viewer.hasAttribute("data-gallery") || !viewer.querySelector("[data-slide]")) {
            viewer.dataset.gallery = "";
            viewer.innerHTML = `
                <button aria-label="Close" class="dismiss" data-dismiss>${icon("close", 23)}</button>
                <img alt="">
                <div class="view-caption" aria-live="polite">
                    <a></a>
                    <button aria-label="Previous" data-slide="-1">${icon("back", 22)}</button>
                    <span></span>
                    <button aria-label="Next" data-slide="1">${icon("arrow", 22)}</button>
                </div>`;
        }
        viewer.dataset.index = current;
        const image = viewer.querySelector("img");
        image.alt = photo.querySelector("img").alt;
        image.src = photo.dataset.src;
        const link = viewer.querySelector("a");
        link.href = photo.href;
        link.textContent = photo.closest("figure").querySelector("figcaption").textContent + " ";
        link.insertAdjacentHTML("beforeend", icon("arrow", 15));
        viewer.querySelector("span").textContent = String(current + 1).padStart(2, "0") + " / " + photos.length;
        if (!viewer.open) viewer.showModal();
    }

    document.addEventListener("click", event => {
        const target = event.target.closest("button, a");
        if (!target || event.defaultPrevented) return;
        if (target.matches("[data-log]")) filterWriting(target);
        if (target.matches("[data-carousel] [data-step]")) stepCarousel(target);
        if (target.matches("main .open-photo[data-view]") && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            if (!document.getElementById("viewer")?.showModal) return;
            event.preventDefault();
            const photos = Array.from(document.querySelectorAll("main .open-photo[data-view]"));
            showPhoto(photos.indexOf(target));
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

    document.documentElement.classList.add("listing-enabled");
})();
