// ฉากคริสต์มาส: หมู่บ้านหิมะ ต้นสน ไฟราว ตะกร้าไข่ และที่คีบไข่ (วาดด้วยโค้ดทั้งหมด)
// พิกัดฉาก: ขอบตะกร้าอยู่ที่ y = 0 กลางตะกร้าอยู่ที่ x = 0
const Fair = (() => {
  const TAU = Math.PI * 2, INK = '#0b2a20', rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3, part = (p, a, b) => clamp((p - a) / (b - a), 0, 1)
  const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
  // 3 ชั้น: ฉากหลัง (วาดครั้งเดียว) ไฟราว (วาดห่างๆ) และกองไข่กับที่คีบ (วาดเมื่อขยับ)
  let cv, g, W, H, bg, lamp, lg, V, dirty = true, lampAt = 0, bulbs = [], stall = false, sound = () => {}

  // ---------- ไข่ ----------
  const COLORS = [['#e0243c', '#fff8ec'], ['#1f9d5b', '#fff8ec'], ['#ffc72c', '#fffaf0'], ['#ffffff', '#e0243c'], ['#7fd3e6', '#ffffff'], ['#a3122b', '#ffd98a'], ['#0f7a55', '#ffe08a']]
  const S = 120 // รัศมีของภาพไข่ต้นแบบ
  function eggPath(c, r) { c.beginPath(); c.moveTo(0, -r * 1.22); c.bezierCurveTo(r * .62, -r * 1.22, r, -r * .38, r, r * .16); c.bezierCurveTo(r, r * .74, r * .56, r * 1.08, 0, r * 1.08); c.bezierCurveTo(-r * .56, r * 1.08, -r, r * .74, -r, r * .16); c.bezierCurveTo(-r, -r * .38, -r * .62, -r * 1.22, 0, -r * 1.22); c.closePath() }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
  function sprite([top, bot], pat) {
    const c = mk(S * 2.4, S * 2.8), x = c.getContext('2d'); x.translate(S * 1.2, S * 1.4)
    eggPath(x, S); x.save(); x.clip()
    x.fillStyle = bot; x.fillRect(-S * 2, -S * 2, S * 4, S * 4); x.fillStyle = top; x.fillRect(-S * 2, -S * 2, S * 4, S * 2.04)
    x.fillStyle = bot
    if (pat === 1) for (const [a, b, r] of [[-52, -52, 13], [0, -92, 12], [48, -58, 14], [-4, -36, 13], [-86, -14, 10], [88, -14, 10]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill() }
    if (pat === 2) { x.strokeStyle = bot; x.lineWidth = 13; x.beginPath(); for (let i = -6; i <= 6; i++) x.lineTo(i * 22, i % 2 ? -66 : -40); x.stroke() }
    if (pat === 3) { x.strokeStyle = bot; x.lineWidth = 8; x.lineCap = 'round'; for (const [X, Y, r] of [[0, -62, 40], [-70, -24, 17], [70, -24, 17]]) for (let i = 0; i < 6; i++) { x.save(); x.translate(X, Y); x.rotate(i * TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); if (r > 20) { x.moveTo(-r * .3, -r * .85); x.lineTo(0, -r * .55); x.lineTo(r * .3, -r * .85) } x.stroke(); x.restore() } }
    if (pat === 4) { x.save(); x.beginPath(); x.rect(-S * 2, -S * 2, S * 4, S * 2.03); x.clip(); x.strokeStyle = bot; x.lineWidth = 20; for (let i = -6; i < 7; i++) { x.beginPath(); x.moveTo(i * 50 - 90, 10); x.lineTo(i * 50 + 60, -170); x.stroke() } x.restore() }
    let q = x.createRadialGradient(-S * .35, -S * .5, S * .1, 0, 0, S * 1.35); q.addColorStop(0, '#ffffff66'); q.addColorStop(.35, '#ffffff00'); q.addColorStop(.72, '#0b2a2000'); q.addColorStop(1, '#0b2a2070')
    x.fillStyle = q; x.fillRect(-S * 2, -S * 2, S * 4, S * 4)
    x.fillStyle = '#0b2a2055'; x.fillRect(-S * 2, 1, S * 4, 5); x.fillStyle = '#ffffff77'; x.fillRect(-S * 2, 6, S * 4, 4); x.restore()
    x.save(); x.rotate(-.5); x.fillStyle = '#ffffffb8'; x.beginPath(); x.ellipse(-S * .2, -S * .82, S * .2, S * .09, 0, 0, TAU); x.fill(); x.restore()
    eggPath(x, S - 2); x.strokeStyle = INK; x.lineWidth = 5; x.stroke()
    return c
  }
  let SPR
  function drawEgg(e, x, y, r, a = 0, half = 0) {
    const s = r / S, im = SPR[e.c]; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s)
    if (half < 0) g.drawImage(im, 0, 0, im.width, S * 1.43, -S * 1.2, -S * 1.4, im.width, S * 1.43)
    else if (half > 0) g.drawImage(im, 0, S * 1.43, im.width, im.height - S * 1.43, -S * 1.2, S * .03, im.width, im.height - S * 1.43)
    else g.drawImage(im, -S * 1.2, -S * 1.4)
    g.restore()
  }

  // ---------- กองไข่: 3 ชั้น แต่ละชั้นกลิ้งชนกันจริง ----------
  let eggs = [], R = 46, awake = 0, held = null, tip = null
  const FLOOR = [28, 62, 100], edge = y => y < 0 ? 392 + y * .62 : 392 - y * .5
  function setEggs(n) {
    n = Math.min(n, 100)
    const r = clamp(355 / Math.sqrt(n || 1), 35, 66)
    if (Math.abs(r - R) > 1.5 || Math.abs(eggs.length - n) > 6) {
      R = r; eggs = []
      for (let i = 0; i < n; i++) eggs.push(newEgg(i, -60 - Math.random() * 330))
      awake = 9; for (let i = 0; i < 500; i++) step(1 / 90); awake = 0
    } else {
      while (eggs.length > n) eggs.splice(Math.random() * eggs.length | 0, 1)
      while (eggs.length < n) { eggs.push(newEgg(eggs.length, -520)); awake = 2.5 }
    }
  }
  const newEgg = (i, y) => { const x = rnd(-170, 170); return { x, y, px: x, py: y, a: rnd(-1, 1), z: i % 3, c: Math.random() * SPR.length | 0 } }
  function step(dt) {
    for (const e of eggs) { const vx = clamp((e.x - e.px) * .975, -9, 9), vy = clamp((e.y - e.py) * .985, -7, 22); e.px = e.x; e.py = e.y; e.x += vx; e.y += vy + 1500 * dt * dt; e.a += vx / R * .7 }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < eggs.length; i++) {
        const e = eggs[i]
        if (tip) { const dx = e.x - tip.x, dy = e.y - tip.y, d = Math.hypot(dx, dy) || 1, m = R + 40 - e.z * 6; if (d < m) { const q = (m - d) / d; e.x += dx * q * .16; e.y += dy * q * .07; e.px += dx * q * .1; e.py += dy * q * .05 } }
        for (let j = i + 1; j < eggs.length; j++) { const f = eggs[j]; if (f.z !== e.z) continue; const dx = f.x - e.x, dy = f.y - e.y, d2 = dx * dx + dy * dy, m = R * 1.96; if (d2 < m * m && d2 > 0) { const d = Math.sqrt(d2), q = (m - d) / d * .5; e.x -= dx * q; e.y -= dy * q; f.x += dx * q; f.y += dy * q } }
        const w = edge(e.y) - R; if (e.x > w) e.x = w; if (e.x < -w) e.x = -w
        const fl = FLOOR[e.z] - R; if (e.y > fl) { e.y = fl; e.px += (e.x - e.px) * .2 }
      }
    }
  }

  // ---------- ที่คีบแบบตู้คีบตุ๊กตา (จุด 0,0 คือกลางไข่ที่คีบ) ----------
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  // ก้านโลหะโค้ง: ลงเส้นซ้อนกันให้เกิดเงาและแสงสะท้อน
  function steel(p, w) {
    g.lineCap = g.lineJoin = 'round'
    const line = (c, k, dx) => { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(p[0][0] + dx, p[0][1]); g.bezierCurveTo(p[1][0] + dx, p[1][1], p[2][0] + dx, p[2][1], p[3][0] + dx, p[3][1]); g.stroke() }
    line(INK, w + 9, 0); line('#8793a3', w, 0); line('#c9d3de', w * .66, -w * .1); line('#ffffff', w * .2, -w * .2)
  }
  function bolt(x, y, r) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.fill(); g.fillStyle = '#ffc72c'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .35, 0, TAU); g.fill() }
  function grip(x, y, a) { // ปลายยางสีแดง
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = INK; g.beginPath(); g.roundRect(-15, -13, 30, 38, 14); g.fill(); g.fillStyle = '#e8213b'; g.beginPath(); g.roundRect(-10.5, -9, 21, 29.5, 10); g.fill(); g.fillStyle = '#ffffff80'; g.beginPath(); g.roundRect(-6.5, -4, 5, 16, 3); g.fill(); g.restore()
  }
  function fur(x0, x1, y, n, r) { // ขนฟูแบบหมวกซานต้า
    for (const [c, k] of [[INK, 4.5], ['#ffffff', 0]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x0 + (x1 - x0) * i / (n - 1), y + (i % 2 ? 2 : -2), r + k, 0, TAU); g.fill() } }
    g.fillStyle = '#cfe0e6'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(x0 + (x1 - x0) * i / (n - 1) + 3, y + r * .55, r * .3, 0, TAU); g.fill() }
  }
  function clawBack(k) { const e = mix([0, 6], [0, -34], k); steel([[0, -128], [0, -96], [0, -60], e], 17); if (k < .8) grip(e[0], e[1], 0) }
  function claw(k) { // k: 0 อ้า → 1 หุบ
    for (const d of [-1, 1]) {
      const el = mix([112, -92], [74, -72], k), tip = mix([106, 10], [36, 45], k), a = mix([.12], [.95], k)[0]
      steel([[d * 34, -138], [d * 62, -136], [d * (el[0] - 6), el[1] - 34], [d * el[0], el[1]]], 23)
      steel([[d * el[0], el[1]], [d * (el[0] + 13), el[1] + 40], [d * mix([118], [72], k)[0], mix([-26], [22], k)[0]], [d * tip[0], tip[1]]], 19)
      grip(d * tip[0], tip[1], d * a); bolt(d * el[0], el[1], 10)
    }
    // สลิงและท่อเลื่อน
    const tube = (x, w, y0, y1, c) => { g.fillStyle = INK; g.fillRect(x - w / 2 - 4, y0, w + 8, y1 - y0); const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); g.fillStyle = q; g.fillRect(x - w / 2, y0, w, y1 - y0) }
    tube(0, 24, -1700, -262, ['#dfe6ea', '#ffffff', '#ffffff', '#c3ced4'])
    g.save(); g.beginPath(); g.rect(-12, -1700, 24, 1438); g.clip(); g.strokeStyle = '#d81e3a'; g.lineWidth = 13; g.lineCap = 'butt'; for (let y = -270; y > -1720; y -= 38) { g.beginPath(); g.moveTo(-22, y + 14); g.lineTo(22, y - 14); g.stroke() } g.fillStyle = '#ffffff70'; g.fillRect(-7, -1700, 4, 1438); g.restore()
    tube(0, 44, -420, -262, ['#6d7888', '#f4f8fc', '#aab6c4', '#5c6675']); g.fillStyle = INK; g.fillRect(-30, -424, 60, 9)
    // ตัวเครื่อง
    const body = new Path2D(); body.moveTo(-58, -146); body.lineTo(-66, -214); body.bezierCurveTo(-66, -262, -36, -278, 0, -278); body.bezierCurveTo(36, -278, 66, -262, 66, -214); body.lineTo(58, -146); body.closePath()
    g.strokeStyle = INK; g.lineWidth = 11; g.stroke(body); let q = g.createLinearGradient(-66, 0, 66, 0); q.addColorStop(0, '#9d0c25'); q.addColorStop(.28, '#ff4a5e'); q.addColorStop(.5, '#e8213b'); q.addColorStop(1, '#8f0a20'); g.fillStyle = q; g.fill(body)
    g.save(); g.clip(body); g.fillStyle = '#ffffffb0'; g.beginPath(); g.ellipse(-30, -236, 11, 24, .45, 0, TAU); g.fill(); g.restore()
    fur(-64, 64, -146, 9, 17); fur(-26, 26, -276, 4, 13)
    g.fillStyle = '#ffc72c'; g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 27, a = i * Math.PI / 5; g.lineTo(Math.sin(a) * r, -204 - Math.cos(a) * r) } g.closePath(); g.stroke(); g.fill()
  }

  // ---------- ตะกร้าไม้ไผ่และแผง ----------
  // พวงใบสน: เข็มสนสั้นๆ ตามเส้น P(t)
  function garland(c, P, n, r) {
    c.lineCap = 'round'
    for (const [col, k, w] of [['#0a3a28', 1.12, .3], ['#14693f', 1, .22], ['#2f9a5c', .8, .16]]) { c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = P(i / n); for (let j = 0; j < 4; j++) { const a = i * 2.4 + j * TAU / 4 + k; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k) } } c.stroke() }
  }
  function ball(c, x, y, r, col) { c.fillStyle = INK; c.beginPath(); c.arc(x, y, r * 1.16, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = '#ffffffb0'; c.beginPath(); c.arc(x - r * .33, y - r * .33, r * .27, 0, TAU); c.fill() }
  function bow(c, x, y, r) {
    c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = INK; c.lineWidth = .14; c.lineJoin = 'round'
    for (const d of [-1, 1]) { c.fillStyle = '#b30f2a'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(d * .3, .7, d * .85, 1.35); c.lineTo(d * .42, 1.28); c.lineTo(d * .2, 1.6); c.quadraticCurveTo(d * .05, .8, 0, 0); c.stroke(); c.fill() }
    for (const d of [-1, 1]) { c.fillStyle = '#e0243c'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(d * .5, -.95, d * 1.4, -.8, d * 1.3, 0); c.bezierCurveTo(d * 1.4, .7, d * .5, .6, 0, 0); c.stroke(); c.fill(); c.fillStyle = '#a30d26'; c.beginPath(); c.ellipse(d * .78, -.05, .28, .17, 0, 0, TAU); c.fill() }
    c.fillStyle = '#ff4a5e'; c.beginPath(); c.arc(0, 0, .28, 0, TAU); c.stroke(); c.fill(); c.restore()
  }
  function basketBack() { g.fillStyle = '#4a1a10'; g.beginPath(); g.ellipse(0, 0, 420, 62, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#b9763a'; g.lineWidth = 12; g.beginPath(); g.ellipse(0, -2, 414, 57, 0, Math.PI, TAU); g.stroke() }
  let front
  function makeFront() {
    front = mk(940, 420); const x = front.getContext('2d'); x.translate(470, 90)
    const shape = () => { x.beginPath(); x.moveTo(-420, 0); x.bezierCurveTo(-410, 150, -370, 220, -318, 238); x.quadraticCurveTo(0, 286, 318, 238); x.bezierCurveTo(370, 220, 410, 150, 420, 0); x.ellipse(0, 0, 420, 62, 0, 0, Math.PI); x.closePath() }
    shape(); x.fillStyle = '#c98a47'; x.fill(); x.save(); x.clip()
    for (let r = 0; r < 12; r++) for (let i = -13; i < 14; i++) {
      const o = r % 2 ? 0 : 17, X = i * 34 + o, bow = 62 * Math.sqrt(Math.max(0, 1 - (X / 430) ** 2)), Y = r * 25 - 6 + bow * (1 - r * .02)
      x.fillStyle = ['#e0a860', '#d49a52', '#ebb873'][(i * 7 + r * 3 + 99) % 3]; x.beginPath(); x.roundRect(X - 15, Y, 31, 21, 8); x.fill(); x.fillStyle = '#7a431c55'; x.fillRect(X - 15, Y + 15, 31, 6)
    }
    const q = x.createLinearGradient(-420, 0, 420, 0); q.addColorStop(0, '#0b2a20aa'); q.addColorStop(.25, '#0b2a2000'); q.addColorStop(.7, '#0b2a2000'); q.addColorStop(1, '#0b2a20aa'); x.fillStyle = q; x.fillRect(-430, -10, 860, 300); x.restore()
    shape(); x.strokeStyle = INK; x.lineWidth = 7; x.stroke()
    for (const [c, w] of [[INK, 34], ['#e9b56b', 24], ['#f8d79b', 7]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 0, 420, 62, 0, .02, Math.PI - .02); x.stroke() }
    const rim = t => { const A = Math.PI * (1 - t); return [Math.cos(A) * 418, Math.sin(A) * 60] }
    garland(x, rim, 120, 25); for (let i = 1; i < 16; i++) if (i !== 8) { const [X, Y] = rim(i / 16); ball(x, X, Y + 3, i % 2 ? 10 : 12, ['#e0243c', '#ffc72c', '#fff8ec'][i % 3]) }
    // ป้าย
    x.fillStyle = INK; x.beginPath(); x.roundRect(-158, 104, 316, 104, 20); x.fill(); x.fillStyle = '#c8102e'; x.beginPath(); x.roundRect(-151, 111, 302, 90, 15); x.fill(); x.strokeStyle = '#ffc72c'; x.lineWidth = 4; x.beginPath(); x.roundRect(-142, 120, 284, 72, 10); x.stroke()
    x.fillStyle = '#ffc72c'; x.font = '600 46px Mitr,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ไข่เสี่ยงโชค', 0, 160); bow(x, 0, 58, 34)
  }
  let stand
  function makeStand() { stand = mk(1130, 620); const x = stand.getContext('2d'); x.translate(565, -160); table(x) }
  function table(c) {
    c.fillStyle = INK; c.beginPath(); c.roundRect(-536, 196, 1072, 900, 18); c.fill()
    c.save(); c.beginPath(); c.roundRect(-529, 203, 1058, 900, 14); c.clip()
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#fff1d6' : '#d81e3a'; c.fillRect(-529 + i * 76, 203, 76, 900) }
    c.fillStyle = '#0b2a2026'; c.fillRect(-529, 203, 1058, 40); c.restore()
    c.fillStyle = '#8a4b22'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.roundRect(-556, 178, 1112, 38, 12); c.fill(); c.stroke()
    c.fillStyle = '#b26a35'; c.fillRect(-546, 184, 1092, 9)
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-556, 192); for (let i = 0; i < 22; i++) { const X = -556 + i * 50.6; c.quadraticCurveTo(X + 25, 192 + [26, 14, 34, 18][i % 4], X + 50.6, 192) } c.lineTo(552, 180); c.quadraticCurveTo(0, 168, -552, 180); c.fill()
  }

  // ---------- ฉากหลัง ----------
  function pine(c, x, y, h, lit) { // ต้นสนมีหิมะเกาะ
    c.fillStyle = '#3a2a1c'; c.fillRect(x - h * .035, y - h * .1, h * .07, h * .12)
    for (let i = 0; i < 4; i++) {
      const b = y - h * (.08 + i * .2), t = b - h * (.36 - i * .02), w = h * (.31 - i * .062)
      c.fillStyle = lit ? ['#0a4631', '#0c5238', '#0e5f40', '#117049'][i] : ['#07382c', '#083f31', '#094636', '#0a4d3b'][i]
      c.beginPath(); c.moveTo(x, t); c.quadraticCurveTo(x + w * .35, b - h * .1, x + w, b); c.quadraticCurveTo(x, b + h * .045, x - w, b); c.quadraticCurveTo(x - w * .35, b - h * .1, x, t); c.fill()
      c.fillStyle = lit ? '#e8f6f6cc' : '#cfe8e888'; c.beginPath(); c.moveTo(x, t); c.quadraticCurveTo(x + w * .2, t + h * .1, x + w * .42, t + h * .15); c.quadraticCurveTo(x + w * .2, t + h * .12, x + w * .06, t + h * .17); c.quadraticCurveTo(x - w * .14, t + h * .11, x - w * .4, t + h * .15); c.quadraticCurveTo(x - w * .2, t + h * .1, x, t); c.fill()
    }
  }
  function star(c, x, y, r) { c.fillStyle = '#ffd34d'; c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * .45 : r, a = i * Math.PI / 5; c.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k) } c.fill() }
  function house(c, x, y, w, col) {
    const h = w * .62; c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h)
    c.fillStyle = '#eef8fa'; c.beginPath(); c.moveTo(x - w * .62, y - h + w * .04); c.lineTo(x, y - h - w * .46); c.lineTo(x + w * .62, y - h + w * .04); c.quadraticCurveTo(x + w * .3, y - h - w * .02, x, y - h + w * .03); c.quadraticCurveTo(x - w * .3, y - h - w * .02, x - w * .62, y - h + w * .04); c.fill()
    c.fillStyle = col; c.fillRect(x + w * .2, y - h - w * .5, w * .13, w * .28); c.fillStyle = '#eef8fa'; c.fillRect(x + w * .18, y - h - w * .53, w * .17, w * .06)
    c.fillStyle = '#ffce5c'; for (const X of [-.3, .14]) { c.fillRect(x + w * X, y - h * .68, w * .17, w * .18) } c.fillStyle = '#7a2a1c'; c.fillRect(x - w * .065, y - h * .5, w * .13, h * .5)
    c.strokeStyle = col; c.lineWidth = w * .018; c.beginPath(); for (const X of [-.3, .14]) { c.moveTo(x + w * (X + .085), y - h * .68); c.lineTo(x + w * (X + .085), y - h * .68 + w * .18); c.moveTo(x + w * X, y - h * .68 + w * .09); c.lineTo(x + w * (X + .17), y - h * .68 + w * .09) } c.stroke()
  }
  let glow = []
  // หิมะ: ภาพ 2 แผ่นเลื่อนลงวนไป ไม่ต้องวาดใหม่ทุกเฟรม
  const snow = []
  function makeSnow(w, h) { snow.forEach((c, k) => { c.width = w / 2; c.height = h; const x = c.getContext('2d'), n = Math.round(w * h / (k ? 26000 : 15000)); x.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const X = Math.random() * w / 2, Y = Math.random() * h / 2, r = k ? rnd(1.2, 2.4) : rnd(.6, 1.3); x.globalAlpha = rnd(.45, .95); for (const o of [0, h / 2]) { x.beginPath(); x.arc(X, Y + o, r, 0, TAU); x.fill() } } }) }
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 1.5, 2000 / Math.max(cv.clientWidth, cv.clientHeight, 1)), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return
    cv.width = W = Math.round(w * d); cv.height = H = Math.round(h * d); dirty = true; lampAt = 0
    const tall = W < H || w < 700
    V = tall ? { s: Math.min(W / 1130, H * .52 / 960), x: W / 2, y: H * .5 - 230 * Math.min(W / 1130, H * .52 / 960), cut: H * .5 } : { s: Math.min(H / 940, W * .6 / 1130), x: W * .305, y: H * .74, cut: H }
    bg.width = W; bg.height = H; const c = bg.getContext('2d'), u = Math.min(W, H) / 900
    let q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#04211f'); q.addColorStop(.45, '#0a433b'); q.addColorStop(.8, '#15705c'); q.addColorStop(1, '#3f9a80'); c.fillStyle = q; c.fillRect(0, 0, W, H)
    c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = rnd(.15, .7); c.beginPath(); c.arc(Math.random() * W, Math.random() * H * .55, rnd(.6, 1.9) * u, 0, TAU); c.fill() } c.globalAlpha = 1
    // เนินหิมะ หมู่บ้าน และต้นสน
    const G = H * .9, hill = (y, h, col, p) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); c.lineTo(0, y); for (let i = 0; i <= 40; i++) c.lineTo(W * i / 40, y - Math.sin(i / 40 * Math.PI * 2 * 1.3 + p) * h * u); c.lineTo(W, H); c.fill() }
    c.globalAlpha = .55; for (let i = 0; i < 26; i++) pine(c, W * (i + rnd(.2, .8)) / 26, G - 44 * u, rnd(120, 230) * u); c.globalAlpha = 1
    hill(G - 62 * u, 20, '#5fae9c', 1.2)
    for (const [x, w, col] of [[.6, 118, '#7d2430'], [.69, 100, '#8a5a34'], [.785, 128, '#2f5a63'], [.955, 116, '#7d2430'], [.045, 120, '#8a5a34']]) house(c, W * x, G - 50 * u - 18 * u * Math.sin(x * TAU * 1.3 + 1.2), w * u, col)
    hill(G - 22 * u, 14, '#a9d8d0', 3.2)
    const T = tall ? .9 : .885, th = 470 * u, ty = G + 14 * u; pine(c, W * T, ty, th, true); pine(c, W * .015, ty, 380 * u, true); pine(c, W * .985, ty + 10 * u, 250 * u, true); pine(c, W * .545, ty + 6 * u, 190 * u, true)
    hill(G + 14 * u, 9, '#eef8fa', 5)
    // ไฟราวใบสน และลูกบอลห้อย
    bulbs = []; const rope = (x0, x1, y, sag) => t => [x0 + (x1 - x0) * t, y + sag * 4 * t * (1 - t)]
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 + r; i++) { const f = (i + .5) / (4 + r) * 2 - 1, y = ty - th * (.17 + (3 - r) * .2) + (1 - f * f) * th * .035; bulbs.push([W * T + f * th * (.22 - (3 - r) * .05), y, i * 2 + r, (i + r) % 4, .42]) }
    star(c, W * T, ty - th * 1.0, 19 * u); bulbs.push([W * T, ty - th * 1.0, 0, 1, 1.5])
    const k = Math.max(3, Math.round(W / (420 * u))), HANG = ['#e0243c', '#ffc72c', '#f4fbfb', '#1fa866']
    for (let i = 0; i < k; i++) {
      const P = rope(W * i / k, W * (i + 1) / k, 2 * u, 58 * u)
      for (let j = 1; j < 6; j++) { const [X, Y] = P(j / 6), L = [34, 58, 42, 66, 30][j - 1] * u; c.strokeStyle = '#ffe08a'; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + L); c.stroke(); ball(c, X, Y + L, 11 * u, HANG[(i + j) % 4]) }
      garland(c, P, 70, 15 * u); for (let j = 0; j < 10; j++) { const [X, Y] = P((j + .5) / 10); bulbs.push([X, Y + 5 * u, j * 1.7 + i, (j + i) % 4, 1]) }
    }
    for (let i = 1; i < k; i++) bow(c, W * i / k, 13 * u, 17 * u)
    glow = [['#ffd9d9', '#ff4a5e'], ['#fff3c4', '#ffc23d'], ['#e2f6ff', '#5cc6ff'], ['#ffffff', '#ffe9b8']].map(([a, b]) => { const s = mk(80, 80), o = s.getContext('2d'), e = o.createRadialGradient(40, 40, 2, 40, 40, 40); e.addColorStop(0, a); e.addColorStop(.17, b); e.addColorStop(.32, b + '50'); e.addColorStop(1, b + '00'); o.fillStyle = e; o.fillRect(0, 0, 80, 80); return s }); glow.u = u
    makeSnow(w, h)
    lamp.width = W; lamp.height = H; lamp.style.height = lamp.height / d + 'px'
    makeFront(); makeStand()
  }

  // ---------- การคีบหนึ่งครั้ง ----------
  let act = null, bits = [], last = 0, lean = 0, lastX = 0
  const TOP = -455 // จุดที่ไข่ลอยเปิด
  function pull(begin, land, win) { act = { begin, land, win, tx: lastX = rnd(-150, 150), dir: Math.random() < .5 ? -1 : 1, egg: null, done: false } }
  function burst() { for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), v = rnd(200, 900); bits.push({ x: 0, y: TOP, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, r: rnd(5, 12), a: rnd(0, 6), w: rnd(-9, 9), c: COLORS[i % 7][0], t: rnd(1.1, 2) }) } }
  function card(w, k) {
    g.save(); g.translate(0, TOP); g.scale(k, k); g.rotate(-.02)
    g.fillStyle = INK; g.beginPath(); g.roundRect(-256, -126, 512, 252, 24); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(-249, -119, 498, 238, 19); g.fill(); g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.roundRect(-234, -104, 468, 208, 12); g.stroke(); g.setLineDash([]); for (const d of [-1, 1]) { g.save(); g.translate(d * 236, d * 106); g.rotate(d < 0 ? 0 : Math.PI); for (const r of [.15, 1.25]) { g.save(); g.rotate(r); g.fillStyle = '#14803f'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(24, -24, 62, 0); g.quadraticCurveTo(24, 24, 0, 0); g.fill(); g.stroke(); g.restore() } for (const [X, Y] of [[0, 0], [15, 4], [4, 15]]) ball(g, X, Y, 9, '#e0243c'); g.restore() }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c8102e'; g.font = '600 128px Mitr,sans-serif'; g.fillText(String(w.no).padStart(3, '0'), 0, -34)
    let f = 50; g.fillStyle = INK; do { g.font = `600 ${f}px Mitr,sans-serif`; f -= 2 } while (g.measureText(w.name).width > 436 && f > 18); g.fillText(w.name, 0, 66, 440); g.restore()
  }
  function rays(t, k) { g.save(); g.translate(0, TOP); g.rotate(t * .25); const q = g.createRadialGradient(0, 0, 60, 0, 0, 560 * k + 61); q.addColorStop(0, '#ffe08acc'); q.addColorStop(1, '#ffb34700'); g.globalAlpha = .75 * k; g.fillStyle = q; for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.beginPath(); g.moveTo(0, 0); g.lineTo(-52, -560 * k); g.lineTo(52, -560 * k); g.fill() } g.restore() }

  function frame(now) {
    requestAnimationFrame(frame)
    if (!V || document.hidden) { last = now; return }
    const dt = Math.min(.04, (now - last) / 1000); last = now; const t = now / 1000
    if (now - lampAt > 90) {
      lampAt = now; lg.clearRect(0, 0, W, lamp.height)
      for (const [x, y, p, n, m] of bulbs) { const k = (56 + 14 * Math.sin(t * 2.6 + p)) * glow.u * m; lg.globalAlpha = .72 + .28 * Math.sin(t * 2.6 + p); lg.drawImage(glow[n], x - k / 2, y - k / 2, k, k) }
    }
    snow.forEach((c, i) => { c.style.transform = `translate3d(${Math.sin(t * .35 + i * 2) * 14}px,${(t * (i ? 46 : 26)) % c.height - c.height}px,0)` })
    if (!act && awake <= 0 && !bits.length && !dirty) return // ไม่มีอะไรขยับ ไม่ต้องวาดใหม่
    dirty = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H)
    if (!stall) return
    g.translate(V.x, V.y); g.scale(V.s, V.s)
    // เวลาและท่าของที่คีบ
    let hx = 0, hy = -1000, k = 0, wob = t * 3, showHand = false, egg = null; tip = null
    const a = act
    if (a) {
      const p = clamp((now - a.begin) / (a.land - a.begin), 0, 1), dig = part(p, .15, .42), up = part(p, .47, .66), off = part(p, .68, .8)
      showHand = off < 1
      hx = a.tx * (1 - ease(up)); const deep = -52
      if (p < .15) hy = -1000 + (deep + 1000) * out(p / .15)
      else if (up <= 0) { hx = a.tx + Math.sin(dig * Math.PI * 4) * 130 * a.dir * (1 - dig * .55); hy = deep + Math.sin(dig * 21) * 16; wob = dig * 34 }
      else hy = deep + (TOP + 78 - deep) * ease(up)
      if (off > 0) { hy -= ease(off) * 900; hx += ease(off) * 60 }
      k = off > 0 ? 1 - off * 2.4 : ease(part(p, .4, .47)); k = clamp(k, 0, 1); if (dig > 0 && k <= 0) k = .14 + .14 * Math.sin(wob)
      if (p > .1 && p < .46) { tip = { x: hx, y: hy - 20 }; awake = Math.max(awake, 1.2); if (now - (a.snd || 0) > 85 && dig > 0 && dig < 1) { a.snd = now; sound('rub') } }
      if (!a.egg && p >= .44) { let b = -1, bd = 1e9; eggs.forEach((e, i) => { const d = Math.hypot(e.x - hx, e.y - hy) + (e.z === 1 ? 0 : 40); if (d < bd) { bd = d; b = i } }); a.egg = b >= 0 ? eggs.splice(b, 1)[0] : { c: 0, a: 0 }; a.a0 = a.egg.a % TAU }
      if (a.egg && p < 1) { const grow = back(part(p, .68, .82)), sh = part(p, .8, 1); egg = { x: off > 0 ? 0 : hx, y: off > 0 ? TOP + 78 * (1 - ease(off)) : hy, r: (off > 0 ? R : Math.min(R, 50)) + grow * (138 - R), a: a.a0 * (1 - up) + Math.sin(sh * sh * 46) * .17 * sh, sh } ; if (off <= 0) egg.r = clamp(R, 46, 54) }
      if (p >= 1 && !a.done) { a.done = true; burst(); awake = Math.max(awake, 1); sound('pop') }
    }
    if (awake > 0) { awake -= dt; if (awake <= 0 && eggs.some(e => Math.abs(e.y - e.py) > .6)) awake = .3; for (let i = 0; i < 2; i++) step(clamp(dt / 2, .004, .013)) }
    if (V.cut < H) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, 0, W, V.cut); g.restore(); g.clip() }
    if (a?.done || (egg && egg.sh > 0)) rays(t, a.done ? 1 : egg.sh * .7)
    g.drawImage(stand, -565, 160); basketBack()
    const row = z => { for (const e of eggs) if (e.z === z) drawEgg(e, e.x, e.y, R, e.a) }
    row(0); row(1)
    lean += (clamp((hx - lastX) / Math.max(dt, .004) / 5200, -.13, .13) - lean) * Math.min(1, dt * 9); lastX = hx // แกว่งตามแรงเหวี่ยง
    const hang = f => { g.save(); g.translate(hx, hy - 1100); g.rotate(lean); g.translate(0, 1100); f(); g.restore() }
    const grab = () => { hang(() => clawBack(k)); if (egg && part((now - a.begin) / (a.land - a.begin), .68, .8) <= 0) hang(() => drawEgg(a.egg, 0, 0, egg.r, egg.a)); hang(() => claw(k)) }
    const above = showHand && a && (now - a.begin) / (a.land - a.begin) > .56
    if (showHand && !above) grab()
    row(2); g.drawImage(front, -470, -90)
    if (above) { if (egg && part((now - a.begin) / (a.land - a.begin), .68, .8) > 0) { hang(() => { clawBack(k); claw(k) }) } else grab() }
    if (egg && part((now - a.begin) / (a.land - a.begin), .68, .8) > 0) {
      drawEgg(a.egg, egg.x + Math.sin(egg.sh * 60) * 5 * egg.sh, egg.y, egg.r, egg.a)
      if (egg.sh > .55) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.save(); g.translate(egg.x, egg.y); g.rotate(egg.a); g.beginPath(); for (let i = -6; i <= 6; i++) g.lineTo(i / 6 * egg.r * .97 * (egg.sh - .3) / .7, (i % 2 ? -9 : 9) + 4); g.stroke(); g.restore() }
    }
    if (a?.done) {
      const s = (now - a.land) / 1000, o = out(clamp(s / .55, 0, 1)), f = clamp(1.6 - s, 0, 1)
      if (f > 0) { g.globalAlpha = f; drawEgg(a.egg, -230 * o, TOP - 170 * o + 260 * s * s * .5, 138, -1.1 * o, -1); drawEgg(a.egg, 230 * o, TOP + 40 * o + 260 * s * s * .6, 138, .9 * o, 1); g.globalAlpha = 1 }
      card(a.win, Math.max(.01, back(clamp(s / .4, 0, 1))))
    }
    bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.vy += 900 * dt; b.vx *= .985; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = Math.min(1, b.t * 2); g.fillStyle = b.c; g.fillRect(-b.r, -b.r * .5, b.r * 2, b.r); g.restore() }
  }
  return {
    init(canvas, snd) {
      cv = canvas; g = cv.getContext('2d'); bg = mk(1, 1); lamp = mk(1, 1); lg = lamp.getContext('2d')
      bg.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; lamp.style.cssText = 'position:fixed;left:0;top:0;width:100%'; for (let i = 0; i < 2; i++) { const c = mk(1, 1); c.style.cssText = 'position:fixed;left:-20px;top:0;width:calc(100% + 40px);height:200%;pointer-events:none;will-change:transform'; snow.push(c) } cv.before(bg, lamp, ...snow); if (snd) sound = snd; SPR = COLORS.flatMap((c, i) => [sprite(c, 0), sprite(c, [1, 3, 4, 4, 3, 2, 1][i])]); resize(); new ResizeObserver(resize).observe(cv); document.fonts.ready.then(resize); requestAnimationFrame(frame) },
    stall(on) { if (on !== stall) dirty = true; stall = on; if (!on) { act = null; bits = [] } },
    eggs(n) { setEggs(n); dirty = true }, count: () => eggs.length, pull, clear() { act = null },
  }
})()
