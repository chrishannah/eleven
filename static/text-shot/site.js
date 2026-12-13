(() => {
  const collections = {
    Scenery: ['Alpine', 'Tide', 'Skyline', 'Dusk', 'Mesa', 'Harbour'],
    Print: ['Letterpress', 'Edition', 'Typewriter', 'Gazette', 'Sonnet', 'Classic'],
    Graphic: ['Eclipse', 'Bauhaus', 'Vinyl', 'Poster', 'Terminal', 'Signal'],
    Paper: ['Herbarium', 'Notebook', 'Deco', 'Porcelain', 'Postcard', 'Proof']
  };
  // The same action in all three capture sets has the same number.
  const features = [
    ['Start with', 'a sentence.', 'Type a line or paste a whole passage. Add the author, title and source, then watch the preview change as you write.', 'A passage from Walden in the Alpine editor'],
    ['Change', 'the scene.', 'Switch templates without losing your words, attribution or image size. Choose Light, Dark, Paper or Red for the editor itself.', 'An italic quote above the waves in Tide, with the Paper interface'],
    ['Find your', 'type.', 'Use a favourite installed font, adjust the line spacing and set the size of the type. Keep the emphasis in a passage with Markdown.', 'Typography controls and a quote by Oscar Wilde in Eclipse'],
    ['Choose', 'the frame.', 'Make a square post, a portrait or a full-height story. For a longer passage, let the canvas grow with the words.', 'The portrait canvas with Mesa artwork and Red interface'],
    ['Add an', 'illustration.', 'Pair any of the ten illustrations with a layout of your choice. Try a border of poppies around Jane Austen, or give a poem a skyline.', 'A quote from Emma above the flowers in Herbarium'],
    ['Lift text', 'from photos.', 'Pick a photo of a page and review the text before adding it to your quote. Recognition happens on your device.', 'A passage from Walden in the Review Text sheet'],
    ['Keep your', 'favourites.', 'Bookmark an editable quote to revisit later. Save just the style to give a whole series of images the same look.', 'Saved shots and styles in the local Library'],
    ['Share', 'the result.', 'Export a PNG or JPEG, copy the image or save it to Photos. Use a transparent PNG for slides, and copy the alt text for a post.', 'The Harbour design in the export sheet with format and sharing options']
  ];
  const $ = selector => document.querySelector(selector);
  const viewer = $('#viewer');
  const film = $('#film');
  const screenLink = $('.screen');
  const prints = $('.prints');
  let device = $('#devices [aria-pressed=true]');
  let feature = 0;
  let collection = collections.Scenery;
  let printIndex = 0;
  let viewingPrint = false;

  function choose(group, onSelect) {
    group.hidden = false;
    const buttons = group.querySelectorAll('button');
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const option of buttons) option.setAttribute('aria-pressed', option === button);
        onSelect(button);
      });
    }
  }

  function showCollection(names) {
    collection = names;
    prints.replaceChildren(...names.map((name, index) => {
      const button = document.createElement('button');
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      image.src = 'images/prints/' + name + '.webp';
      button.append(image, name);
      button.setAttribute('aria-label', 'Enlarge ' + name + ' template');
      button.addEventListener('click', () => {
        viewingPrint = true;
        printIndex = index;
        showImage();
        viewer.showModal();
      });
      return button;
    }));
  }

  function showFeature() {
    const [heading, emphasis, description, alt] = features[feature];
    const italic = document.createElement('em');
    italic.textContent = emphasis;
    $('#editor-title').replaceChildren(heading + ' ', italic);
    $('.description p').textContent = description;
    $('.tour .position').textContent = String(feature + 1).padStart(2, '0') + ' / ' + String(features.length).padStart(2, '0');
    const type = device.dataset.device;
    const image = screenLink.querySelector('img');
    image.className = type === 'Mac' ? 'window' : type.toLowerCase();
    image.alt = alt + ' on ' + device.textContent;
    image.src = screenLink.href = 'images/app/' + type + '-' + (feature + 1) + '.webp';
    screenLink.setAttribute('aria-label', 'Enlarge ' + device.textContent + ' screenshot');
  }

  function showImage() {
    const name = collection[printIndex];
    const image = viewer.querySelector('img');
    image.src = viewingPrint ? 'images/prints/' + name + '.webp' : screenLink.href;
    image.alt = viewingPrint
      ? '“I went to the woods because I wished to live deliberately.” Henry David Thoreau, Walden. ' + name + ' template.'
      : screenLink.querySelector('img').alt;
    $('#viewer .position').textContent = viewingPrint ? name : device.textContent + ' · ' + (feature + 1) + ' / ' + features.length;
  }

  function move(step) {
    if (viewer.open && viewingPrint) {
      printIndex = (printIndex + step + collection.length) % collection.length;
    } else {
      feature = (feature + step + features.length) % features.length;
      showFeature();
    }
    if (viewer.open) showImage();
  }

  choose($('#collections'), button => showCollection(collections[button.textContent]));
  showCollection(collection);
  choose($('#devices'), button => {
    device = button;
    showFeature();
  });
  $('.tour .paging').hidden = false;
  document.querySelectorAll('.paging').forEach(group => {
    group.querySelector('.back').onclick = () => move(-1);
    group.querySelector('.next').onclick = () => move(1);
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') move(1);
    if (event.key === 'ArrowLeft') move(-1);
  });
  // Leave vertical scrolling and two-finger zoom to the browser.
  let start;
  viewer.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  });
  viewer.addEventListener('touchend', event => {
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 2) {
      move(dx < 0 ? 1 : -1);
    }
    start = null;
  });
  screenLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    viewingPrint = false;
    showImage();
    viewer.showModal();
  });
  for (const modal of [viewer, film]) {
    modal.querySelector('.close').onclick = () => modal.close();
    modal.addEventListener('click', event => {
      if (event.target === modal) modal.close();
    });
  }

  // Nothing from YouTube is requested before someone chooses to watch.
  const player = $('.player');
  const id = film.dataset.youtubeId.trim();
  const useYouTube = /^[\w-]{11}$/.test(id);
  document.querySelectorAll('.film-link').forEach(link => {
    if (useYouTube) link.href = 'https://www.youtube.com/watch?v=' + id;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      film.showModal();
      if (useYouTube) {
        const frame = document.createElement('iframe');
        frame.title = 'Text Shot — Turn words into images';
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1';
        player.append(frame);
      } else {
        const video = document.createElement('video');
        video.controls = video.playsInline = true;
        video.src = link.href;
        player.append(video);
        video.play().catch(() => { /* Native controls remain available. */ });
      }
    });
  });
  film.addEventListener('close', () => {
    player.querySelector('video')?.pause();
    player.replaceChildren();
  });
})();
