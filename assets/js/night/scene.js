// Coordinates share the 2172 × 724 artwork's pixel grid. Follow the glass
// around the laptop, camera, film canister and skateboard.
function makeTrainScene(canvas, state) {
  const ctx = canvas.getContext('2d')
  const glass = new Path2D(
    'M 825 0 H2172 V320 Q2130 200 2010 310 L1970 370 L1935 478 H1815 V457 H1730 V478 H1700 L1680 400 L1640 380 L1610 354 H1550 L1520 380 L1430 397 L1395 478 H1312 L1295 308 Q1290 284 1265 284 H900 Q870 284 870 312 L880 478 H855 Q765 478 765 395 V100 Q765 35 825 0',
  )
  const carriage = new Path2D(glass)
  carriage.rect(0, 0, canvas.width, canvas.height)
  const drops = Array.from({ length: 310 }, () => ({
    x: Math.random() * 1440,
    y: Math.random() * 500,
    speed: 0.5 + Math.random(),
  }))
  let visible = false
  let frame
  let last = 0
  let time = 0
  let key = -1

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.clip(glass)
    const snow = state.weather === 'snow'
    if (state.weather !== 'clear') {
      ctx.fillStyle = snow ? '#adc9e536' : '#18294f47'
      ctx.fillRect(760, 0, 1412, 485)
      for (const drop of drops) {
        const y = (drop.y + time * drop.speed * (snow ? 48 : 490)) % 500
        const x = 750 + (drop.x + (snow ? 24 * Math.sin(time + drop.y) : y * 0.27)) % 1440
        ctx.fillStyle = snow ? '#ffffffda' : '#c9e6ff95'
        if (snow) {
          const size = Math.round(drop.speed * 4)
          ctx.fillRect(Math.round(x), Math.round(y), size, size)
        } else {
          for (let i = 0; i < 4 * drop.speed; i++)
            ctx.fillRect(Math.round(x) + i, Math.round(y) + i * 4, 2, 4)
        }
      }
    } else {
      // Reflected light on the sea.
      ctx.fillStyle = '#fff7db'
      for (let i = 0; i < 42; i++) {
        const drop = drops[i]
        ctx.globalAlpha = Math.max(0, Math.sin(time * drop.speed * 2 + drop.x)) * 0.65
        ctx.fillRect(1670 + Math.round(drop.x / 6), 350 + Math.round(drop.y / 7), 8, 2)
      }
    }
    ctx.restore()
    if (!state.lamp) {
      ctx.fillStyle = '#05092490'
      ctx.fill(carriage, 'evenodd')
    }
    if (state.motion && time - key < 0.14) {
      ctx.fillStyle = '#98ffbf'
      ctx.fillRect(1046, 494, 12, 19)
    }
  }

  function tick(now) {
    if (now - last >= 1000 / 24) {
      time += Math.min(now - last, 100) / 1000
      last = now
      draw()
    }
    frame = requestAnimationFrame(tick)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden) return
    draw()
    if (state.motion) frame = requestAnimationFrame(tick)
  }
  function typing() {
    if (state.motion && visible && !document.hidden) key = time
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  observer.observe(canvas)
  addEventListener('room-key', typing)
  document.addEventListener('visibilitychange', refresh)
  return {
    refresh,
    destroy() {
      visible = false
      observer.disconnect()
      cancelAnimationFrame(frame)
      removeEventListener('room-key', typing)
      document.removeEventListener('visibilitychange', refresh)
    },
  }
}
