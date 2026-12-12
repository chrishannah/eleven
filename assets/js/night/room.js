// This player lives outside the page renderer so a post can keep the soundtrack.
const room = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const weather = {
    rain: 'Rain on glass',
    snow: 'Soft snowfall',
    get clear() {
      return sunlight.current.theme === 'light' ? 'Summer breeze' : 'Summer night'
    },
  }
  const defaults = { master: 0.62, outside: 0.8, keys: 0, typingLevel: 0.52, vinyl: 0 }
  const state = {
    weather: 'rain',
    ...defaults,
    lamp: true,
    motion: !reduced.matches,
  }
  const storage = 'night-shift.mix.v1'
  try {
    const saved = JSON.parse(localStorage.getItem(storage) || '{}')
    if (Object.hasOwn(weather, saved.weather)) state.weather = saved.weather
    for (const name of ['master', 'outside', 'keys', 'vinyl']) {
      if (typeof saved[name] === 'number' && saved[name] >= 0 && saved[name] <= 1) state[name] = saved[name]
    }
    // The old mix included 32% typing even when only the weather had been changed.
    if (saved.typingLevel === undefined && saved.keys === 0.32) state.keys = 0
    if (typeof saved.typingLevel === 'number' && saved.typingLevel > 0 && saved.typingLevel <= 1)
      state.typingLevel = saved.typingLevel
    if (state.keys) state.typingLevel = state.keys
    if (typeof saved.lamp === 'boolean') state.lamp = saved.lamp
    if (saved.motion === false) state.motion = false
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(storage, JSON.stringify(state))
    } catch {}
  }
  const paths = {
    pause:
      '<path d="M6 5q0-1 1-1h2q1 0 1 1v14q0 1-1 1H7q-1 0-1-1ZM14 5q0-1 1-1h2q1 0 1 1v14q0 1-1 1h-2q-1 0-1-1Z" stroke="none" fill="currentColor"/>',
    play: '<path d="M6 4.6q0-2 1.9-1l12.2 7.1q1.9 1.2 0 2.5L7.9 20.4q-1.9 1-1.9-1z" stroke="none" fill="currentColor"/>',
    mix: '<path d="M3 6h3m5 0h10M3 12h10m5 0h3M3 18h4m5 0h9"/><circle cx="8.5" cy="6" r="2.3"/><circle cx="15.5" cy="12" r="2.3"/><circle cx="9.5" cy="18" r="2.3"/>',
    small: '<path d="M3 9h6V3M21 9h-6V3M3 15h6v6M21 15h-6v6"/>',
    check: '<path d="m5 13 4 4L19 6"/>',
    v: '<path d="m6 9 6 6 6-6"/>',
    lamp: '<path d="m10 3-5 9h14l-5-9zM12 12v8m-5 1h10m-1-9v4"/>',
    movement: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 7v4l3 2"/>',
    left: '<path d="M19 12H4m6-6-6 6 6 6"/>',
  }
  const glyph = (id, w = 19) =>
    paths[id]
      ? `<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths[id]}</svg>`
      : icon(id, w)
  function sprite(mode) {
    if (mode === 'clear' && sunlight.current.theme === 'light') return appearance.sunIcon('day')
    const cloud = `<path fill="#aaa2f6" d="M3 9h3V6h3V4h7v2h3v3h3v6H2v-4h1z"/><path fill="#e5deff" d="M3 9h3V6h3V4h7v2h3v3h-3V7h-5v2H8v2H5v2H3z"/><path d="M5 14h16" stroke="#7774d0" stroke-width="2"/>`
    const art = {
      typing:
        '<path fill="#9384d7" d="M1 6h22v13H1z"/><path fill="#d6c1ff" d="M1 5h22v12H1z"/><path fill="#453a72" d="M3 7h3v2H3zm5 0h3v2H8zm5 0h3v2h-3zm5 0h3v2h-3zM3 11h3v2H3zm5 0h3v2H8zm5 0h3v2h-3zm5 0h3v2h-3zM7 14h10v2H7z"/><path fill="#48c4a6" d="M18 14h3v2h-3z"/>',
      rain: cloud + '<path stroke="#8ddaff" stroke-width="2" d="M7 17v3H5v3m7-7v3h-2v3m8-5v3h-2v3"/>',
      snow: cloud + '<path fill="#f2faff" d="M4 17h3v3H4zm6 3h3v3h-3zm6-3h3v3h-3z"/>',
      clear:
        '<path fill="#ffbd66" d="M9 2h4v3h-2v5h2v3h3v2h5v3h-3v2h-3v2H8v-2H5v-2H3V8h2V5h4z"/><path fill="#fff1be" d="M9 2h4v3h-2v5h2v3h3v2h5v2h-8v-2h-3v-3H8V5h1z"/><path fill="#fff4d7" d="M18 1h2v3h3v2h-3v3h-2V6h-3V4h3z"/>',
    }
    return `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges">${art[mode]}</svg>`
  }
  let scene,
    playing = false,
    cinema = false,
    token = 0,
    deadline = 0,
    clock = 0,
    nap = 0,
    panel = '',
    trigger,
    observer,
    idle,
    positionBefore = 0
  let fromPost = false,
    entering = false
  const controls = document.createElement('div')
  controls.id = 'room-player'
  controls.setAttribute('role', 'group')
  controls.setAttribute('aria-label', 'Room ambience')
  controls.innerHTML = `<button type="button" data-play-room aria-keyshortcuts="M"></button>
    <button type="button" data-panel="weather" aria-controls="sky-options" aria-expanded="false"></button>
    <span class="wave" aria-hidden="true">${[4, 10, 16, 7, 20, 14, 8, 16, 22, 13, 9, 16, 7, 11, 4].map((h, i) => `<i style="--h:${h}px;--t:${0.39 + ((i * 17) % 26) * 0.035}s;--d:-${i * 0.16}s"></i>`).join('')}</span>
    <span class="break"></span>
    <button type="button" data-panel="mix" aria-controls="room-mix" aria-expanded="false" aria-label="Room settings" title="Adjust the mix, lamp and motion">${glyph('mix', 20)}</button>
    <button type="button" data-theatre aria-keyshortcuts="F"></button>`
  const floating = document.createElement('div')
  floating.id = 'mini-room'
  floating.hidden = true
  const pop = document.createElement('div')
  pop.id = 'room-pop'
  pop.hidden = true
  const live = document.createElement('div')
  live.className = 'sr-only'
  live.setAttribute('role', 'status')
  document.body.append(floating, pop, live)
  const slider = (id, name) =>
    `<label class="mix-row" for="mix-${id}"><span data-label="${id}">${name}</span><input id="mix-${id}" type="range" data-level="${id}" min="0" max="100" value="${Math.round(state[id] * 100)}"><output aria-hidden="true">${Math.round(state[id] * 100)}</output></label>`
  pop.innerHTML = `<section id="sky-options" role="group" aria-label="Room sounds">
    ${Object.entries(weather)
      .map(([id, name]) => `<button data-weather="${id}">${sprite(id)}${name}${glyph('check', 17)}</button>`)
      .join('')}
    <div class="mix-divider"></div>
    <button type="button" data-typing class="toggle" role="switch">${sprite('typing')}Typing<span></span></button>
  </section><section id="room-mix" role="group" aria-label="Room settings">
  <div class="mix-top"><h2>Room settings</h2><button data-close-mix aria-label="Close settings">${icon('close')}</button></div>
  ${slider('master', 'Volume')}
  <div class="mix-divider"></div>
  ${slider('outside', 'Rain')}
  ${slider('keys', 'Typing')}
  ${slider('vinyl', 'Vinyl piano')}
  <div class="mix-divider"></div>
  <button class="toggle" data-light role="switch">${glyph('lamp')}Desk lamp<span></span></button>
  <button class="toggle" data-motion role="switch">${glyph('movement')}Animation<span></span></button>
  <label class="timer">${glyph('timer')}Sleep timer<select id="sleep"><option value="0">Off</option>${[15, 30, 60].map((n) => `<option value="${n}">${n} minutes</option>`).join('')}</select></label>
  <div class="mix-foot"><button data-starting></button><button data-defaults>Reset mix</button></div>
  </section>`
  const select = (sel) => controls.querySelector(sel)
  const find = (sel) => pop.querySelector(sel)
  const options = find('#sky-options'),
    mix = find('#room-mix')
  const play = select('[data-play-room]'),
    sky = select('[data-panel=weather]'),
    theatre = select('[data-theatre]')
  const tap = (type) => window.roomSound?.tap(type)
  function clockLabel() {
    const el = $('#night-clock')
    if (el) el.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }
  function cinemaHeader() {
    return `<div class="room-title"><button data-exit>${glyph('left', 18)} Back to blog</button>
     <span>${spark} Night Shift</span><time id="night-clock"></time></div>`
  }
  function updatePlayer() {
    const text = playing ? 'Pause room sounds' : 'Play room sounds'
    play.setAttribute('aria-label', text)
    play.title = text + ' (M)'
    play.innerHTML = glyph(playing ? 'pause' : 'play', 18)
    controls.classList.toggle('playing', playing)
    const outside = {
      rain: 'Rain',
      snow: 'Snow',
      clear: sunlight.current.theme === 'light' ? 'Breeze' : 'Night air',
    }[state.weather]
    const typing = state.keys > 0
    const label = typing ? (state.outside ? outside + ' + typing' : 'Typing') : weather[state.weather]
    sky.innerHTML =
      sprite(typing && !state.outside ? 'typing' : state.weather) + '<span>' + label + '</span>' + glyph('v', 15)
    sky.setAttribute('aria-label', 'Room sounds, ' + label)
    find('[data-typing]').setAttribute('aria-checked', typing)
    const full = cinema ? 'Back to blog' : 'Expand room'
    theatre.setAttribute('aria-label', full)
    theatre.title = full + ' (F)'
    theatre.innerHTML = glyph(cinema ? 'small' : 'expand', 19)
    find('[data-starting]').innerHTML = play.innerHTML + (playing ? 'Pause' : 'Play sounds')
    find('[data-label=outside]').textContent = outside
    find('[data-light]').setAttribute('aria-checked', state.lamp)
    find('[data-motion]').setAttribute('aria-checked', state.motion)
    for (const b of options.querySelectorAll('[data-weather]'))
      b.setAttribute('aria-pressed', b.dataset.weather === state.weather)
    for (const input of pop.querySelectorAll('input')) {
      input.value = Math.round(state[input.dataset.level] * 100)
      input.nextElementSibling.textContent = input.value
      input.style.setProperty('--value', input.value + '%')
      input.setAttribute('aria-valuetext', input.value + '%')
    }
    document.body.classList.toggle('no-motion', !state.motion)
    document.body.classList.toggle('lights-out', !state.lamp)
    document.body.dataset.weather = state.weather
    const lamp = $('[data-switch-lamp]')
    if (lamp) lamp.setAttribute('aria-pressed', state.lamp)
    clockLabel()
    floating.hidden = !playing || controls.parentElement !== floating
    const quick = $('[data-listen]')
    if (quick) {
      quick.innerHTML = glyph(playing ? 'pause' : 'play', 15)
      quick.title = text + ' (M)'
      quick.setAttribute('aria-label', text)
    }
  }
  function sync(refresh = true) {
    updatePlayer()
    save()
    if (playing) roomSound.update(state)
    if (refresh) scene?.refresh()
  }
  function close(restore = false) {
    if (!panel) return
    trigger.setAttribute('aria-expanded', 'false')
    panel = ''
    pop.hidden = true
    if (restore) trigger.focus({ preventScroll: true })
    if (cinema) wake()
  }
  function position() {
    if (!panel) return
    pop.style.maxHeight = ''
    const r = controls.getBoundingClientRect(),
      h = window.innerHeight,
      w = window.innerWidth
    const width = pop.offsetWidth
    const yUp = h - r.bottom < pop.offsetHeight + 14 && r.top > h - r.bottom
    const available = (yUp ? r.top : h - r.bottom) - 20
    const centered = available < Math.min(270, pop.offsetHeight)
    pop.style.maxHeight = (centered ? h - 30 : available) + 'px'
    const tall = pop.offsetHeight
    const x = panel === 'mix' ? r.right - width : r.left + 45
    pop.style.left = Math.max(10, Math.min(w - width - 10, x)) + 'px'
    pop.style.top = (centered ? (h - tall) * 0.5 : yUp ? r.top - tall - 9 : r.bottom + 9) + 'px'
  }
  function show(b) {
    const id = b.dataset.panel
    if (id === panel) {
      close(true)
      return
    }
    close(false)
    trigger = b
    panel = id
    options.hidden = panel !== 'weather'
    mix.hidden = panel !== 'mix'
    pop.hidden = false
    pop.style.maxHeight = ''
    pop.scrollTop = 0
    b.setAttribute('aria-expanded', 'true')
    position()
    const first = panel === 'mix' ? find('[data-close-mix]') : find('[aria-pressed=true]')
    first.focus({ preventScroll: true })
  }
  function timer() {
    clearInterval(nap)
    const length = Number(find('#sleep').value)
    deadline = 0
    if (!playing) return
    roomSound.update(state)
    if (!length) return
    deadline = Date.now() + length * 60000
    nap = setInterval(() => {
      const secs = (deadline - Date.now()) / 1000
      if (secs < 1) {
        find('#sleep').value = '0'
        stop()
        live.textContent = 'Sleep timer ended'
      } else if (secs < 12) roomSound.update({ ...state, master: (state.master * secs) / 12 })
    }, 500)
  }
  function stop() {
    token++
    playing = false
    clearInterval(nap)
    deadline = 0
    window.roomSound?.stop()
    if (controls.parentElement === floating) close()
    updatePlayer()
  }
  async function togglePlay() {
    if (playing) {
      stop()
      return
    }
    const current = ++token
    if (!state.master) state.master = 0.5
    if (!state.keys && !state.outside && !state.vinyl) state.outside = 0.7
    playing = true
    updatePlayer()
    try {
      await roomSound.start(state)
      if (current !== token) return
      timer()
    } catch {
      if (current !== token) return
      stop()
      live.textContent = 'Audio could not start. Press play to try again.'
      play.title = live.textContent
      const error = document.createElement('span')
      error.className = 'audio-error'
      error.textContent = live.textContent
      controls.append(error)
      setTimeout(() => error.remove(), 4200)
    }
  }
  function wake() {
    document.body.classList.remove('idle')
    clearTimeout(idle)
    if (cinema && state.motion)
      idle = setTimeout(() => {
        if (
          !panel &&
          cinema &&
          $('#appearance').hidden &&
          !$('dialog[open]') &&
          !document.querySelector('button:focus-visible')
        )
          document.body.classList.add('idle')
      }, 4300)
  }
  async function setCinema(next, restore = true) {
    if (cinema === next || entering) return
    if (next && !$('#player-slot')) {
      // Keep the live player while opening the room from an article. A single
      // Back action can then restore both the article and its reading position.
      entering = true
      try {
        await window.visit('/')
      } finally {
        entering = false
      }
      if (!$('#player-slot')) return
      fromPost = true
    }
    close()
    if (next) positionBefore = scrollY
    cinema = next
    document.body.classList.toggle('cinema', next)
    const image = $('#diorama img')
    if (next) {
      image.dataset.normalSizes = image.sizes
      image.sizes = 'min(94vw, 1270px)'
      $('#night-clock').insertAdjacentHTML('afterend', appearance.button())
      controls.classList.remove('docked')
      window.scrollTo(0, 0)
    } else {
      if (image) image.sizes = image.dataset.normalSizes
      $('.room-title [data-appearance]')?.remove()
      if (restore) {
        if (fromPost) history.back()
        else window.scrollTo(0, positionBefore)
      }
      fromPost = false
    }
    updatePlayer()
    wake()
    if (!next && restore) theatre.focus({ preventScroll: true })
    if (next) $('.studio [data-exit]').focus({ preventScroll: true })
  }
  function selectWeather(value) {
    state.weather = value
    tap('switch')
    sync()
    live.textContent = weather[value]
  }
  function light() {
    state.lamp = !state.lamp
    tap('switch')
    sync()
    live.textContent = 'Desk lamp ' + (state.lamp ? 'on' : 'off')
  }
  function beforePage() {
    studio.close()
    close()
    setCinema(false, false)
    scene?.destroy()
    scene = null
    observer?.disconnect()
    clearInterval(clock)
    if (controls.parentElement !== floating) floating.append(controls)
  }
  function afterPage() {
    studio.mount()
    const slot = $('#player-slot')
    if (slot) {
      if (!$('.studio .room-title'))
        $('.studio .room-space').insertAdjacentHTML('beforebegin', cinemaHeader())
      slot.append(controls)
      scene = makeStudioScene($('#diorama canvas'), state)
      clock = setInterval(clockLabel, 30000)
      observer = new IntersectionObserver(([entry]) => {
        if (!slot.isConnected || cinema) return
        controls.classList.toggle('docked', !entry.isIntersecting && entry.boundingClientRect.bottom < 0)
        if (panel) position()
      })
      observer.observe(slot)
    }
    controls.classList.remove('docked')
    updatePlayer()
  }
  function handle(e) {
    const b = e.target.closest('button')
    if (!b) return
    const d = b.dataset
    if ('playRoom' in d || 'starting' in d || 'listen' in d) togglePlay()
    if ('panel' in d) show(b)
    if ('closeMix' in d) close(true)
    if ('theatre' in d || 'exit' in d) setCinema(!cinema)
    if ('weather' in d) {
      selectWeather(d.weather)
      close(true)
    }
    if ('cycleSky' in d) {
      const list = Object.keys(weather)
      selectWeather(list[(list.indexOf(state.weather) + 1) % list.length])
    }
    if ('switchLamp' in d || 'light' in d) light()
    if ('typing' in d) {
      if (state.keys) state.typingLevel = state.keys
      state.keys = state.keys ? 0 : state.typingLevel
      sync(false)
    }
    if ('motion' in d) {
      state.motion = !state.motion
      sync()
      wake()
    }
    if ('defaults' in d) {
      Object.assign(state, defaults)
      sync(false)
    }
    if ('explore' in d || 'log' in d || 'random' in d) tap('key')
    if ('step' in d || 'slide' in d) tap('page')
  }
  document.addEventListener('click', handle)
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!pop.contains(e.target) && !e.target.closest('[data-panel]')) close()
    },
    true,
  )
  document.addEventListener('focusin', (e) => {
    if (panel && !pop.contains(e.target) && !e.target.closest('[data-panel]')) close()
  })
  pop.addEventListener('input', (e) => {
    if (e.target.dataset.level) {
      state[e.target.dataset.level] = +e.target.value / 100
      sync(false)
    }
  })
  // Remember the last settled volume, not the intermediate steps of a drag to zero.
  find('#mix-keys').onchange = () => {
    if (state.keys) {
      state.typingLevel = state.keys
      save()
    }
  }
  find('#sleep').onchange = timer
  function stepFocus(e) {
    if (e.key !== 'Tab' || !panel) return
    const items = Array.from(pop.querySelectorAll('button,input,select')).filter(
      (x) => x.getClientRects().length,
    )
    if ((e.shiftKey && e.target === items[0]) || (!e.shiftKey && e.target === items.at(-1))) {
      e.preventDefault()
      close(true)
    }
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        $('dialog[open]')
      )
        return
      wake()
      if (e.key === 'Escape' && panel) {
        close(true)
        e.preventDefault()
        return
      }
      if (panel) {
        stepFocus(e)
        if (!e.target.matches('input,select') && ['e', 'r', '/'].includes(e.key.toLowerCase()))
          e.preventDefault()
        return
      }
      if (e.target.isContentEditable || e.target.matches('input,textarea,select')) return
      if (cinema && e.key === 'Escape') {
        setCinema(false)
        e.preventDefault()
      }
      if (e.key.toLowerCase() === 'm') {
        togglePlay()
        e.preventDefault()
      }
      if (e.key.toLowerCase() === 'f' && route === 'home') {
        setCinema(!cinema)
        e.preventDefault()
      }
    },
    true,
  )
  window.addEventListener('scroll', position, { passive: true })
  window.addEventListener('resize', position, { passive: true })
  window.addEventListener(
    'pointermove',
    () => {
      if (cinema) wake()
    },
    { passive: true },
  )
  window.addEventListener(
    'pointerdown',
    () => {
      if (cinema) wake()
    },
    { passive: true },
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return
    clockLabel()
    if (deadline && Date.now() > deadline && playing) {
      find('#sleep').value = '0'
      stop()
    }
  })
  reduced.addEventListener('change', (e) => {
    if (e.matches) {
      state.motion = false
      updatePlayer()
      wake()
      scene?.refresh()
    }
  })
  addEventListener('pagehide', () => {
    stop()
    window.roomSound?.dispose()
  })
  addEventListener('daylight', ({ detail }) => {
    if (!detail.changed) return
    const clearChoice = options.querySelector('[data-weather=clear]')
    clearChoice.innerHTML = sprite('clear') + weather.clear + glyph('check', 17)
    updatePlayer()
    scene?.refresh()
    if (panel) position()
  })
  return {
    beforePage,
    afterPage,
    tap,
    get playing() {
      return playing
    },
  }
})()
