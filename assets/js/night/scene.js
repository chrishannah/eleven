// Everything is anchored in the illustration's 1402 x 1122 coordinate space.
// The artwork stays still. The glass, airborne particles and light have their own geometry.
window.makeStudioScene = function (canvas, state) {
  const W = 1402,
    H = 1122,
    ctx = canvas.getContext('2d')
  if (!ctx || !window.Path2D || !window.ResizeObserver) return
  const { sin, cos, PI, floor, min, max, pow, round } = Math
  const tau = PI * 2
  let seed = 30907
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const each = (n, f) => Array.from({ length: n }, (_, i) => f(i))
  const wrap = (n, k) => ((n % k) + k) % k
  const clamp = (n) => max(0, min(1, n))
  const path = (d) => new Path2D(d)
  const windows = path(
    'M358 150L533 111V306L514 297 489 283 471 290 451 303 448 321 426 332 424 357 457 359 489 379 479 409 493 430 449 431 435 440 358 452Z M590 101L768 61V407L756 405 755 376 731 377 717 369 678 374 670 383 667 403 638 402 623 411 623 420 590 427V362L603 363 590 347Z',
  )
  const shell = path(
    'M16 197L76 180 84 149 122 119 159 101 207 80 253 95 280 122 698 5 1382 211 1383 819 1385 849 730 1122 684 1122 10 858 10 833 16 830Z',
  )
  const screen = path('M936 319L1174 365 1157 530 918 464Z')
  const votive = path('M625 407Q646 397 668 405V449Q647 458 625 450Z')
  const shade = path('M889 315Q907 292 979 286Q979 310 889 318Z')
  const laptop = path('M1223 452L1321 481 1294 580 1191 551Z')
  const occlusion = new Path2D(shell)
  for (const opening of [windows, screen, laptop, votive]) occlusion.addPath(opening)
  const glowMask = new Path2D(shell)
  glowMask.addPath(shade)
  const roof = path(
    'M361 317L407 263 449 314 M601 333L640 294 672 330 M680 325L726 279 767 322 M376 230L410 230 M440 227L490 228 M719 238L751 239',
  )
  const rgb = (color, a) => 'rgba(' + color + ',' + clamp(a) + ')'
  const amber = '255,168,62',
    cream = '255,237,195',
    sky = '194,212,255'
  function glow(x, y, w, h, color, alpha) {
    if (alpha <= 0.002) return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, rgb(color, alpha))
    g.addColorStop(0.37, rgb(color, alpha * 0.48))
    g.addColorStop(1, rgb(color, 0))
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  function pixel(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function line(x, y, dx, dy, width, color) {
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.stroke()
  }
  function glint(x, y, size, alpha, color = cream) {
    const c = rgb(color, alpha)
    pixel(x - size, y - 1, size * 2, 2, c)
    pixel(x - 1, y - size, 2, size * 2, c)
    pixel(x - 2, y - 2, 4, 4, c)
  }

  // Separate speeds for distant rain, near streaks, beads and occasional running drops.
  const rain = each(122, () => ({ x: random() * 510, y: random() * 436, z: random(), s: random() * 50 }))
  const beads = each(58, () => ({
    x: 361 + random() * 405,
    y: 65 + random() * 383,
    r: random(),
    t: random() * 50,
  }))
  const snow = each(171, () => ({ x: random() * 470, y: random() * 426, z: random(), t: random() * 42 }))
  const stars = each(29, () => [360 + random() * 408, 75 + random() * 112, random() * tau])
  const dust = each(40, () => [random(), random(), random() * tau])
  const panes = [
    [372, 334, 9, 16],
    [402, 330, 12, 22],
    [634, 342, 10, 19],
    [651, 342, 9, 20],
    [716, 330, 12, 22],
    [735, 330, 11, 23],
  ]
  const strokes = []
  let elapsed = 12.35,
    prev = 0,
    frame = 0,
    visible = true,
    disposed = false
  let light = Number(state.lamp),
    wet = +(state.weather === 'rain'),
    icy = +(state.weather === 'snow')
  let lastPress = -1,
    cursor = 0
  function drops(t, amount) {
    ctx.save()
    ctx.globalAlpha = amount
    const gust = sin(t * 0.62) * 0.034 + sin(t * 0.27) * 0.035 + 0.125
    for (const p of rain) {
      const dist = t * (224 + p.z * 355)
      const x = 320 + wrap(p.x - dist * 0.13 + sin(t + p.s) * 6, 510)
      const y = 43 + wrap(p.y + dist, 436),
        len = 6 + 20 * p.z * p.z
      line(x, y, -len * gust, len, p.z > 0.65 ? 2.2 : 1.4, rgb('222,231,255', 0.29 + p.z * 0.41))
    }
    for (const p of beads) {
      // Condensation collects, slides a little, then evaporates.
      const f = wrap((t + p.t) / (8 + p.r * 10), 1)
      const a = min(1, f * 5, (1 - f) * 5)
      const d = pow(clamp((f - 0.57) * 3.8), 2) * 67 * p.r,
        y = p.y + d
      if (d > 1) line(p.x, p.y, 0, d, 1.4, rgb(sky, 0.3 * a))
      pixel(p.x - 1, y - 2, p.r > 0.55 ? 4 : 3, p.r > 0.55 ? 6 : 4, rgb('31,28,98', a * 0.6))
      pixel(p.x, y, 2, p.r > 0.55 ? 4 : 2, rgb('244,239,255', a * 0.9))
    }
    ctx.restore()
  }
  function flakes(t, amount) {
    ctx.save()
    ctx.globalAlpha = amount
    ctx.strokeStyle = '#d0d7fcab'
    ctx.lineWidth = 5
    ctx.stroke(roof)
    for (const s of snow) {
      const y = 45 + wrap(s.y + t * (18 + s.z * 62), 426)
      const x = 330 + wrap(s.x - t * 11 + sin(t * 0.8 + s.t) * 14 + sin(t * 0.27) * 18, 470)
      const a = clamp(0.31 + 0.59 * s.z + 0.15 * sin(t + s.t))
      const r = s.z > 0.89 ? 6 : s.z > 0.53 ? 4 : 2
      pixel(x, y, r, r, rgb('249,250,255', a))
      if (r === 6) pixel(x - 2, y + 2, 10, 2, rgb(sky, a * 0.6))
    }
    ctx.restore()
  }
  // The skyline stops at the chimney pots. Weather particles stay on the glass.
  const skyline = path(
    'M352 47H774V264H755V237H751V223H746V237H738V224H731V237H724V224H720V236H718V258H705L696 284H657V264H652V253H646V264H638V253H631V264H626V286H611V276H606V289H590V264H534V257H492V228H487V211H480V228H472V209H466V226H460V212H452V227H444V216H440V258H412V239H406V228H400V238H395V229H389V238H383V229H377V239H374V265H352Z',
  )
  const skies = {
    sunrise: ['#9b82d7', '#f6abc0', '#ffdb98', '#fff1a3'],
    day: ['#4496db', '#8dd6f6', '#fff1cb', '#fff6b7'],
    sunset: ['#853b97', '#f47872', '#ffac4d', '#ffef9e'],
  }
  const isLight = () => sunlight.current.theme === 'light'
  function skyArt(t, phase) {
    const colors = skies[phase],
      day = phase === 'day',
      dawn = phase === 'sunrise'
    const cloudiness = clamp(icy * 0.5 + wet * 0.38)
    const x = day ? 662 : dawn ? 414 : 684,
      y = day ? 145 : dawn ? 221 : 234
    ctx.save()
    ctx.clip(skyline)
    const skyPaint = ctx.createLinearGradient(0, 57, 0, 277)
    skyPaint.addColorStop(0, colors[0])
    skyPaint.addColorStop(0.62, colors[1])
    skyPaint.addColorStop(1, colors[2])
    ctx.fillStyle = skyPaint
    ctx.fillRect(351, 41, 430, 270)
    ctx.fillStyle = rgb(day ? '90,127,161' : '109,74,133', cloudiness)
    ctx.fillRect(351, 41, 430, 270)
    glow(x, y, 115, 104, day ? '255,253,199' : '255,176,85', 0.81 - cloudiness * 0.45)
    // Stepped edge of the sun, matched to the artwork's pixel scale.
    const size = day ? 25 : 34
    for (let i = -size; i < size; i += 3) {
      const r = 3 * round(Math.sqrt(size * size - i * i) / 3)
      pixel(x - r, y + i, r * 2, 3.25, colors[3])
    }
    for (let i = 0; i < 12; i++) {
      const a = 296 + wrap(i * 143 + t * (2.4 + (i % 3) * 1.3), 563)
      const b = 100 + ((i * 137) % 143)
      const width = 43 + ((i * 29) % 89)
      const tone = day ? '255,254,251' : dawn ? '255,216,188' : '255,170,138'
      for (let j = 0; j < 5; j++) {
        const widthAt = width * (1 - j * 0.15)
        pixel(a + j * 7, b - j * 4, widthAt, 4.3, rgb(tone, (day ? 0.57 : 0.38) - j * 0.043))
      }
      pixel(a - 31, b + 8, width * 0.62, 3, rgb(tone, 0.36))
    }
    ctx.restore()
    const haze = ctx.createLinearGradient(0, 239, 0, 441)
    haze.addColorStop(0, rgb(day ? '174,212,238' : '255,158,129', day ? 0.49 : 0.29))
    haze.addColorStop(1, rgb(day ? '122,188,207' : '255,138,131', 0.13))
    ctx.fillStyle = haze
    ctx.fillRect(350, 224, 430, 240)
    glow(x, y, 68, 56, day ? cream : '255,201,107', 0.44)
  }
  function sunshine(t, phase) {
    const day = phase === 'day',
      morning = phase === 'sunrise'
    const warmth = day ? '255,248,209' : '255,176,104'
    const direct = 1 - wet * 0.55 - icy * 0.6
    ctx.save()
    ctx.clip(shell)
    glow(507, 345, 542, 386, day ? '209,239,255' : morning ? '255,204,137' : '255,122,74', day ? 0.24 : 0.2)
    glow(699, 497, 225, 214, warmth, 0.15 * direct)
    // Two shafts of window light along the same perspective as the desk.
    const shaft = ctx.createLinearGradient(500, 271, 906, 820)
    shaft.addColorStop(0, rgb(warmth, (0.21 + 0.017 * sin(t * 0.43)) * direct))
    shaft.addColorStop(0.55, rgb(warmth, 0.12 * direct))
    shaft.addColorStop(1, rgb(warmth, 0))
    ctx.fillStyle = shaft
    ctx.fill(
      path(
        'M359 268L459 248 905 846 740 846Z M483 258L528 238 990 829 933 829Z M595 240L766 201 1221 792 1027 820Z',
      ),
    )
    ctx.restore()
  }

  function outdoors(t) {
    const phase = sunlight.current.phase
    const clear = clamp(1 - wet - icy)
    ctx.save()
    ctx.clip(windows)
    if (phase !== 'night') skyArt(t, phase)
    else {
      const g = ctx.createLinearGradient(0, 64, 0, 446)
      g.addColorStop(0, rgb('14,18,77', 0.8 - wet * 0.18 - icy * 0.5))
      g.addColorStop(0.48, rgb('47,51,126', 0.39 + wet * 0.17 - icy * 0.22))
      g.addColorStop(1, 'rgba(31,34,81,.25)')
      ctx.fillStyle = g
      ctx.fillRect(350, 45, 430, 420)
      if (icy > 0.001) {
        ctx.fillStyle = rgb('164,192,243', icy * 0.45)
        ctx.fillRect(350, 45, 430, 420)
      }
      if (clear > 0.001) {
        // Crescent and quiet chimney with curls of distant smoke.
        ctx.save()
        ctx.globalAlpha = clear
        glow(655, 152, 73, 73, cream, 0.32)
        ctx.fillStyle = '#ffe2a8'
        ctx.fill(path('M665 129A26 26 0 1 0 681 169A26 26 0 0 1 665 129'))
        for (const [x, y, s] of stars)
          glint(x, y, 2 + floor(1.2 + sin(t + s)), 0.56 + 0.36 * sin(t * 0.9 + s))
        const shot = wrap(t + 6, 27)
        if (shot < 1.6) {
          const x = 758 - shot * 92,
            y = 99 + shot * 63
          line(x, y, 43, -29, 2, rgb(sky, 0.6 * sin((shot / 1.6) * PI)))
          glint(x, y, 4, sin((shot / 1.6) * PI))
        }
        ctx.restore()
      }
    }
    for (let i = 0; i < 10; i++) {
      const f = wrap(t * 0.092 + i * 0.1, 1)
      glow(460 + f * 62 + 4 * sin(5 * f + t), 212 - f * 95, 8 + 19 * f, 10 + 12 * f, sky, 0.16 * (1 - f))
    }
    for (const [i, [x, y, w, h]] of panes.entries()) {
      const brightness = isLight() ? 0.05 : clamp(2 + sin(t * 0.24 + i * 2.3) * 2.7)
      pixel(x, y, w, h, rgb('47,33,90', 0.8 * (1 - brightness)))
      glow(x + 5, y + 9, 25, 33, amber, 0.27 * brightness)
    }
    if (wet > 0.001) drops(t, wet)
    if (icy > 0.001) flakes(t, icy)
    glow(758, 324, 70, 164, amber, 0.18 * light)
    glow(644, 406, 54, 45, amber, 0.33)
    ctx.restore()
  }
  function lighting(t) {
    // A blue fill from the windows remains when the task light is off.
    ctx.save()
    ctx.clip(shell)
    if (light < 1) {
      ctx.save()
      ctx.globalAlpha = isLight() ? 0.47 : 1
      ctx.fillStyle = rgb('13,12,55', 0.61 * (1 - light))
      ctx.fill(occlusion, 'evenodd')
      glow(875, 437, 304, 254, '15,14,53', 0.56 * (1 - light))
      glow(305, 614, 360, 380, '38,26,78', 0.24 * (1 - light))
      glow(898, 339, 80, 101, '29,21,51', 0.87 * (1 - light))
      ctx.fillStyle = rgb('101,65,77', 1 - light)
      ctx.fill(path('M889 315Q904 290 979 286Q979 310 889 318Z'))
      glow(1020, 530, 268, 117, '90,121,242', 0.46 * (1 - light))
      glow(478, 366, 348, 307, '155,163,255', 0.18 * (1 - light))
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-over'
    const pulse = 0.96 + 0.027 * sin(t * 1.5) + 0.013 * sin(t * 2.6)
    if (light > 0.001) {
      ctx.save()
      ctx.clip(glowMask, 'evenodd')
      glow(932, 302, 139, 148, amber, 0.32 * light * pulse)
      glow(934, 302, 63, 34, '255,218,113', 0.59 * light * pulse)
      glow(855, 544, 258, 74, amber, 0.15 * light * pulse)
      ctx.restore()
    }
    const candle = 0.76 + 0.125 * sin(5 * t) + 0.065 * sin(t * 13.5) + 0.05 * sin(t * 17 + cos(t * 3))
    const cx = 647 + 1.8 * sin(5 * t) + sin(9 * t)
    glow(cx, 424, 119, 106, amber, candle * (0.24 + 0.22 * (1 - light)))
    glow(cx, 436, 47, 38, amber, candle * 0.15)
    glow(cx, 454, 82, 18, amber, candle * 0.48)
    // Leave the perforations in the brass holder sharp against its pool of light.
    ctx.save()
    ctx.clip(votive)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = rgb(cream, 0.35 + candle * 0.38)
    ctx.fillRect(622, 398, 50, 61)
    ctx.restore()
    glow(cx, 403, 19, 23, cream, candle * 0.52)
    pixel(cx - 2, 401 - 8 * candle, 5, 10 * candle, rgb(cream, 0.86 * candle))
    pixel(cx - 1 + sin(t * 7), 399 - 10 * candle, 3, 6 * candle, rgb(cream, 0.72 * candle))
    ctx.restore()
  }

  function steam(t) {
    // Two slowly rising, spreading filaments above the cup. Vary width as the vapour cools.
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let j = 0; j < 2; j++) {
      const steps = 62
      for (let i = 0; i < steps; i++) {
        const f = i / steps,
          y = 517 - i * 2,
          a = t * 1.5 - 10 * f + j * 2.7
        const x = 777 + j * 6 + f * (14 + 6 * sin(t * 0.8)) + (3 + f * 12) * sin(a) + sin(a * 2.1) * 1.8
        const strength = 0.6 * pow(1 - f, 0.65) * (0.56 + 0.44 * sin(13 * f - t * 2.3 - j))
        const width = 3 + floor(f * 8)
        pixel(x - width, y, width * 2, 2, rgb('255,209,174', strength))
        pixel(x - width * 1.6, y, width * 3, 2, rgb('255,204,166', strength * 0.26))
      }
    }
    for (const [a, b, c] of dust) {
      const f = wrap(b + t * 0.045, 1),
        y = 348 + f * 171
      const x = 889 + (a - 0.5) * (115 + f * 230) + sin(c + t * 0.8) * 12
      const r = 2 + floor(1.5 * a)
      pixel(x, y, r, r, rgb(cream, light * sin(f * PI) * (0.46 + 0.3 * cos(c + t * 1.4))))
    }
    ctx.restore()
  }
  // Each pixel in the small display is projected onto the actual screen quadrilateral.
  function monitor(t) {
    ctx.save()
    ctx.clip(screen)
    const point = (x, y) => [936 + x * 0.992 - y * 0.113, 319 + x * 0.192 + y * (0.91 + x * 0.00053)]
    function bar(x, y, w, h, c) {
      const [a, b] = point(x, y),
        [d, e] = point(x + w, y),
        [f, g] = point(x + w, y + h),
        [j, k] = point(x, y + h)
      ctx.beginPath()
      ctx.moveTo(a, b)
      ctx.lineTo(d, e)
      ctx.lineTo(f, g)
      ctx.lineTo(j, k)
      ctx.closePath()
      ctx.fillStyle = c
      ctx.fill()
    }
    const daytime = isLight()
    bar(0, 0, 241, 163, daytime ? '#f2edff' : '#221a49')
    bar(0, 1, 240, 14, '#645798')
    ;['#ffab98', '#ffce72', '#97ecd2'].forEach((color, i) => bar(i * 8 + 7, 5, 5, 5, color))
    bar(55, 4, 130, 7, '#372760')
    bar(3, 15, 43, 146, daytime ? '#d4ccec' : '#302458')
    for (let i = 0; i < 7; i++) bar(9, 27 + 13 * i, i % 3 === 0 ? 22 : 29, 4, i === 1 ? '#92ecdb' : '#73669e')
    bar(58, 29, 87, 7, daytime ? '#483c72' : '#e0ccff')
    bar(200, 30, 22, 5, daytime ? '#24847f' : '#82e5d3')
    // Distant hills, the last glint of sun, and a tiny boat on the water.
    for (let row = 0; row < 6; row++)
      bar(58, 45 + row * 7, 161, 7.4, ['#765ac2', '#9c70dd', '#ce84de', '#fe9da7', '#ffb783', '#f7989c'][row])
    bar(155, 58, 13, 16, '#ffdc9e')
    bar(152, 61, 19, 10, '#ffdc9e')
    for (let i = 0; i < 41; i++) {
      const y = 67 + floor(9 * sin(i * 0.21 - 2.2) + 2 * sin(i * 0.6) + 1.8 * sin(i * 1.3))
      bar(58 + i * 4, y, 5.2, 88 - y, '#65408f')
      const z = 73 + floor(10 * sin(i * 0.148 - 1.2) + 2 * sin(i * 0.7))
      bar(58 + i * 4, z, 5.3, 88 - z, '#38275e')
    }
    bar(58, 86, 164, 13, '#7861b4')
    for (let i = 0; i < 4; i++) bar(151 + sin(t * 0.93 + i * 1.71) * 6, 86 + 3 * i, 12 - i, 2, '#ffc689')
    bar(80 + wrap(t * 1.1, 65), 89, 12, 3, '#38275e')
    const pen = cursor % 64
    for (let i = 0; i < 3; i++) {
      const used = i === 2 ? 8 + pen * 1.8 : i === 0 ? 155 : 136
      bar(
        59,
        108 + i * 13,
        used,
        5,
        i === 2 ? (daytime ? '#7c7296' : '#ac9bd2') : daytime ? '#675886' : '#c4b4e6',
      )
      if (i === 2 && (t - lastPress < 0.35 || t % 1.25 < 0.73))
        bar(62 + used, 132, 3, 10, daytime ? '#177366' : '#9bffdf')
    }
    ctx.restore()
    if (!daytime) glow(1050, 415, 218, 164, '120,124,255', 0.145 + 0.026 * sin(t))
    ctx.save()
    ctx.clip(laptop)
    glint(1262, 487, 5, 0.52 + 0.45 * cos(t * 1.4))
    glint(1295, 498, 4, 0.46 + 0.42 * sin(t * 1.6))
    ctx.restore()
  }
  function typing(t) {
    for (let i = strokes.length - 1; i >= 0; i--) {
      const press = strokes[i],
        age = t - press.at
      if (age > 0.45) {
        strokes.splice(i, 1)
        continue
      }
      const a = pow(1 - age / 0.45, 2)
      const row = floor(press.id / 12),
        col = press.id % 12
      const x = 880 + col * 15.6 - row * 7.5,
        y = 542 + col * 4.55 + row * 10.6
      glow(x, y, 25, 23, '118,251,211', a * 0.98)
      pixel(x - 5, y - 3, 10, 7, rgb('207,255,244', a))
    }
  }
  function onKey(e) {
    if (!visible || !state.motion || document.hidden) return
    strokes.push({ id: e.detail.index, at: elapsed })
    lastPress = elapsed
    cursor++
  }

  function paint(dt) {
    const ease = dt === null ? 1 : 1 - Math.exp(-dt * 3)
    light += (Number(state.lamp) - light) * ease
    if (Math.abs(Number(state.lamp) - light) < 0.003) light = Number(state.lamp)
    wet += (+(state.weather === 'rain') - wet) * ease
    icy += (+(state.weather === 'snow') - icy) * ease
    ctx.clearRect(0, 0, W, H)
    outdoors(elapsed)
    lighting(elapsed)
    if (sunlight.current.phase !== 'night') sunshine(elapsed, sunlight.current.phase)
    monitor(elapsed)
    steam(elapsed)
    typing(elapsed)
  }
  function tick(now) {
    frame = 0
    if (!visible || disposed || !state.motion || document.hidden) return
    const delay = now - prev
    if (delay >= 32) {
      const dt = min(0.07, delay * 0.001)
      elapsed += dt
      prev = now
      paint(dt)
    }
    frame = requestAnimationFrame(tick)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    frame = 0
    if (disposed || !visible || document.hidden) return
    if (!state.motion) {
      strokes.length = 0
      paint(null)
    } else {
      prev = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function size() {
    const width = min(
      W,
      max(540, Math.round(canvas.getBoundingClientRect().width * min(2, devicePixelRatio || 1))),
    )
    if (canvas.width === width) return
    canvas.width = width
    canvas.height = Math.round((width * H) / W)
    ctx.setTransform(width / W, 0, 0, canvas.height / H, 0, 0)
    paint(0)
  }
  const resize = new ResizeObserver(size)
  resize.observe(canvas)
  const io = new IntersectionObserver(([entry]) => {
    if (disposed) return
    visible = entry.isIntersecting
    canvas.closest('.studio').classList.toggle('offstage', !visible)
    refresh()
  })
  io.observe(canvas)
  addEventListener('room-key', onKey)
  document.addEventListener('visibilitychange', refresh)
  size()
  refresh()
  return {
    refresh,
    destroy() {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      io.disconnect()
      removeEventListener('room-key', onKey)
      document.removeEventListener('visibilitychange', refresh)
    },
  }
}
