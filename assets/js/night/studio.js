// Eleventy includes only objects with published stories in this bundle.
const studio = (() => {
  const objects = studioObjects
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
      ? '<img class="object-image" alt="">'
      : `<div class="laptop" aria-hidden="true">${icon('code', 72)}</div>`
    const focus = inspector.querySelector('button:focus')?.getAttribute('aria-label')
    inspector.innerHTML = `<div class="inspector-head">
      <div>${spark} Object ${pad(n + 1)} / ${pad(objects.length)}</div>
      <button aria-label="Close" data-dismiss>${icon('close')}</button>
      </div>${media}
      <div class="inspector-body"><div class="year"></div>
      <h2 id="artifact-heading" aria-live="polite"></h2><p></p>
      <div class="object-links">
        <a class="more">${icon('arrow', 17)}</a>
        <div${objects.length < 2 ? ' hidden' : ''}>
          <button aria-label="Previous object" data-object="${(n + objects.length - 1) % objects.length}">${icon('back')}</button>
          <button aria-label="Next object" data-object="${next(n)}">${icon('arrow')}</button>
        </div>
      </div></div>`
    const image = inspector.querySelector('img')
    if (image) {
      image.src = item.photo
      if (item.style) image.classList.add(item.style)
    }
    inspector.querySelector('.year').textContent = item.date
    inspector.querySelector('#artifact-heading').textContent = item.name
    inspector.querySelector('.inspector-body p').textContent = item.excerpt
    const link = inspector.querySelector('.more')
    link.href = item.href
    link.prepend(item.title)
    if (!inspector.isConnected) document.body.append(inspector)
    if (!inspector.open) inspector.showModal()
    if (focus) inspector.querySelector(`button[aria-label="${focus}"]`)?.focus({ preventScroll: true })
    inspector.scrollTop = 0
  }

  function companion() {
    const article = $('.reading')
    if (!article || article.querySelector('.twin')) return
    const index = objects.findIndex((item) => item.href === location.pathname)
    if (index < 0 || objects.length < 2) return
    const footer = article.querySelector('.tail')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'twin'
    button.dataset.object = next(index)
    button.innerHTML = `<span class="twin-image" aria-hidden="true"></span>
      <span><small>Elsewhere in the room</small><strong></strong></span>${icon('arrow', 20)}`
    button.querySelector('strong').textContent = objects[next(index)].name
    if (footer) footer.before(button)
    else article.append(button)
  }

  function mount() {
    const diorama = $('#diorama')
    if (!diorama) return companion()
    if (diorama.querySelector('[data-switch-lamp]')) return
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
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.object = i
      button.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`
      button.setAttribute('aria-label', name)
      button.innerHTML = '<b aria-hidden="true">+</b><span></span>'
      button.querySelector('span').textContent = name
      diorama.append(button)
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
    if (inspector.open && objects.length > 1 && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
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
