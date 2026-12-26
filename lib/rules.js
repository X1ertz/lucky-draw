// กติกาการสุ่ม
// ทุกคนต้องได้ของอย่างน้อยคนละ 1 ชิ้นก่อน จึงจะมีใครได้ชิ้นที่ 2
// ระดับ = จำนวนรอบที่ได้ไปแล้ว คนระดับต่ำสุดเท่านั้นที่มีสิทธิ์ คนที่ยังไม่มีของในมือเป็น 0 เสมอ (รวมคนมาสาย)
// เมื่อทุกคนได้ครบ ทุกคนจะระดับเท่ากัน = เริ่มรอบใหม่โดยอัตโนมัติ
import crypto from 'node:crypto'

export const active = db => db.people.filter(p => p.active)
export const holders = db => new Set(db.wins.filter(w => w.status !== 'void').map(w => w.pid))
export function levels(db) { const has = holders(db); return new Map(db.people.map(p => [p.id, has.has(p.id) ? Math.max(1, p.level) : 0])) }
const lowest = (list, lv) => list.reduce((m, p) => Math.min(m, lv.get(p.id)), Infinity)
export const minLevel = (db, lv = levels(db)) => { const m = lowest(active(db), lv); return m === Infinity ? 0 : m }
// ได้ของแล้วขยับ 1 รอบ คนมาสายที่ได้ชิ้นแรกแล้วจะขึ้นมาอยู่รอบเดียวกับคนอื่น
export function promote(db, people) {
  const lv = levels(db), all = active(db)
  for (const p of people) { p.level = Math.max(lv.get(p.id) + 1, all.length > 1 ? lowest(all.filter(x => x !== p), lv) : 0); lv.set(p.id, p.level) }
}
export const given = (db, id) => db.wins.filter(w => w.prizeId === id && w.status !== 'void').length

// stages = ชุดคนบนวงล้อ เปลี่ยนชุดเมื่อคนในรอบหมดแล้วขึ้นรอบใหม่ (from = เริ่มใช้ที่รางวัลลำดับไหน)
// 1 คนได้รางวัลแต่ละชนิดได้ครั้งเดียว แม้ขึ้นรอบใหม่แล้ว
export const winnersOf = (db, prizeId) => new Set(db.wins.filter(w => w.prizeId === prizeId && w.status !== 'void').map(w => w.pid))
// คนที่จะอยู่บนวงล้อของรางวัลนี้ตอนเริ่มหมุน
export function wheelFor(db, prizeId) {
  const had = winnersOf(db, prizeId), can = active(db).filter(p => !had.has(p.id))
  const lv = levels(db), low = lowest(can, lv)
  return { can: can.length, list: can.filter(p => lv.get(p.id) === low) }
}

export function pick(db, n, exclude = new Set(), stages = []) {
  const out = [], lv = levels(db)
  let pool = active(db).filter(p => !exclude.has(p.id))
  while (out.length < n && pool.length) {
    const low = lowest(pool, lv), group = pool.filter(p => lv.get(p.id) === low)
    stages.push({ from: out.length, nos: group.map(p => p.no) })
    while (out.length < n && group.length) out.push(group.splice(crypto.randomInt(group.length), 1)[0])
    const taken = new Set(out)
    pool = pool.filter(p => !taken.has(p))
  }
  return out
}
