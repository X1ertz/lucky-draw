// กติกาการสุ่ม
// level = จำนวนรอบที่คนนั้นได้รางวัลไปแล้ว คนที่ level ต่ำสุดเท่านั้นที่มีสิทธิ์
// เมื่อทุกคนได้ครบ ทุกคนจะ level เท่ากัน = เริ่มรอบใหม่โดยอัตโนมัติ
import crypto from 'node:crypto'

export const active = db => db.people.filter(p => p.active)
export const minLevel = db => { const m = active(db).reduce((m, p) => Math.min(m, p.level), Infinity); return m === Infinity ? 0 : m }
export const given = (db, id) => db.wins.filter(w => w.prizeId === id && w.status !== 'void').length

// stages = ชุดคนบนวงล้อ เปลี่ยนชุดเมื่อคนในรอบหมดแล้วขึ้นรอบใหม่ (from = เริ่มใช้ที่รางวัลลำดับไหน)
// 1 คนได้รางวัลแต่ละชนิดได้ครั้งเดียว แม้ขึ้นรอบใหม่แล้ว
export const winnersOf = (db, prizeId) => new Set(db.wins.filter(w => w.prizeId === prizeId && w.status !== 'void').map(w => w.pid))
// คนที่จะอยู่บนวงล้อของรางวัลนี้ตอนเริ่มหมุน
export function wheelFor(db, prizeId) {
  const had = winnersOf(db, prizeId), can = active(db).filter(p => !had.has(p.id))
  const low = can.reduce((m, p) => Math.min(m, p.level), Infinity)
  return { can: can.length, list: can.filter(p => p.level === low) }
}

export function pick(db, n, exclude = new Set(), stages = []) {
  const out = []
  let pool = active(db).filter(p => !exclude.has(p.id))
  while (out.length < n && pool.length) {
    const low = pool.reduce((m, p) => Math.min(m, p.level), Infinity)
    const group = pool.filter(p => p.level === low)
    stages.push({ from: out.length, nos: group.map(p => p.no) })
    while (out.length < n && group.length) out.push(group.splice(crypto.randomInt(group.length), 1)[0])
    const taken = new Set(out)
    pool = pool.filter(p => !taken.has(p))
  }
  return out
}
