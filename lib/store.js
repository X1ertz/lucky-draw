// เก็บข้อมูลใน Redis ผ่าน REST (Upstash for Redis จาก Vercel Marketplace)
// ทุกการแก้ไขใช้ compare-and-set: ถ้ามีคนเขียนแทรก จะอ่านใหม่แล้วทำซ้ำ จึงไม่มีผลสุ่มหรือชื่อหาย
import crypto from 'node:crypto'
import * as webpush from 'web-push'

const env = process.env
const URL_ = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || env[Object.keys(env).find(k => k.endsWith('KV_REST_API_URL'))]
const TOKEN = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || env[Object.keys(env).find(k => k.endsWith('KV_REST_API_TOKEN'))]
export const ready = !!(URL_ && TOKEN)
export const rand = (n = 24) => crypto.randomBytes(n).toString('base64url')

export async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(8000) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok || d.error) throw Error('redis: ' + (d.error || r.status))
  return d.result
}

const VER = 'ld:ver', DB = 'ld:db'
const CAS = `if (redis.call('GET', KEYS[1]) or '') == ARGV[1] then redis.call('SET', KEYS[2], ARGV[3]) redis.call('SET', KEYS[1], ARGV[2]) return 1 end return 0`
const cas = (from, db) => redis('EVAL', CAS, '2', VER, DB, from, db.ver, JSON.stringify(db))

let cache // ใช้ซ้ำในอินสแตนซ์เดียวกันเมื่อเวอร์ชันยังไม่เปลี่ยน
export async function load() {
  const ver = await redis('GET', VER)
  if (ver && cache?.ver === ver) return cache
  if (!ver) {
    const db = { ver: rand(9), title: 'งานจับสลากของรางวัล', open: true, seq: 0, people: [], prizes: [], wins: [], winV: 1, busyUntil: 0, draw: null, secret: rand(), vapid: webpush.generateVAPIDKeys() }
    if (await cas('', db)) return cache = db
  }
  return cache = JSON.parse(await redis('GET', DB))
}

let queue = Promise.resolve()
export function update(fn) {
  const run = queue.then(async () => {
    for (let i = 0; i < 40; i++) {
      const base = await load(), db = structuredClone(base)
      const out = fn(db)
      db.ver = rand(9)
      if (await cas(base.ver, db)) { cache = db; return out }
      await new Promise(r => setTimeout(r, Math.random() * Math.min(400, 30 * (i + 1))))
    }
    throw Error('busy')
  })
  queue = run.catch(() => {})
  return run
}
