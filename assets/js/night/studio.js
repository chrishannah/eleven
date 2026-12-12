// Each marker belongs to a published story. Positions and hit areas are percentages of the illustration.
const studio = (() => {
  const objects = [
    {
      name: 'Lamy Safari',
      bounds: [32, 68, 19, 19],
      sound: 'page',
      photo: '/images/night/room/lamy.webp',
      alt: 'Sunset Pink, with a medium nib',
      href: '/post/lamy/',
      date: '13 April 2026',
      excerpt:
        'What I thought would be a simple upgrade from a typical ballpoint pen, turned out to be a little nudge toward being more intentional.',
    },
    {
      name: 'Custom keycaps',
      bounds: [68, 53, 17, 11],
      sound: 'key',
      photo: '/images/night/room/keys.webp',
      alt: 'Mint, pink and two red keys',
      href: '/custom-key-caps-for-my-keychron-k2-keyboard/',
      date: '12 January 2021',
      excerpt: 'I swapped the grey keycaps on my old keyboard for a set I designed myself.',
    },
    {
      name: 'Minolta Maxxum 3xi',
      bounds: [88, 60, 13, 12],
      sound: 'shutter',
      photo: '/images/night/room/minolta.webp',
      alt: 'A camera with a roll already inside',
      href: '/my-new-old-camera/',
      date: '12 August 2022',
      excerpt: 'It’s a rather odd story, but I’m now in possession of a Minolta Maxxum 3xi camera.',
    },
    {
      name: 'The bonsai',
      bounds: [36, 34, 12, 17],
      sound: 'page',
      photo: '/images/night/room/bonsai.webp',
      alt: 'A Japanese elm for my desk',
      style: 'bonsai',
      href: '/journal-2-mar-2019/',
      date: '2 March 2019',
      excerpt:
        'It was a bonsai tree that I ordered a few days ago. It’s a Zelkova (Japanese Elm) and it’s going to be sat on my desk in my home office.',
    },
    {
      name: 'Miniroll',
      bounds: [74, 37, 17, 17],
      sound: 'key',
      photo: '/images/icons/miniroll.png',
      alt: 'Miniroll app icon',
      style: 'miniroll',
      href: '/miniroll-discover/',
      date: '10 December 2026',
      excerpt:
        'If you find a blog you like, you can quickly add it to one of your blogrolls. Or if you want to follow someone else’s blogroll, you can do that as well!',
    },
    {
      name: '35mm film',
      bounds: [78, 19, 12, 10],
      sound: 'shutter',
      photo: '/images/night/room/downs.webp',
      alt: 'The Dunstable Downs on film',
      href: '/ive-finally-got-some-35mm-film-developed/',
      date: '2 June 2023',
      action: 'See the photos',
      excerpt:
        'After waiting quite a number of months, I finally finished three rolls of 35mm film, and I’ve just got the scans back.',
    },
    {
      name: 'Notebooks',
      bounds: [50, 43, 10, 10],
      sound: 'page',
      photo: '/images/night/room/lamy.webp',
      alt: 'An imperfect notebook',
      href: '/my-blog-isnt-a-perfect-moleskine-notebook/',
      date: '8 October 2023',
      excerpt:
        'But when I spend too much time refining the design of the blog, it makes me want to only publish the most elegant and perfect essays.',
    },
    {
      name: 'MacBook Pro',
      bounds: [89, 45, 11, 14],
      sound: 'key',
      href: '/i-ordered-a-new-laptop/',
      date: '9 December 2026',
      excerpt: 'I pulled the trigger and ordered a new MacBook Pro.',
    },
  ]

  const inspector = document.createElement('dialog')
  inspector.id = 'artifact'
  inspector.setAttribute('aria-labelledby', 'artifact-heading')
  const pad = (n) => String(n).padStart(2, '0')
  const next = (n) => (n + 1) % objects.length

  function inspect(n) {
    const item = objects[n]
    if (!item) return
    room.tap(item.sound)
    const media = item.photo
      ? `<img class="object-image ${item.style || ''}" src="${item.photo}" alt="${item.alt}">`
      : '<div class="laptop">16”<small>M5 Pro &nbsp; / &nbsp; 48 GB &nbsp; / &nbsp; 1 TB</small></div>'
    const focus = inspector.querySelector('button:focus')?.getAttribute('aria-label')
    inspector.innerHTML = `<div class="inspector-head">
      <div>${spark} Object ${pad(n + 1)} / ${pad(objects.length)}</div>
      <button aria-label="Close" data-dismiss>${icon('close')}</button>
      </div>${media}
      <div class="inspector-body"><div class="year">${item.date}</div>
      <h2 id="artifact-heading" aria-live="polite">${item.name}</h2><p>${item.excerpt}</p>
      <div class="object-links">
        <a class="more" href="${item.href}">${item.action || 'Read the post'} ${icon('arrow', 17)}</a>
        <div>
          <button aria-label="Previous object" data-object="${(n + objects.length - 1) % objects.length}">${icon('back')}</button>
          <button aria-label="Next object" data-object="${next(n)}">${icon('arrow')}</button>
        </div>
      </div></div>`
    if (!inspector.isConnected) document.body.append(inspector)
    if (!inspector.open) inspector.showModal()
    if (focus) inspector.querySelector(`button[aria-label="${focus}"]`)?.focus({ preventScroll: true })
    inspector.scrollTop = 0
  }

  function companion() {
    const article = $('.reading')
    if (!article || article.querySelector('.twin')) return
    const index = objects.findIndex((item) => item.href === location.pathname)
    if (index < 0) return
    const footer = article.querySelector('.tail')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'twin'
    button.dataset.object = next(index)
    button.innerHTML = `<span class="twin-image" aria-hidden="true"></span>
      <span><small>Elsewhere in the room</small><strong>${objects[next(index)].name}</strong></span>${icon('arrow', 20)}`
    if (footer) footer.before(button)
    else article.append(button)
  }

  function mount() {
    const diorama = $('#diorama')
    if (!diorama) return companion()
    if (diorama.querySelector('[data-object]')) return
    $('.studio .stars').innerHTML = Array.from(
      { length: 78 },
      (_, i) =>
        `<i style="--x:${(i * 71 + 3) % 101}%;--y:${(i * 153 + i * i * 4 + 3) % 100}%;--d:${1 + (i % 3)}px;--speed:${3 + (i % 5)}s;--delay:-${((i * 137) % 200) / 10}s"></i>`,
    ).join('')
    $('.studio .shortcuts').hidden = false
    diorama.insertAdjacentHTML(
      'beforeend',
      `
      <button class="in-room" data-switch-lamp aria-label="Switch desk lamp" style="left:66.3%;top:25%;width:8%;height:10%">
        <b aria-hidden="true">${icon('plus', 13)}</b><span>Desk lamp</span>
      </button>
      <button class="in-room" data-cycle-sky aria-label="Change the weather outside" style="left:48.5%;top:16%;width:12%;height:14%">
        <b aria-hidden="true">${icon('plus', 13)}</b><span>Change weather</span>
      </button>`,
    )
    objects.forEach(({ name, bounds }, i) => {
      const [x, y, w, h] = bounds
      diorama.insertAdjacentHTML(
        'beforeend',
        `<button aria-label="${name}" data-object="${i}"
        style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">
        <b aria-hidden="true">+</b><span>${name}</span></button>`,
      )
    })
  }

  inspector.addEventListener('click', (e) => {
    if (e.target !== inspector) return
    const r = inspector.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      inspector.close()
  })
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button[data-explore],button[data-object]')
    if (!target) return
    if (target.hasAttribute('data-object')) return inspect(Number(target.dataset.object))
    const active = $('#diorama').classList.toggle('active')
    target.setAttribute('aria-pressed', active)
    target.querySelector('span').textContent = active ? 'Hide markers' : 'Explore the room'
  })
  document.addEventListener('keydown', (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.repeat ||
      e.defaultPrevented ||
      e.target.isContentEditable ||
      e.target.matches('input,textarea,select')
    )
      return
    if (inspector.open && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      inspector.querySelectorAll('.object-links button')[Number(e.key === 'ArrowRight')].click()
    } else if (!$('dialog[open]') && route === 'home') {
      if (e.key.toLowerCase() === 'e') $('[data-explore]')?.click()
      if (e.key.toLowerCase() === 'r' && !document.body.classList.contains('cinema'))
        $('.studio [data-random]')?.click()
    }
  })
  return { mount, close: () => inspector.close() }
})()
