/*
 * "Basis data" demo berbasis localStorage.
 * Website ini belum memiliki server/backend, jadi seluruh data (akun, pesanan, pengajuan jasa,
 * master barang, dll.) disimpan di browser pengguna. Struktur tabel dibuat menyerupai
 * rancangan basis data sehingga mudah dipindahkan ke backend (Laravel/Express/dll.) nantinya.
 */
import { useRef, useSyncExternalStore } from 'react'

export type Category = 'Electrical' | 'Mechanical' | 'Civil' | 'Engineering'
export const CATEGORIES: Category[] = ['Electrical', 'Mechanical', 'Civil', 'Engineering']

export type LegalDoc = { id: string; name: string; number: string; issuer: string; fileName?: string; fileData?: string }
export type Company = {
  name: string; history: string; vision: string; visionSub: string; mission: string[]
  address: string; phone: string; wa: string; email: string; web: string; director: string; founded: string
  legal: LegalDoc[]
}
export type Technician = { id: string; name: string; role: string; field: Category | 'Umum'; competence: string }
export type Certificate = { id: string; title: string; type: string; holder: string; issuer: string; year: string; note: string }
export type Project = { id: string; title: string; category: Category; client: string; location: string; year: string; description: string; photos: string[] }
export type Product = { id: string; sku: string; name: string; category: string; price: number; stock: number; spec: string; description: string; icon: string; photo?: string }
export type SubService = { id: string; category: Category; name: string; estimate: string; description: string }
export type User = {
  id: string; name: string; email: string; phone: string; address: string; password: string
  photo?: string; status: 'Aktif' | 'Suspend'; createdAt: string; failed: number; lockedUntil?: number
}
export type OrderStatus = 'Menunggu Pembayaran' | 'Lunas / Diproses' | 'Dikirim' | 'Selesai' | 'Pengajuan Refund / Komplain' | 'Dana Dikembalikan (Refunded)' | 'Dibatalkan'
export type OrderItem = { productId: string; name: string; sku: string; price: number; qty: number }
export type Order = {
  id: string; invoice: string; userId: string; items: OrderItem[]; shipping: number; total: number
  address: string; recipient: string; phone: string; channel: string; payCode: string
  status: OrderStatus; createdAt: string; expiresAt: string; paidAt?: string; shippedAt?: string
  courier?: string; resi?: string; refundReason?: string; refundProof?: string; receipt?: string
  log: { at: string; text: string }[]
}
export type ConsultStatus = 'Menunggu Peninjauan Administrator' | 'Jadwal Survei Dikonfirmasi' | 'Penyesuaian Jadwal' | 'Survei Disetujui / RAB Diterbitkan' | 'Selesai' | 'Ditolak'
export type Consultation = {
  id: string; code: string; userId: string; category: Category; scale: string; spec: string; location: string
  attachment?: { name: string; size: number }; surveyDate: string; status: ConsultStatus; createdAt: string
  team?: string[]; confirmedDate?: string; rab?: { name: string; data?: string }; rejectReason?: string; adminNote?: string
  log: { at: string; text: string }[]
}
export type Notice = { id: string; userId: string; at: string; text: string; read: boolean }
export type Cart = Record<string, { productId: string; qty: number }[]>

export type DB = {
  version: number
  company: Company; technicians: Technician[]; certificates: Certificate[]; projects: Project[]
  products: Product[]; subServices: SubService[]; users: User[]; orders: Order[]
  consultations: Consultation[]; notices: Notice[]; carts: Cart
  admin: { email: string; password: string; name: string }
  gatewayDown: boolean
}

const KEY = 'kumango-db-v3'
const VERSION = 3
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
const ph = (f: string) => `assets/projects/${f}.jpg`

/* ---------------------------- seed (data company profile) ---------------------------- */
function seed(): DB {
  const now = new Date().toISOString()
  return {
    version: VERSION,
    company: {
      name: 'CV. Kumango Teknik',
      history: 'Kumango Teknik bermula dari sebuah bengkel kecil yang melayani jasa service dan perbaikan genset. Demi mengikuti permintaan pelanggan, Kumango Teknik tumbuh menjadi perusahaan General Contractor yang membidangi Engineering, Electrical, Mechanical dan Civil Work — khususnya service genset, instalasi listrik, HVAC, rewinding elektromotor, civil work, security system serta penyediaan spare part.',
      vision: 'Menjadi perusahaan yang bergerak di bidang engineering, mechanical, electrical dan civil work yang terpercaya dan terdepan di Indonesia.',
      visionSub: 'Memberi pelayanan berkualitas di bidang jasa.',
      mission: [
        'Menjadi mitra yang baik, bertanggung jawab dan terpercaya bagi rekan bisnis.',
        'Berkomitmen memberikan kepuasan pelanggan dengan menjaga kualitas, harga dan waktu pengerjaan.',
        'Menciptakan kondisi terbaik bagi karyawan untuk bertumbuh dan berprestasi.',
        'Meningkatkan keuntungan perusahaan.',
      ],
      address: 'Jl. Ketitiran Blok D24, Kel. Binawidya, Kec. Tampan, Pekanbaru, Riau',
      phone: '0812-7676-467', wa: '628127676467', email: 'cv.kumango.teknik@gmail.com', web: 'kumangoteknik.com',
      director: 'Zalta Arman', founded: '2 Februari 2019',
      legal: [
        { id: 'nib', name: 'Nomor Induk Berusaha (NIB)', number: 'Lihat dokumen OSS', issuer: 'Pemerintah RI — Sistem OSS Berbasis Risiko' },
        { id: 'ahu', name: 'Akta Pendirian & SK Kemenkumham (AHU)', number: 'Akta 2 Februari 2019 · perubahan 2 Oktober 2023', issuer: 'Ditjen AHU Kementerian Hukum dan HAM' },
        { id: 'siup', name: 'SIUP', number: 'Diunggah oleh Administrator', issuer: 'Dinas Penanaman Modal & PTSP' },
        { id: 'npwp', name: 'NPWP Perusahaan', number: 'Diunggah oleh Administrator', issuer: 'Direktorat Jenderal Pajak' },
      ],
    },
    technicians: [
      { id: uid(), name: 'Zalta Arman', role: 'Direktur & Kepala Teknisi', field: 'Umum', competence: 'Memimpin pekerjaan service, overhaul dan rewinding genset sejak 2019.' },
      { id: uid(), name: 'Khairul Saputra', role: 'Teknisi Engine', field: 'Engineering', competence: 'Service & overhaul engine diesel genset.' },
      { id: uid(), name: 'Yuhelma Hendri', role: 'Teknisi Listrik', field: 'Electrical', competence: 'Panel, ATS, grounding & instalasi listrik gedung.' },
      { id: uid(), name: 'Dhano', role: 'Teknisi Generator', field: 'Engineering', competence: 'Rewinding rotor, stator & exciter generator.' },
      { id: uid(), name: 'Yulianda Aiko', role: 'Teknisi AC', field: 'Mechanical', competence: 'Bersertifikat kompetensi BNSP Teknisi AC Residensial.' },
      { id: uid(), name: 'Jonny Septian', role: 'Civil Work', field: 'Civil', competence: 'Renovasi, plafon, atap & plumbing.' },
      { id: uid(), name: 'Saini Hakim', role: 'Civil Work', field: 'Civil', competence: 'Pekerjaan sipil & finishing fasilitas.' },
    ],
    certificates: [
      { id: uid(), title: 'Sertifikat Kompetensi — Teknisi AC Residensial', type: 'Sertifikat Kompetensi (BNSP)', holder: 'Yulianda Aiko', issuer: 'Badan Nasional Sertifikasi Profesi', year: '—', note: 'Termasuk unit kompetensi penerapan K3 di tempat kerja.' },
      { id: uid(), title: 'Sertifikat Pekerjaan — Perbaikan Genset Semi Overhaul Perkins 800 kVA', type: 'Sertifikat / Referensi Pekerjaan', holder: 'CV. Kumango Teknik', issuer: 'PT Graha Pena Jawa Pos — Graha Pena Riau', year: '2020', note: 'Pekerjaan dinyatakan selesai sesuai SPK.' },
      { id: uid(), title: 'Nomor Induk Berusaha', type: 'Perizinan Berusaha', holder: 'CV. Kumango Teknik', issuer: 'Sistem OSS RBA', year: '—', note: 'Perizinan usaha berbasis risiko.' },
    ],
    projects: [
      { id: uid(), title: 'Overhaul genset 750 kVA', category: 'Engineering', client: 'PT Graha Pena Riau', location: 'Pekanbaru', year: '2020', description: 'Overhaul genset termasuk pemeriksaan engine, sistem bahan bakar dan pengujian beban.', photos: [ph('gen-cummins-ht100'), ph('gen-teknisi-engine'), ph('gen-engine-room')] },
      { id: uid(), title: 'Rewinding generator 1 mega', category: 'Engineering', client: 'PT Halliburton', location: 'Duri', year: '—', description: 'Rewinding lilitan generator dan pengujian ulang output.', photos: [ph('gen-rewinding-stator'), ph('gen-controller')] },
      { id: uid(), title: 'Service genset overhaul', category: 'Engineering', client: 'PT EMP Tonga', location: 'Sumatera Utara', year: '—', description: 'Service dan overhaul unit genset di lokasi operasional.', photos: [ph('gen-outdoor-k3'), ph('gen-tim-unit')] },
      { id: uid(), title: 'Rewinding rotor & stator genset', category: 'Engineering', client: 'PT Benvors Sarana Utama', location: 'Riau', year: '—', description: 'Rewinding rotor dan stator genset.', photos: [ph('gen-unit-biru'), ph('gen-filter-oli')] },
      { id: uid(), title: 'Upgrade generator 16 kVA ke 25 kVA', category: 'Engineering', client: 'PT Berkah Energi Patraloka', location: 'Riau', year: '2026', description: 'Peningkatan kapasitas generator sesuai service order.', photos: [ph('gen-ruang-genset'), ph('gen-tim-cat')] },
      { id: uid(), title: 'Revitalisasi jaringan kelistrikan gedung perkuliahan', category: 'Electrical', client: 'UIN Sultan Syarif Kasim Riau', location: 'Pekanbaru', year: '2023', description: 'Pekerjaan fisik revitalisasi jaringan kelistrikan berdasarkan Surat Pesanan.', photos: [ph('el-panel-kubikel'), ph('el-panel-teknisi'), ph('el-panel-wiring')] },
      { id: uid(), title: 'Perbaikan & pemeliharaan gardu induk', category: 'Electrical', client: 'UIN Sultan Syarif Kasim Riau', location: 'Pekanbaru', year: '2023', description: 'Perbaikan dan pemeliharaan gardu induk kampus.', photos: [ph('el-breaker'), ph('el-ruang-panel')] },
      { id: uid(), title: 'Pemasangan arrester penangkal petir', category: 'Electrical', client: 'PT Andritz Pulp & Paper', location: 'Pasir Putih', year: '—', description: 'Pemasangan arrester dan grounding sistem proteksi petir.', photos: [ph('el-panel-modul')] },
      { id: uid(), title: 'Perbaikan ATS', category: 'Electrical', client: 'Universitas Terbuka', location: 'Pekanbaru', year: '—', description: 'Perbaikan Automatic Transfer Switch panel genset.', photos: [ph('el-access-panel')] },
      { id: uid(), title: 'Service barrier gate & LAN surge arrester parkir', category: 'Electrical', client: 'PT Graha Pena Riau', location: 'Pekanbaru', year: '—', description: 'Service barrier gate, grounding dan LAN surge arrester perangkat parkir.', photos: [ph('sec-barrier-gate'), ph('sec-kontroler'), ph('sec-instalasi')] },
      { id: uid(), title: 'Service & perbaikan splitduct Premier Air', category: 'Mechanical', client: 'PT Graha Pena Riau', location: 'Pekanbaru', year: '—', description: 'Service unit splitduct dan jalur pipa HVAC.', photos: [ph('me-hvac-pipa'), ph('me-ac-kelistrikan')] },
      { id: uid(), title: 'Service genset, two post lift & compressor', category: 'Mechanical', client: 'PT Agung Automall', location: 'Ujung Batu & Pasir Pengaraian', year: '—', description: 'Perawatan two post lift, compressor dan genset showroom.', photos: [ph('me-rotary-lift'), ph('me-rotary-lift-2')] },
      { id: uid(), title: 'Perbaikan exhaust fan & sistem tata udara', category: 'Mechanical', client: 'PT Sejahtera Buana Trada', location: 'Riau', year: '—', description: 'Service AC, exhaust fan dan kelistrikan pendukung.', photos: [ph('me-exhaust-fan'), ph('sec-fire-alarm')] },
      { id: uid(), title: 'Perbaikan atap showroom', category: 'Civil', client: 'PT Agung Automall', location: 'Ujung Batu', year: '2023', description: 'Pekerjaan persiapan, rangka atap, plafon, ME dan plumbing berdasarkan SPK.', photos: [ph('cv-showroom'), ph('cv-plafon-1'), ph('cv-plafon-2')] },
      { id: uid(), title: 'Renovasi office', category: 'Civil', client: 'Orico Balimor Finance', location: 'Sudirman City Square, Pekanbaru', year: '—', description: 'Renovasi interior kantor: rangka, partisi dan finishing.', photos: [ph('cv-renovasi-office'), ph('cv-renovasi-rangka'), ph('cv-renovasi-partisi')] },
      { id: uid(), title: 'Pengerjaan plumbing & civil work', category: 'Civil', client: 'UIN Sultan Syarif Kasim Riau', location: 'Pekanbaru', year: '2023', description: 'Pengadaan dan pekerjaan civil work serta plumbing.', photos: [ph('cv-plumbing'), ph('cv-saluran'), ph('cv-waterproofing'), ph('cv-lahan')] },
    ],
    products: [
      { id: uid(), sku: 'KMG-GEN-001', name: 'Charger Battery Genset 12/24V', category: 'Genset', price: 850000, stock: 12, spec: 'Input 220VAC · Output 12/24VDC · otomatis float charge', description: 'Charger aki starter untuk menjaga kesiapan genset standby.', icon: 'battery' },
      { id: uid(), sku: 'KMG-GEN-002', name: 'Filter Oli Genset', category: 'Part Genset', price: 175000, stock: 40, spec: 'Tersedia untuk berbagai merek engine diesel', description: 'Part genset untuk perawatan berkala.', icon: 'gear', photo: ph('gen-filter-oli') },
      { id: uid(), sku: 'KMG-GEN-003', name: 'AVR Generator', category: 'Part Genset', price: 1250000, stock: 6, spec: 'Automatic Voltage Regulator untuk alternator brushless', description: 'Menjaga tegangan output generator tetap stabil.', icon: 'bolt' },
      { id: uid(), sku: 'KMG-ELC-001', name: 'Arrester Penangkal Petir', category: 'Electrical', price: 2400000, stock: 4, spec: 'Elektrostatis · termasuk aksesoris pemasangan', description: 'Proteksi bangunan dan instalasi dari sambaran petir.', icon: 'bolt' },
      { id: uid(), sku: 'KMG-ELC-002', name: 'LAN Surge Arrester', category: 'Electrical', price: 650000, stock: 0, spec: 'Proteksi lonjakan tegangan jalur data RJ45', description: 'Melindungi perangkat jaringan & parkir dari surge.', icon: 'bolt' },
      { id: uid(), sku: 'KMG-SEC-001', name: 'Palang Parkir Otomatis', category: 'Security', price: 9500000, stock: 2, spec: 'Barrier gate 3–4,5 m · remote & loop detector', description: 'Barrier gate untuk area parkir gedung/perkantoran.', icon: 'gate', photo: ph('sec-barrier-gate') },
      { id: uid(), sku: 'KMG-SEC-002', name: 'Mesin Fingerprint & Door Access', category: 'Security', price: 1850000, stock: 8, spec: 'Sidik jari + kartu · integrasi kunci pintu', description: 'Akses pintu otomatis dan absensi sidik jari.', icon: 'gate' },
      { id: uid(), sku: 'KMG-SEC-003', name: 'Paket CCTV 4 Kamera + DVR', category: 'Security', price: 4200000, stock: 5, spec: '4 kamera 2MP · DVR 4 channel · HDD 1TB', description: 'Kamera CCTV, perekam DVR/NVR beserta aksesorisnya.', icon: 'camera' },
    ],
    subServices: [
      { id: uid(), category: 'Engineering', name: 'Service & overhaul genset', estimate: 'Survei 1 hari · pengerjaan 2–7 hari', description: 'Perawatan berkala hingga overhaul engine diesel.' },
      { id: uid(), category: 'Engineering', name: 'Rewinding generator (rotor, stator, exciter)', estimate: '5–14 hari kerja', description: 'Penggulungan ulang lilitan generator & pengujian.' },
      { id: uid(), category: 'Electrical', name: 'Panel, ATS, AVR, kubikel & kapasitor bank', estimate: 'Sesuai hasil survei', description: 'Instalasi dan perbaikan panel distribusi.' },
      { id: uid(), category: 'Electrical', name: 'Grounding & arrester penangkal petir', estimate: '1–3 hari', description: 'Sistem pentanahan & proteksi petir.' },
      { id: uid(), category: 'Electrical', name: 'Security system: fire alarm, hydrant, CCTV', estimate: 'Sesuai hasil survei', description: 'Fire alarm, hydrant, sprinkler, gas detector, CCTV.' },
      { id: uid(), category: 'Mechanical', name: 'HVAC: chiller, cold storage, AHU, FCU, splitduct', estimate: 'Sesuai hasil survei', description: 'Perawatan dan perbaikan sistem tata udara.' },
      { id: uid(), category: 'Mechanical', name: 'Compressor, two post lift & rewinding elektromotor', estimate: '1–7 hari', description: 'Peralatan mekanikal pendukung operasional.' },
      { id: uid(), category: 'Civil', name: 'Renovasi kantor & showroom', estimate: 'Sesuai RAB', description: 'Rangka, partisi, plafon dan finishing interior.' },
      { id: uid(), category: 'Civil', name: 'Atap, plumbing & waterproofing', estimate: 'Sesuai RAB', description: 'Perbaikan atap, saluran dan kebocoran.' },
    ],
    users: [{ id: 'demo-user', name: 'Budi Pelanggan', email: 'pembeli@demo.id', phone: '081234567890', address: 'Jl. Sudirman No. 10, Pekanbaru', password: 'Demo1234', status: 'Aktif', createdAt: now, failed: 0 }],
    orders: [], consultations: [], notices: [], carts: {},
    admin: { email: 'admin@kumangoteknik.com', password: 'Admin2026', name: 'Administrator' },
    gatewayDown: false,
  }
}

/* ---------------------------- store + XAMPP MySQL API ---------------------------- */
const API_BASE =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  window.location.port !== '' &&
  window.location.port !== '80'
    ? 'http://localhost/kumango-teknik/api'
    : `${import.meta.env.BASE_URL}api`

let state: DB = load()
const listeners = new Set<() => void>()

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const d = JSON.parse(raw) as DB; if (d.version === VERSION && d.admin?.email && Array.isArray(d.products)) return d }
  } catch { /* abaikan */ }
  return seed()
}
export let storageError = ''
function syncToMySQL(payload: DB) {
  fetch(`${API_BASE}/state.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => { /* fallback ke localStorage jika Apache offline */ })
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageError = '' }
  catch { storageError = 'Penyimpanan lokal browser penuh.' }
  syncToMySQL(state)
}
// Rehidrasi data dari MySQL XAMPP saat aplikasi dimuat
if (typeof window !== 'undefined') {
  fetch(`${API_BASE}/state.php`)
    .then(r => r.json())
    .then((remote: DB & { seeded?: boolean }) => {
      if (remote && remote.version === VERSION && Array.isArray(remote.products)) {
        state = remote
        try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* */ }
        listeners.forEach(l => l())
      } else if (remote && remote.seeded === false) {
        // Seed awal otomatis ke database MySQL saat baru di-import
        syncToMySQL(state)
      }
    })
    .catch(() => { /* gunakan cache lokal jika API belum aktif */ })
}
export function getDB() { return state }
export function update(fn: (d: DB) => void) {
  const next: DB = structuredClone(state)
  fn(next)
  state = next
  persist()
  listeners.forEach(l => l())
}
export function resetDB() { state = seed(); persist(); listeners.forEach(l => l()) }
function shallowEqual(a: unknown, b: unknown) {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const ka = Object.keys(a), kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every(k => Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
/** Selector boleh mengembalikan objek/array baru; hasil di-cache dengan perbandingan dangkal agar tidak render berulang. */
export function useDB<T>(sel: (d: DB) => T): T {
  const ref = useRef<{ v: T } | null>(null)
  return useSyncExternalStore(subscribe, () => {
    const v = sel(state)
    if (ref.current && shallowEqual(ref.current.v, v)) return ref.current.v
    ref.current = { v }
    return v
  })
}
window.addEventListener('storage', e => { if (e.key === KEY) { state = load(); listeners.forEach(l => l()) } })

/* ---------------------------- helpers ---------------------------- */
export const rupiah = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID')
export const fmtDate = (s?: string, time = false) => s ? new Date(s).toLocaleString('id-ID', time ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—'
export const BASE = import.meta.env.BASE_URL
export const media = (p?: string) => !p ? '' : p.startsWith('data:') ? p : BASE + p
export const SHIPPING = 50000

export function notify(d: DB, userId: string, text: string) {
  d.notices.unshift({ id: uid(), userId, at: new Date().toISOString(), text, read: false })
}

export function nextInvoice(d: DB) {
  const t = new Date(); const ymd = `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}`
  const n = d.orders.filter(o => o.invoice.includes(ymd)).length + 1
  return `INV-${ymd}-${String(n).padStart(3, '0')}`
}

/** Stok yang sedang "dikunci" oleh invoice Menunggu Pembayaran tidak dihitung tersedia. */
export function available(d: DB, productId: string) {
  const p = d.products.find(x => x.id === productId)
  return p ? p.stock : 0
}

/** UC-09 EF-1 / Rule: invoice lewat 24 jam otomatis dibatalkan & stok dirilis. */
export function expireOrders() {
  const now = Date.now()
  if (!state.orders.some(o => o.status === 'Menunggu Pembayaran' && new Date(o.expiresAt).getTime() < now)) return
  update(d => {
    d.orders.forEach(o => {
      if (o.status === 'Menunggu Pembayaran' && new Date(o.expiresAt).getTime() < now) {
        o.status = 'Dibatalkan'
        o.log.push({ at: new Date().toISOString(), text: 'Batas waktu pembayaran 24 jam habis — pesanan dibatalkan otomatis, stok dirilis.' })
        o.items.forEach(it => { const p = d.products.find(x => x.id === it.productId); if (p) p.stock += it.qty })
        notify(d, o.userId, `Pesanan ${o.invoice} dibatalkan karena batas waktu pembayaran habis.`)
      }
    })
  })
}

/* ---------------------------- file helpers (Auto-upload ke folder uploads/ XAMPP) ---------------------------- */
async function uploadDataUrlToServer(dataUrl: string, filename: string, folder: string): Promise<string> {
  try {
    const res = await fetch(`${API_BASE}/upload.php`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, filename, folder }),
    })
    const json = await res.json()
    if (json && json.ok && typeof json.path === 'string') return json.path
  } catch { /* fallback ke dataUrl */ }
  return dataUrl
}
export async function readAsDataURL(f: File, folder = 'legalitas') {
  const dataUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = rej
    r.readAsDataURL(f)
  })
  return uploadDataUrlToServer(dataUrl, f.name, folder)
}
/** Perkecil foto lalu unggah ke server XAMPP (uploads/) dengan fallback Data URL. */
export async function compressImage(f: File, max = 1000, q = .78, folder = 'portofolio') {
  const rawUrl = await new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = rej
    r.readAsDataURL(f)
  })
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = rawUrl })
  const s = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const compressed = c.toDataURL('image/jpeg', q)
  return uploadDataUrlToServer(compressed, f.name || 'image.jpg', folder)
}
export const isPDF = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
