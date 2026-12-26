// ฉากงานวัด: ท้องฟ้า ไฟราว ชิงช้าสวรรค์ ตะกร้าไข่ และมือที่ล้วงหยิบไข่ (วาดด้วยโค้ดทั้งหมด)
// พิกัดฉาก: ขอบตะกร้าอยู่ที่ y = 0 กลางตะกร้าอยู่ที่ x = 0
const Fair = (() => {
  const TAU = Math.PI * 2, INK = '#2b0610', rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, out = t => 1 - (1 - t) ** 3, part = (p, a, b) => clamp((p - a) / (b - a), 0, 1)
  const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
  // 3 ชั้น: ฉากหลัง (วาดครั้งเดียว) ไฟราว (วาดห่างๆ) และกองไข่กับมือ (วาดเมื่อขยับ)
  let cv, g, W, H, bg, lamp, lg, V, dirty = true, lampAt = 0, bulbs = [], stall = false, sound = () => {}

  // ---------- ไข่ ----------
  const COLORS = [['#ffc72c', '#fff6da'], ['#ff6f91', '#ffe9ee'], ['#19b5a5', '#e2fbf7'], ['#3d9dff', '#e6f2ff'], ['#ff8a3d', '#fff0e2'], ['#9ccc3c', '#f4fbe2'], ['#a678e8', '#f3ebff']]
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
    let q = x.createRadialGradient(-S * .35, -S * .5, S * .1, 0, 0, S * 1.35); q.addColorStop(0, '#ffffff66'); q.addColorStop(.35, '#ffffff00'); q.addColorStop(.72, '#2b061000'); q.addColorStop(1, '#2b061070')
    x.fillStyle = q; x.fillRect(-S * 2, -S * 2, S * 4, S * 4)
    x.fillStyle = '#2b061055'; x.fillRect(-S * 2, 1, S * 4, 5); x.fillStyle = '#ffffff77'; x.fillRect(-S * 2, 6, S * 4, 4); x.restore()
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

  // ---------- มือ ----------
  const SKIN = '#f3b48c', SKIN2 = '#d98f68'
  function limb(pts, w, fill) { g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [[INK, w + 9], [fill, w]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); g.stroke() } }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  function thumb(k, w) {
    limb([[-46, -150], mix([-112, -112], [-98, -92], k), mix([-122 + w * 4, -34], [-64, -26], k)], 33, SKIN)
  }
  function hand(k, w) { // k: 0 กาง → 1 กำ, w: ขยับนิ้ว
    // แขนและแขนเสื้อลายดอก
    g.lineJoin = 'round'
    g.beginPath(); g.moveTo(-37, -196); g.lineTo(-52, -470); g.lineTo(52, -470); g.lineTo(37, -196); g.closePath(); g.fillStyle = SKIN; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke()
    g.fillStyle = SKIN2; g.globalAlpha = .45; g.beginPath(); g.moveTo(14, -200); g.lineTo(24, -470); g.lineTo(50, -470); g.lineTo(35, -200); g.fill(); g.globalAlpha = 1
    // หลังมือ
    g.beginPath(); g.moveTo(-37, -214); g.bezierCurveTo(-44, -190, -68, -170, -67, -118); g.bezierCurveTo(-67, -92, -60, -80, -48, -76); g.lineTo(50, -76); g.bezierCurveTo(62, -80, 68, -96, 66, -122); g.bezierCurveTo(64, -170, 44, -190, 37, -214); g.closePath()
    g.fillStyle = SKIN; g.fill(); g.stroke(); g.fillRect(-34.5, -222, 69, 16)
    // นิ้ว
    const F = [[-46, 82, -1.5], [-15, 98, -.5], [16, 94, .6], [46, 74, 1.7]]
    F.forEach(([x, len, d], i) => {
      const o = Math.sin(w * 2 + i * 1.3) * 7
      const mid = mix([x + d * 12, -78 + len * .5], [x * 1.12, -44], k), end = mix([x + d * 22 + o, -78 + len], [x * .82, -14 + Math.abs(x) * -.12], k)
      limb([[x, -88], mid, end], 29, SKIN)
      g.strokeStyle = SKIN; g.lineWidth = 29; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, -108); g.lineTo(x, -80); g.stroke(); g.lineCap = 'round'
      const a = Math.atan2(end[1] - mid[1], end[0] - mid[0]) - Math.PI / 2
      g.save(); g.translate(end[0], end[1]); g.rotate(a); g.fillStyle = '#ffe1cf'; g.beginPath(); g.ellipse(0, 3, 8.5, 10, 0, 0, TAU); g.fill(); g.restore()
      g.strokeStyle = SKIN2; g.lineWidth = 3; g.beginPath(); g.arc(mid[0] * .5 + x * .5, (mid[1] - 84) / 2 - 2, 8, .5, Math.PI - .5); g.stroke()
    })
    g.strokeStyle = SKIN2; g.lineWidth = 3; for (const x of [-30, 1, 31]) { g.beginPath(); g.moveTo(x, -98); g.lineTo(x * .9, -122); g.stroke() }
    // สายสิญจน์
    for (const [y, c] of [[-232, '#fff'], [-242, '#ffe9b0'], [-252, '#fff']]) { g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.moveTo(-39, y); g.quadraticCurveTo(0, y + 11, 39, y); g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.stroke() }
    // แขนเสื้อ
    g.beginPath(); g.moveTo(-88, -356); g.quadraticCurveTo(0, -334, 88, -356); g.lineTo(122, -1500); g.lineTo(-122, -1500); g.closePath(); g.fillStyle = '#148f86'; g.fill(); g.save(); g.clip()
    for (let i = 0; i < 26; i++) { const y = -400 - i * 44, x = ((i * 71) % 190) - 95, c = ['#ffc72c', '#ff6f91', '#fff6da'][i % 3]; g.fillStyle = c; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + i; g.beginPath(); g.ellipse(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 11, 8, a, 0, TAU); g.fill() } g.fillStyle = i % 3 ? '#ffc72c' : '#c8102e'; g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill() }
    g.fillStyle = '#2b061033'; g.fillRect(34, -1500, 100, 1200); g.restore()
    g.strokeStyle = INK; g.lineWidth = 6; g.stroke()
    g.strokeStyle = '#ffc72c'; g.lineWidth = 9; g.beginPath(); g.moveTo(-86, -374); g.quadraticCurveTo(0, -352, 86, -374); g.stroke()
  }

  // ---------- ตะกร้าไม้ไผ่และแผง ----------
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
    const q = x.createLinearGradient(-420, 0, 420, 0); q.addColorStop(0, '#2b0610aa'); q.addColorStop(.25, '#2b061000'); q.addColorStop(.7, '#2b061000'); q.addColorStop(1, '#2b0610aa'); x.fillStyle = q; x.fillRect(-430, -10, 860, 300); x.restore()
    shape(); x.strokeStyle = INK; x.lineWidth = 7; x.stroke()
    for (const [c, w] of [[INK, 34], ['#e9b56b', 24], ['#f8d79b', 7]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 0, 420, 62, 0, .02, Math.PI - .02); x.stroke() }
    x.strokeStyle = '#a5672c'; x.lineWidth = 4; for (let i = 1; i < 30; i++) { const a = i / 30 * Math.PI, X = Math.cos(a) * 420, Y = Math.sin(a) * 62; x.beginPath(); x.moveTo(X - 6, Y - 10); x.lineTo(X + 6, Y + 11); x.stroke() }
    // ป้าย
    x.fillStyle = INK; x.beginPath(); x.roundRect(-158, 104, 316, 104, 20); x.fill(); x.fillStyle = '#c8102e'; x.beginPath(); x.roundRect(-151, 111, 302, 90, 15); x.fill(); x.strokeStyle = '#ffc72c'; x.lineWidth = 4; x.beginPath(); x.roundRect(-142, 120, 284, 72, 10); x.stroke()
    x.fillStyle = '#ffc72c'; x.font = '600 46px Mitr,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ไข่เสี่ยงโชค', 0, 160)
  }
  let stand
  function makeStand() { stand = mk(1130, 620); const x = stand.getContext('2d'); x.translate(565, -170); table(x) }
  function table(c) {
    c.fillStyle = INK; c.beginPath(); c.roundRect(-536, 196, 1072, 900, 18); c.fill()
    c.save(); c.beginPath(); c.roundRect(-529, 203, 1058, 900, 14); c.clip()
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#fff1d6' : '#d81e3a'; c.fillRect(-529 + i * 76, 203, 76, 900) }
    c.fillStyle = '#2b061026'; c.fillRect(-529, 203, 1058, 40); c.restore()
    c.fillStyle = '#8a4b22'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.roundRect(-556, 178, 1112, 38, 12); c.fill(); c.stroke()
    c.fillStyle = '#b26a35'; c.fillRect(-546, 184, 1092, 9)
  }

  // ---------- ฉากหลัง ----------
  function wheelSil(c, x, y, r) {
    c.strokeStyle = c.fillStyle = '#6d0a1f'; c.lineWidth = r * .035; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = r * .02; c.beginPath(); c.arc(x, y, r * .86, 0, TAU); c.stroke()
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .1, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.beginPath(); c.roundRect(X - r * .075, Y, r * .15, r * .13, r * .03); c.fill() }
    c.lineWidth = r * .06; c.beginPath(); c.moveTo(x - r * .5, y + r * 1.35); c.lineTo(x, y); c.lineTo(x + r * .5, y + r * 1.35); c.stroke()
  }
  function chedi(c, x, y, h) { c.fillStyle = '#6d0a1f'; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + h * .03, y - h * .5, x + h * .12, y - h * .42); c.bezierCurveTo(x + h * .25, y - h * .34, x + h * .22, y - h * .2, x + h * .3, y - h * .16); c.lineTo(x + h * .4, y); c.lineTo(x - h * .4, y); c.lineTo(x - h * .3, y - h * .16); c.bezierCurveTo(x - h * .22, y - h * .2, x - h * .25, y - h * .34, x - h * .12, y - h * .42); c.quadraticCurveTo(x - h * .03, y - h * .5, x, y - h); c.fill() }
  function tent(c, x, y, w) { c.fillStyle = '#7d0d25'; c.beginPath(); c.moveTo(x, y - w * .62); c.quadraticCurveTo(x + w * .1, y - w * .3, x + w * .5, y - w * .26); c.lineTo(x + w * .44, y); c.lineTo(x - w * .44, y); c.lineTo(x - w * .5, y - w * .26); c.quadraticCurveTo(x - w * .1, y - w * .3, x, y - w * .62); c.fill() }
  let glow
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 1.5, 2000 / Math.max(cv.clientWidth, cv.clientHeight, 1)), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return
    cv.width = W = Math.round(w * d); cv.height = H = Math.round(h * d); dirty = true; lampAt = 0
    const tall = W < H || w < 700
    V = tall ? { s: Math.min(W / 1130, H * .52 / 960), x: W / 2, y: H * .5 - 230 * Math.min(W / 1130, H * .52 / 960), cut: H * .5 } : { s: Math.min(H / 940, W * .6 / 1130), x: W * .305, y: H * .74, cut: H }
    bg.width = W; bg.height = H; const c = bg.getContext('2d'), u = Math.min(W, H) / 900
    const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#4d0618'); q.addColorStop(.5, '#a90d29'); q.addColorStop(.86, '#d8232f'); q.addColorStop(1, '#ec5a2f'); c.fillStyle = q; c.fillRect(0, 0, W, H)
    c.fillStyle = '#ffd98a'; for (let i = 0; i < 70; i++) { c.globalAlpha = rnd(.15, .6); c.beginPath(); c.arc(Math.random() * W, Math.random() * H * .5, rnd(.7, 2) * u, 0, TAU); c.fill() } c.globalAlpha = 1
    const G = H * .93; c.globalAlpha = .75; wheelSil(c, W * .84, G - 390 * u, 285 * u); chedi(c, W * .06, G + 10 * u, 520 * u); chedi(c, W * .13, G + 10 * u, 300 * u); c.globalAlpha = 1
    for (const [x, k] of [[.6, 230], [.72, 300], [.97, 280], [.26, 280], [.44, 220]]) tent(c, W * x, G + 8 * u, k * u)
    c.fillStyle = '#5d0819'; c.beginPath(); c.moveTo(0, G); c.quadraticCurveTo(W * .5, G - 26 * u, W, G); c.lineTo(W, H); c.lineTo(0, H); c.fill()
    // ธงราวและไฟราว
    bulbs = []; const COL = ['#ffc72c', '#fff6da', '#19b5a5', '#ff8a3d', '#ff6f91']
    const rope = (x0, y0, x1, y1, sag, n, flag) => { const P = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]; c.strokeStyle = '#2b0610'; c.lineWidth = 3 * u; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(...P(i / 40)); c.stroke()
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, [X, Y] = P(t); if (flag) { c.fillStyle = COL[i % 5]; c.beginPath(); c.moveTo(X - 15 * u, Y); c.lineTo(X + 15 * u, Y); c.lineTo(X, Y + 34 * u); c.fill() } else bulbs.push([X, Y + 9 * u, i * 1.7 + x0]) } }
    const k = Math.max(3, Math.round(W / (420 * u)))
    for (let i = 0; i < k; i++) rope(W * i / k, -6, W * (i + 1) / k, -6, 46 * u, 9, true)
    for (let i = 0; i < k - 1; i++) rope(W * i / (k - 1), 16 * u, W * (i + 1) / (k - 1), 16 * u, 78 * u, 9, false)
    glow = mk(80, 80); const o = glow.getContext('2d'), e = o.createRadialGradient(40, 40, 2, 40, 40, 40); e.addColorStop(0, '#fff3c4'); e.addColorStop(.16, '#ffd25e'); e.addColorStop(.3, '#ffb03055'); e.addColorStop(1, '#ffb03000'); o.fillStyle = e; o.fillRect(0, 0, 80, 80); glow.u = u
    lamp.width = W; lamp.height = Math.ceil(170 * u); lamp.style.height = lamp.height / d + 'px'
    makeFront(); makeStand()
  }

  // ---------- การล้วงหนึ่งครั้ง ----------
  let act = null, bits = [], last = 0
  const TOP = -455 // จุดที่ไข่ลอยเปิด
  function pull(begin, land, win) { act = { begin, land, win, tx: rnd(-150, 150), dir: Math.random() < .5 ? -1 : 1, egg: null, done: false } }
  function burst() { for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), v = rnd(200, 900); bits.push({ x: 0, y: TOP, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, r: rnd(5, 12), a: rnd(0, 6), w: rnd(-9, 9), c: COLORS[i % 7][0], t: rnd(1.1, 2) }) } }
  function card(w, k) {
    g.save(); g.translate(0, TOP); g.scale(k, k); g.rotate(-.02)
    g.fillStyle = INK; g.beginPath(); g.roundRect(-256, -126, 512, 252, 24); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(-249, -119, 498, 238, 19); g.fill(); g.strokeStyle = '#c8102e'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.roundRect(-234, -104, 468, 208, 12); g.stroke(); g.setLineDash([])
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c8102e'; g.font = '600 128px Mitr,sans-serif'; g.fillText(String(w.no).padStart(3, '0'), 0, -34)
    let f = 50; g.fillStyle = INK; do { g.font = `600 ${f}px Mitr,sans-serif`; f -= 2 } while (g.measureText(w.name).width > 436 && f > 18); g.fillText(w.name, 0, 66, 440); g.restore()
  }
  function rays(t, k) { g.save(); g.translate(0, TOP); g.rotate(t * .25); const q = g.createRadialGradient(0, 0, 60, 0, 0, 560 * k + 61); q.addColorStop(0, '#ffe08acc'); q.addColorStop(1, '#ffb34700'); g.globalAlpha = .75 * k; g.fillStyle = q; for (let i = 0; i < 14; i++) { g.rotate(TAU / 14); g.beginPath(); g.moveTo(0, 0); g.lineTo(-52, -560 * k); g.lineTo(52, -560 * k); g.fill() } g.restore() }

  function frame(now) {
    requestAnimationFrame(frame)
    if (!V || document.hidden) { last = now; return }
    const dt = Math.min(.04, (now - last) / 1000); last = now; const t = now / 1000
    if (now - lampAt > 66) {
      lampAt = now; lg.clearRect(0, 0, W, lamp.height)
      for (const [x, y, p] of bulbs) { const k = (56 + 14 * Math.sin(t * 2.6 + p)) * glow.u; lg.globalAlpha = .72 + .28 * Math.sin(t * 2.6 + p); lg.drawImage(glow, x - k / 2, y - k / 2, k, k) }
    }
    if (!act && awake <= 0 && !bits.length && !dirty) return // ไม่มีอะไรขยับ ไม่ต้องวาดใหม่
    dirty = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H)
    if (!stall) return
    g.translate(V.x, V.y); g.scale(V.s, V.s)
    // เวลาและท่าของมือ
    let hx = 0, hy = -1000, k = 0, wob = t * 3, showHand = false, egg = null; tip = null
    const a = act
    if (a) {
      const p = clamp((now - a.begin) / (a.land - a.begin), 0, 1), dig = part(p, .15, .42), up = part(p, .47, .66), off = part(p, .68, .8)
      showHand = off < 1
      hx = a.tx * (1 - ease(up)); const deep = 14
      if (p < .15) hy = -1000 + (deep + 1000) * out(p / .15)
      else if (up <= 0) { hx = a.tx + Math.sin(dig * Math.PI * 5) * 120 * a.dir * (1 - dig * .55); hy = deep + Math.sin(dig * 21) * 16; wob = dig * 34 }
      else hy = deep + (TOP - 6 - deep) * ease(up)
      if (off > 0) { hy -= ease(off) * 900; hx += ease(off) * 60 }
      k = off > 0 ? 1 - off * 1.6 : ease(part(p, .4, .47)); k = clamp(k, 0, 1)
      if (p > .1 && p < .46) { tip = { x: hx, y: hy - 20 }; awake = Math.max(awake, 1.2); if (now - (a.snd || 0) > 85 && dig > 0 && dig < 1) { a.snd = now; sound('rub') } }
      if (!a.egg && p >= .44) { let b = -1, bd = 1e9; eggs.forEach((e, i) => { const d = Math.hypot(e.x - hx, e.y - hy) + (e.z === 1 ? 0 : 60); if (d < bd) { bd = d; b = i } }); a.egg = b >= 0 ? eggs.splice(b, 1)[0] : { c: 0, a: 0 }; a.a0 = a.egg.a % TAU }
      if (a.egg && p < 1) { const grow = back(part(p, .68, .82)), sh = part(p, .8, 1); egg = { x: off > 0 ? 0 : hx, y: off > 0 ? TOP : hy + 6, r: (off > 0 ? R : Math.min(R, 50)) + grow * (138 - R), a: a.a0 * (1 - up) + Math.sin(sh * sh * 46) * .17 * sh, sh } ; if (off <= 0) egg.r = clamp(R, 46, 54) }
      if (p >= 1 && !a.done) { a.done = true; burst(); awake = Math.max(awake, 1); sound('pop') }
    }
    if (awake > 0) { awake -= dt; if (awake <= 0 && eggs.some(e => Math.abs(e.y - e.py) > .6)) awake = .3; for (let i = 0; i < 2; i++) step(clamp(dt / 2, .004, .013)) }
    if (V.cut < H) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, 0, W, V.cut); g.restore(); g.clip() }
    if (a?.done || (egg && egg.sh > 0)) rays(t, a.done ? 1 : egg.sh * .7)
    g.drawImage(stand, -565, 170); basketBack()
    const row = z => { for (const e of eggs) if (e.z === z) drawEgg(e, e.x, e.y, R, e.a) }
    row(0); row(1)
    const grab = () => { g.save(); g.translate(hx, hy); g.rotate(clamp(-hx / 2600, -.08, .08)); thumb(k, Math.sin(wob)); g.restore(); if (egg && part((now - a.begin) / (a.land - a.begin), .68, .8) <= 0) drawEgg(a.egg, egg.x, egg.y, egg.r, egg.a); g.save(); g.translate(hx, hy); g.rotate(clamp(-hx / 2600, -.08, .08)); hand(k, wob); g.restore() }
    const above = showHand && a && (now - a.begin) / (a.land - a.begin) > .56
    if (showHand && !above) grab()
    row(2); g.drawImage(front, -470, -90)
    if (above) { if (egg && part((now - a.begin) / (a.land - a.begin), .68, .8) > 0) { g.save(); g.translate(hx, hy); hand(k, wob); g.restore() } else grab() }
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
      bg.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; lamp.style.cssText = 'position:fixed;left:0;top:0;width:100%'; cv.before(bg, lamp); if (snd) sound = snd; SPR = COLORS.flatMap((c, i) => [sprite(c, 0), sprite(c, i % 2 + 1)]); resize(); new ResizeObserver(resize).observe(cv); document.fonts.ready.then(resize); requestAnimationFrame(frame) },
    stall(on) { if (on !== stall) dirty = true; stall = on; if (!on) { act = null; bits = [] } },
    eggs(n) { setEggs(n); dirty = true }, count: () => eggs.length, pull, clear() { act = null },
  }
})()
