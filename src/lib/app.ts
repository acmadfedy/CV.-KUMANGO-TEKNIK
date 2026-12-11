import { useSyncExternalStore } from 'react'
import { getDB, update, useDB } from './db'

/* ---------------------------- router (hash) ---------------------------- */
const sub = (cb: () => void) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb) }
export function useRoute() {
  const hash = useSyncExternalStore(sub, () => window.location.hash || '#/')
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  return { path: path || '/', parts: (path || '/').split('/').filter(Boolean), query: new URLSearchParams(query) }
}
export const go = (to: string) => { window.location.hash = to; window.scrollTo({ top: 0 }) }

/* ---------------------------- sesi ---------------------------- */
const SKEY = 'kumango-session'
const IDLE = 2 * 60 * 60 * 1000 // UC-06: sesi berakhir setelah 2 jam tanpa aktivitas
type Session = { role: 'user' | 'admin'; id: string; last: number } | null
let session: Session = readSession()
const sl = new Set<() => void>()
function readSession(): Session {
  try { const s = JSON.parse(sessionStorage.getItem(SKEY) || localStorage.getItem(SKEY) || 'null') as Session; if (s && Date.now() - s.last < IDLE) return s } catch { /* */ }
  return null
}
function save(s: Session) { session = s; try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY) } catch { /* */ } sl.forEach(l => l()) }
export function useSession() { return useSyncExternalStore(cb => { sl.add(cb); return () => sl.delete(cb) }, () => session) }
export function useCurrentUser() {
  const s = useSession()
  const id = s && s.role === 'user' ? s.id : ''
  return useDB(d => (id ? d.users.find(u => u.id === id) || null : null))
}
export function touch() {
  if (!session) return
  if (Date.now() - session.last > IDLE) { save(null); return }
  session = { ...session, last: Date.now() }
  try { localStorage.setItem(SKEY, JSON.stringify(session)) } catch { /* */ }
}
export function logout() { save(null) }

export type LoginResult = { ok: true } | { ok: false; msg: string }
export function loginUser(email: string, password: string): LoginResult {
  const d = getDB(); const u = d.users.find(x => x.email.toLowerCase() === email.trim().toLowerCase())
  if (!u) return { ok: false, msg: 'Kredensial salah. Email belum terdaftar — silakan daftar terlebih dahulu.' }
  if (u.status === 'Suspend') return { ok: false, msg: 'Akun Anda dibekukan (suspend) oleh Administrator.' }
  if (u.lockedUntil && u.lockedUntil > Date.now()) return { ok: false, msg: `Akun dikunci sementara karena 5 kali gagal login. Coba lagi dalam ${Math.ceil((u.lockedUntil - Date.now()) / 60000)} menit.` }
  if (u.password !== password) {
    let msg = 'Kredensial salah.'
    update(db => {
      const x = db.users.find(y => y.id === u.id)!; x.failed = (x.failed || 0) + 1
      if (x.failed >= 5) { x.lockedUntil = Date.now() + 15 * 60 * 1000; x.failed = 0; msg = 'Kredensial salah. Akun dikunci otomatis selama 15 menit.' }
      else msg = `Kredensial salah. Sisa percobaan: ${5 - x.failed}.`
    })
    return { ok: false, msg }
  }
  update(db => { const x = db.users.find(y => y.id === u.id)!; x.failed = 0; x.lockedUntil = undefined })
  save({ role: 'user', id: u.id, last: Date.now() })
  return { ok: true }
}
export function loginAdmin(email: string, password: string): LoginResult {
  const a = getDB().admin || { email: 'admin@kumangoteknik.com', password: 'Admin2026', name: 'Administrator' }
  const id = email.trim().toLowerCase()
  // Boleh memakai username "admin" atau email administrator
  const idOk = id === 'admin' || id === a.email.toLowerCase()
  if (!idOk || password.trim() !== a.password) return { ok: false, msg: 'Akses Ditolak. Username/email atau kata sandi administrator salah.' }
  save({ role: 'admin', id: 'admin', last: Date.now() })
  return { ok: true }
}

/* ---------------------------- validasi ---------------------------- */
export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim())
export const validPhone = (s: string) => /^(\+62|62|0)8[0-9]{7,12}$/.test(s.replace(/[\s-]/g, ''))
export const strongPassword = (s: string) => s.length >= 8 && /[A-Za-z]/.test(s) && /[0-9]/.test(s)

/* ---------------------------- PDF sederhana (tanpa dependency) ---------------------------- */
/** Membuat PDF teks satu halaman dengan watermark diagonal "CV. KUMANGO TEKNIK". */
export function makePDF(title: string, lines: string[], watermark = 'CV. KUMANGO TEKNIK') {
  const esc = (s: string) => s.replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7E]/g, c => ({ '—': '-', '–': '-', '·': '-', '•': '-' } as Record<string, string>)[c] ?? '?')
  let y = 760
  const body: string[] = []
  body.push('q 0.88 0.9 0.93 rg BT /F2 46 Tf 0.7071 0.7071 -0.7071 0.7071 120 230 Tm (' + esc(watermark) + ') Tj ET Q')
  body.push('q 0.89 0.13 0.21 rg 50 800 495 3 re f Q')
  body.push(`BT /F2 13 Tf 50 812 Td (${esc('CV. KUMANGO TEKNIK')}) Tj ET`)
  body.push(`BT /F2 16 Tf 50 ${y} Td (${esc(title)}) Tj ET`); y -= 30
  for (const l of lines) {
    const words = l.split(' '); let cur = ''
    const flush = () => { body.push(`BT /F1 10.5 Tf 50 ${y} Td (${esc(cur)}) Tj ET`); y -= 16; cur = '' }
    for (const w of words) { if ((cur + ' ' + w).length > 92) flush(); cur = cur ? cur + ' ' + w : w }
    flush(); if (y < 60) break
  }
  body.push(`BT /F1 8 Tf 50 40 Td (${esc('Dokumen diunduh dari website resmi CV. Kumango Teknik - ' + new Date().toLocaleString('id-ID'))}) Tj ET`)
  const stream = body.join('\n')
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n'; const offs: number[] = []
  objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const x = pdf.length
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`
  return new Blob([pdf], { type: 'application/pdf' })
}
export function download(blob: Blob | string, name: string) {
  const a = document.createElement('a')
  a.href = typeof blob === 'string' ? blob : URL.createObjectURL(blob)
  a.download = name; document.body.appendChild(a); a.click(); a.remove()
  if (typeof blob !== 'string') setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
