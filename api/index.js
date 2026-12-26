// API ทั้งหมดของระบบจับสลากบน Vercel (ฟังก์ชันเดียว)
import crypto from 'node:crypto'
import * as webpush from 'web-push'
import QRCode from 'qrcode'
import { waitUntil } from '@vercel/functions'
import { ready, redis, load, update, rand } from '../lib/store.js'
import { active, levels, minLevel, holders, promote, given, pick, winnersOf, wheelFor } from '../lib/rules.js'

const env = process.env
const PASSWORD = env.ADMIN_PASSWORD || ''
// เวลาหมุนวงล้อต่อรางวัล (มิลลิวินาที) รวมทั้งการสุ่มไม่เกินราว 50 วินาที
const spinMs = n => n === 1 ? 7000 : n <= 5 ? 6000 : n <= 10 ? 4500 : Math.min(4500, 50000 / n)
const PRIZE_MS = 6500 // เวลาหมุนวงล้อเลือกของรางวัล
const picking = db => Math.max(0, (db.pick ? db.pick.at + PRIZE_MS : 0) - Date.now())
// ของรางวัลที่ยังแจกได้: ยังเหลือ และยังมีคนที่ไม่เคยได้ชนิดนี้
const openPrizes = db => db.prizes.filter(p => p.qty > given(db, p.id) && wheelFor(db, p.id).can)
const MAX_PEOPLE = 3000

// ---------- ตัวช่วย ----------
const pad = n => String(n).padStart(3, '0')
const mask = p => 'xxx-xxx-' + p.slice(-4)
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
function phoneOf(v) {
  let s = String(v ?? '').replace(/[๐-๙]/g, d => d.charCodeAt(0) - 0xe50).replace(/[\s().-]/g, '')
  s = s.replace(/^(\+66|0066)0?/, '0')
  return /^0\d{8,9}$/.test(s) || /^\+[1-9]\d{7,14}$/.test(s) ? s : null
}
class Bad extends Error { constructor(msg, code = 400) { super(msg); this.code = code } }
const need = (v, msg, code) => { if (!v) throw new Bad(msg, code); return v }
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/


const sign = (db, exp) => exp + '.' + crypto.createHmac('sha256', db.secret + PASSWORD).update(String(exp)).digest('base64url')
const same = (a, b) => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)) }
function isAdmin(db, req) {
  const c = /(?:^|;\s*)ld_admin=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1]
  const exp = +(c || '').split('.')[0]
  return !!PASSWORD && !!c && exp > Date.now() && same(c, sign(db, exp))
}
const guestOf = (db, t) => need(t && db.people.find(p => p.token === t), 'ไม่พบบัตร', 404)

// คืนคนใหม่ หรือคนเดิมถ้าเบอร์ซ้ำ
function addPerson(db, b) {
  const name = need(text(b.name, 60), 'กรุณาใส่ชื่อ')
  const phone = need(phoneOf(b.phone), 'เบอร์โทรไม่ถูกต้อง กรุณาตรวจอีกครั้ง')
  const old = db.people.find(p => p.phone === phone)
  if (old) return { old, name }
  need(db.people.length < MAX_PEOPLE, 'ผู้ลงทะเบียนเต็มแล้ว')
  const p = { id: rand(9), no: ++db.seq, name, phone, token: rand(18), level: 0, active: true }
  db.people.push(p)
  return { p }
}

function award(db, prize, people, drawId, stages) {
  const at = Date.now(), spin = spinMs(people.length)
  promote(db, people)
  const wins = people.map((p, i) => {
    return { id: rand(9), drawId, prizeId: prize.id, prizeName: prize.name, pid: p.id, no: p.no, name: p.name, phone: p.phone, status: 'won', at, revealAt: Math.round(at + spin * (i + 1)) }
  })
  db.wins.push(...wins)
  db.busyUntil = wins.at(-1).revealAt
  db.winV++
  db.draw = { id: rand(6), prizeId: prize.id, prize: prize.name, at, spin, stages, wins: wins.map(w => w.id), winners: wins.map(w => ({ no: w.no, name: w.name, phone: mask(w.phone) })) }
  return wins
}

// แจ้งเตือนแม้ปิดจอ ส่งทีละคนเมื่อวงล้อหยุดที่ชื่อเขา
async function pushAll(wins) {
  let db = await load()
  webpush.setVapidDetails(env.CONTACT || 'mailto:admin@example.com', db.vapid.publicKey, db.vapid.privateKey)
  const subs = await redis('MGET', ...wins.map(w => 'ld:sub:' + w.pid))
  await Promise.all(wins.map(async (w, i) => {
    if (!subs[i]) return
    await new Promise(r => setTimeout(r, Math.max(0, w.revealAt - Date.now())))
    db = await load()
    const p = db.people.find(x => x.id === w.pid), live = db.wins.some(x => x.id === w.id && x.status !== 'void')
    if (!p || !live) return
    await Promise.all(JSON.parse(subs[i]).map(s => webpush.sendNotification(s, JSON.stringify({ title: 'ยินดีด้วย! คุณได้รับรางวัล', body: `${w.prizeName} — หมายเลข ${pad(w.no)} มารับที่เวทีได้เลย`, url: '/?t=' + p.token }), { TTL: 3600, urgency: 'high', timeout: 8000 })
      .catch(e => console.error('push:', e.statusCode || e.message))))
  }))
}

const revealed = db => db.wins.filter(w => db.draw?.wins?.includes(w.id) && w.revealAt <= Date.now())

// ---------- แขก ----------
const guestApi = {
  'GET info': async () => { const db = await load(); return { title: db.title, open: db.open, vapid: db.vapid.publicKey } },
  // เบามากและ CDN ช่วยแคช มือถือทุกเครื่องถามที่นี่ แล้วค่อยอ่านบัตรเมื่อมีการเปลี่ยนแปลง
  // r = หมายเลขที่วงล้อหยุดแล้วในการสุ่มที่กำลังหมุนอยู่
  'GET pulse': async () => {
    const db = await load(), wait = Math.max(0, db.busyUntil - Date.now())
    const fresh = Date.now() - db.busyUntil < 8000 // คงไว้อีก 8 วินาที ให้คนสุดท้ายได้รับการเตือนทันกัน
    return json({ v: db.winV, wait, r: fresh ? revealed(db).map(w => w.no) : [] }, 200, { 'cache-control': `public, max-age=0, s-maxage=${fresh ? 1 : 2}` })
  },
  'POST register': async b => update(db => {
    const phone = phoneOf(b.phone), known = phone && db.people.some(p => p.phone === phone)
    need(db.open || known, 'ปิดรับลงทะเบียนแล้ว', 403)
    const { p, old, name } = addPerson(db, b)
    if (p) return { token: p.token }
    // เบอร์เดิม + ชื่อเดิม = เปิดบัตรเดิมบนเครื่องใหม่
    need(old.name.toLowerCase() === name.toLowerCase(), 'เบอร์นี้ลงทะเบียนแล้วด้วยชื่ออื่น ใส่ชื่อเดิมเพื่อเปิดบัตร หรือแจ้งเจ้าหน้าที่', 409)
    return { token: old.token }
  }),
  'GET me': async (b, req) => {
    const db = await load(), p = guestOf(db, req.headers.get('x-token'))
    return {
      title: db.title, no: p.no, name: p.name,
      wins: db.wins.filter(w => w.pid === p.id && w.status !== 'void' && w.revealAt <= Date.now()).map(w => ({ id: w.id, prize: w.prizeName, claimed: w.status === 'claimed' })),
    }
  },
  'POST subscribe': async (b, req) => {
    const p = guestOf(await load(), req.headers.get('x-token')), s = b.sub; let u
    try { u = new URL(s.endpoint) } catch { throw new Bad('ข้อมูลไม่ถูกต้อง') }
    need(u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string', 'เบราว์เซอร์นี้ไม่รองรับ')
    const key = 'ld:sub:' + p.id, old = JSON.parse(await redis('GET', key) || '[]')
    await redis('SET', key, JSON.stringify([...old.filter(x => x.endpoint !== s.endpoint), { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }].slice(-3)), 'EX', '2592000')
    return {}
  },
}

// ---------- ผู้จัดงาน (POST ทุกตัวทำงานใน update จึงไม่ชนกัน) ----------
const prizeOf = (db, id) => need(db.prizes.find(p => p.id === id), 'ไม่พบของรางวัลนี้', 404)
const personOf = (db, id) => need(db.people.find(p => p.id === id), 'ไม่พบผู้ร่วมงานนี้', 404)
const winOf = (db, id) => need(db.wins.find(w => w.id === id), 'ไม่พบรายการนี้', 404)
const idle = db => need(Date.now() >= db.busyUntil && !picking(db), 'กำลังสุ่มอยู่ รอสักครู่', 409)
const qtyOf = v => { const n = Number(v); need(Number.isInteger(n) && n >= 1 && n <= 9999, 'จำนวนต้องเป็น 1 ขึ้นไป'); return n }

const adminApi = {
  'GET state': db => {
    const lv = levels(db), m = minLevel(db, lv), a = active(db), has = holders(db)
    return {
      title: db.title, open: db.open, busy: Date.now() < db.busyUntil || picking(db) > 0,
      round: m + 1, eligible: a.filter(p => lv.get(p.id) === m).length, activeCount: a.length, waiting: a.filter(p => !has.has(p.id)).length,
      prizes: db.prizes.map(p => ({ ...p, given: given(db, p.id) })),
      people: db.people.map(p => ({ id: p.id, no: p.no, name: p.name, phone: p.phone, active: p.active, eligible: p.active && lv.get(p.id) === m })),
      wins: db.wins.filter(w => w.revealAt <= Date.now()).map(({ id, prizeName, pid, no, name, phone, status }) => ({ id, prizeName, pid, no, name, phone, status })),
    }
  },
  'POST settings': (db, b) => {
    if ('title' in b) db.title = need(text(b.title, 80), 'กรุณาใส่ชื่องาน')
    if ('open' in b) db.open = !!b.open
  },
  'POST prize': (db, b) => {
    const name = need(text(b.name, 80), 'กรุณาใส่ชื่อของรางวัล'), qty = qtyOf(b.qty)
    if (b.id) {
      const p = prizeOf(db, b.id), g = given(db, p.id)
      need(qty >= g, `แจกไปแล้ว ${g} รางวัล ลดต่ำกว่านี้ไม่ได้`)
      Object.assign(p, { name, qty })
      for (const w of db.wins) if (w.prizeId === p.id) w.prizeName = name
      db.winV++
    } else db.prizes.push({ id: rand(9), name, qty })
  },
  'POST prize/delete': (db, b) => { idle(db); const p = prizeOf(db, b.id); db.prizes = db.prizes.filter(x => x !== p) },
  'POST spin': db => { // หมุนวงล้อเลือกของรางวัล ทุกชนิดที่ยังแจกได้มีโอกาสเท่ากัน
    idle(db); need(active(db).length, 'ยังไม่มีผู้ลงทะเบียน')
    const list = openPrizes(db); need(list.length, 'ไม่มีของรางวัลที่แจกได้แล้ว')
    db.pick = { id: rand(6), at: Date.now(), prizeId: list[crypto.randomInt(list.length)].id, list: list.map(p => [p.id, p.name]) }
  },
  'POST draw': (db, b) => {
    idle(db)
    const p = prizeOf(db, b.id), n = qtyOf(b.n)
    need(n <= p.qty - given(db, p.id), 'ของรางวัลเหลือไม่พอ')
    need(active(db).length, 'ยังไม่มีผู้ลงทะเบียน')
    const had = winnersOf(db, p.id), { can, list } = wheelFor(db, p.id)
    need(can, 'ทุกคนได้รางวัลนี้ครบแล้ว')
    // จับได้ไม่เกินคนในรอบนี้ จึงไม่มีใครได้ชิ้นถัดไปปนกับคนที่ยังรอชิ้นแรก
    need(n <= list.length, `รอบนี้เหลือคนมีสิทธิ์ ${list.length} คน จับได้ไม่เกินนี้`)
    const stages = []
    return award(db, p, pick(db, n, had, stages), rand(9), stages)
  },
  'POST person': (db, b) => { const { old } = addPerson(db, b); need(!old, 'เบอร์นี้ลงทะเบียนแล้ว', 409) },
  'POST person/active': (db, b) => {
    idle(db); const p = personOf(db, b.id)
    if (b.active && !p.active && holders(db).has(p.id)) p.level = Math.max(p.level, minLevel(db))
    p.active = !!b.active
  },
  'POST person/delete': (db, b) => { idle(db); const p = personOf(db, b.id); db.people = db.people.filter(x => x !== p); db.winV++ },
  'POST win/claim': (db, b) => { const w = winOf(db, b.id); need(w.status !== 'void', 'รายการนี้ถูกยกเลิกแล้ว'); w.status = b.claimed ? 'claimed' : 'won'; db.winV++ },
  'POST win/reroll': (db, b) => {
    idle(db)
    const w = winOf(db, b.id); need(w.status === 'won', 'รายการนี้สุ่มใหม่ไม่ได้')
    const prize = prizeOf(db, w.prizeId)
    const inDraw = new Set([...winnersOf(db, prize.id), ...db.wins.filter(x => x.drawId === w.drawId).map(x => x.pid)])
    const stages = [], next = pick(db, 1, inDraw, stages)
    need(next.length, 'ไม่มีผู้ร่วมงานคนอื่นให้สุ่มแทน')
    w.status = 'void'
    const p = db.people.find(x => x.id === w.pid)
    if (p) { p.level = Math.max(0, p.level - 1); p.active = false }
    return award(db, prize, next, w.drawId, stages)
  },
  'POST reset': (db, b) => {
    idle(db)
    db.wins = []
    if (b.people) { db.people = []; db.seq = 0 } else for (const p of db.people) { p.level = 0; p.active = true }
    db.winV++; db.draw = null; db.pick = null
  },
}


function csv(db) {
  const q = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"' }
  const st = { won: 'ยังไม่รับ', claimed: 'รับแล้ว', void: 'ไม่มารับ (สุ่มใหม่)' }
  return '\ufeff' + [['ของรางวัล', 'หมายเลข', 'ชื่อ', 'โทรศัพท์', 'สถานะ', 'เวลา'],
    ...db.wins.map(w => [w.prizeName, pad(w.no), w.name, w.phone, st[w.status], new Date(w.at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })])]
    .map(r => r.map(q).join(',')).join('\r\n')
}


// ---------- HTTP ----------
const json = (d, code = 200, h = {}) => new Response(JSON.stringify(d ?? {}), { status: code, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } })
async function body(req) {
  need(/^application\/json/.test(req.headers.get('content-type') || ''), 'รูปแบบข้อมูลไม่ถูกต้อง', 415)
  const t = await req.text(); need(t.length < 10000, 'ข้อมูลยาวเกินไป', 413)
  let b; try { b = JSON.parse(t) } catch { throw new Bad('รูปแบบข้อมูลไม่ถูกต้อง') }
  return need(b && typeof b === 'object' && b, 'รูปแบบข้อมูลไม่ถูกต้อง')
}

async function route(req) {
  const url = new URL(req.url, 'http://x')
  const p = (url.searchParams.get('__p') ?? url.pathname.replace(/^\/api\/?/, '').replace(/^\/manifest\.webmanifest$/, 'manifest')).replace(/^\/|\/$/g, '')
  const key = req.method + ' ' + p
  need(ready, 'ยังไม่ได้เชื่อม Redis: Vercel › Storage › Upstash for Redis แล้ว Redeploy', 503)

  if (guestApi[key]) { const r = await guestApi[key](req.method === 'POST' ? await body(req) : {}, req); return r instanceof Response ? r : json(r) }
  const db = await load()

  if (key === 'GET manifest') {
    // iPhone แยกที่เก็บข้อมูลของแอปบนหน้าจอโฮม จึงฝากบัตรไปกับ start_url
    const t = db.people.find(x => x.token === url.searchParams.get('t'))?.token
    return json({ name: db.title, short_name: 'จับสลาก', start_url: t ? '/?t=' + t : '/', display: 'standalone', background_color: '#c8102e', theme_color: '#c8102e', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }] }, 200, { 'content-type': 'application/manifest+json' })
  }
  if (key === 'POST login') {
    need(PASSWORD, 'ยังไม่ได้ตั้ง ADMIN_PASSWORD ใน Vercel › Settings › Environment Variables แล้ว Redeploy', 503)
    const b = await body(req), ip = req.headers.get('x-real-ip') || 'x', fk = 'ld:fail:' + ip
    need(+(await redis('GET', fk) || 0) < 10, 'ลองผิดหลายครั้ง รอ 1 นาที', 429)
    if (!same(b.password ?? '', PASSWORD)) { if (await redis('INCR', fk) === 1) await redis('EXPIRE', fk, '60'); throw new Bad('รหัสผ่านไม่ถูกต้อง', 401) }
    return json({}, 200, { 'set-cookie': `ld_admin=${sign(db, Date.now() + 7 * 864e5)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800${env.VERCEL ? '; Secure' : ''}` })
  }
  need(p.startsWith('admin/'), 'ไม่พบ', 404)
  need(isAdmin(db, req), 'กรุณาเข้าสู่ระบบ', 401)
  const k = req.method + ' ' + p.slice(6)
  if (k === 'GET live') { const wait = Math.max(0, db.busyUntil - Date.now()), spinning = picking(db); return json({ v: db.ver + (wait ? revealed(db).length : 'r') + (spinning ? 's' : ''), pick: db.pick?.id || '', spinning, title: db.title, count: db.people.length, wait, draw: db.draw?.id || '' }) }
  if (k === 'GET ready') { // หน้าเตรียมหมุนของรางวัลหนึ่งชิ้น
    const prizes = db.prizes.map(x => ({ id: x.id, name: x.name, qty: x.qty, left: x.qty - given(db, x.id) }))
    const open = new Set(openPrizes(db).map(x => x.id)), has = holders(db), a = active(db)
    for (const x of prizes) x.open = open.has(x.id)
    const sum = { prizes, people: a.length, waiting: a.filter(x => !has.has(x.id)).length, round: minLevel(db) + 1 }
    const p = prizes.find(x => x.id === url.searchParams.get('id'))
    if (!p) return json(sum)
    const { can, list } = wheelFor(db, p.id)
    return json({ ...sum, prize: p, can, eggs: list.length })
  }
  if (k === 'GET pick') { const d = need(db.pick, 'ยังไม่มีการหมุน', 404); return json({ ...d, spin: PRIZE_MS, elapsed: Date.now() - d.at }) }
  if (k === 'GET wheel') {
    const d = need(db.draw?.stages && db.draw, 'ยังไม่มีการสุ่ม', 404), names = new Map(db.people.map(x => [x.no, x.name]))
    return json({ id: d.id, prizeId: d.prizeId, prize: d.prize, spin: d.spin, elapsed: Date.now() - d.at, winners: d.winners, stages: d.stages.map(s => ({ from: s.from, list: s.nos.map(no => [no, names.get(no) || '']) })) })
  }
  if (k === 'GET csv') return new Response(csv(db), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="winners.csv"', 'cache-control': 'no-store' } })
  if (k === 'GET qr') {
    const base = (env.PUBLIC_URL || (env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : `${env.VERCEL ? 'https' : 'http'}://${req.headers.get('host')}`)).replace(/\/$/, '')
    // openExternalBrowser=1 ทำให้ LINE เปิดในเบราว์เซอร์จริง การแจ้งเตือนจึงทำงานได้
    return json({ url: base, svg: await QRCode.toString(base + '/?openExternalBrowser=1', { type: 'svg', margin: 1, color: { dark: '#2b0610', light: '#ffffff' } }) })
  }
  const fn = need(Object.hasOwn(adminApi, k) && adminApi[k], 'ไม่พบ', 404)
  if (req.method === 'GET') return json(fn(db))
  const b = await body(req)
  const wins = await update(d => fn(d, b))
  if (Array.isArray(wins)) waitUntil(pushAll(wins).catch(e => console.error('push:', e.message)))
  return json({})
}

async function handle(req) {
  try { return await route(req) } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, e.code)
    console.error(e)
    return json({ error: e.message === 'busy' ? 'มีคนใช้พร้อมกันมาก ลองอีกครั้ง' : 'ระบบขัดข้อง ลองอีกครั้ง' }, 500)
  }
}
export const GET = handle
export const POST = handle
