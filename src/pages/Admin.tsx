import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  useDB, update, getDB, uid, rupiah, fmtDate, media, notify, CATEGORIES, compressImage, readAsDataURL, isPDF, resetDB, BASE, storageError,
  type Category, type Project, type Product, type SubService, type Order, type Consultation, type DB,
} from '../lib/db'
import { useRoute, useSession, loginAdmin, logout, go } from '../lib/app'
import { Alert, Field, Badge, Empty, Modal } from '../components/ui'

const MENU: [string, string][] = [
  ['', 'Dashboard'], ['profil', 'Profil & Legalitas'], ['portofolio', 'Portofolio Proyek'], ['barang', 'Master Data Barang'],
  ['jasa', 'Master Data Jasa'], ['pelanggan', 'Data Pelanggan'], ['pesanan', 'Pesanan & Pengiriman'], ['konsultasi', 'Pengajuan Konsultasi'], ['laporan', 'Laporan'],
]

/* ================= UC-12 Login Panel Administrator ================= */
function AdminLogin() {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [showPw, setShowPw] = useState(false); const [msg, setMsg] = useState('')
  const submit = (e: FormEvent) => { e.preventDefault(); const r = loginAdmin(email, pw); if (!r.ok) setMsg(r.msg) }
  return (
    <div className="adminLogin">
      <form className="authCard" onSubmit={submit}>
        <img src={`${BASE}logo-kumango.png`} alt="Kumango Teknik" className="kumango-logo" />
        <div className="sectionTag">UC-12 · PANEL ADMINISTRATOR</div>
        <h2>Login Administrator</h2>
        {msg && <Alert kind="error">{msg}</Alert>}
        <Field label="Username atau email administrator"><input value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" name="admin-user" required /></Field>
        <Field label="Kata sandi"><input type={showPw ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" name="admin-pass" required /></Field>
        <label className="showPw">
          <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} />
          <span>Tampilkan kata sandi</span>
        </label>
        <button className="red block">Masuk ke Panel</button>
        <p className="demoCred">Akun demo: <code>admin</code> atau <code>admin@kumangoteknik.com</code>, kata sandi <code>Admin2026</code>
          <button type="button" className="linkBtn" onClick={() => { setEmail('admin@kumangoteknik.com'); setPw('Admin2026'); setMsg('') }}>Isi otomatis akun demo</button></p>
        {msg && <button type="button" className="linkBtn" onClick={() => { if (confirm('Data demo lama di browser ini mungkin berbeda. Kembalikan ke data awal?')) { resetDB(); setMsg('Data demo dikembalikan. Silakan login lagi.') } }}>Masih gagal? Reset data demo di browser ini</button>}
        <a className="linkBtn" href="#/">← Kembali ke website</a>
      </form>
    </div>
  )
}

export default function AdminApp() {
  const s = useSession()
  const { parts } = useRoute()
  const [nav, setNav] = useState(false)
  const pending = useDB(d => ({
    orders: d.orders.filter(o => o.status === 'Lunas / Diproses' || o.status === 'Pengajuan Refund / Komplain').length,
    consult: d.consultations.filter(c => c.status === 'Menunggu Peninjauan Administrator').length,
  }))
  if (!s || s.role !== 'admin') return <AdminLogin />
  const sec = parts[1] || ''
  const badge = (k: string) => k === 'pesanan' ? pending.orders : k === 'konsultasi' ? pending.consult : 0
  return (
    <div className="admin">
      <aside className={`side ${nav ? 'open' : ''}`}>
        <a className="brand" href="#/admin"><img className="kumango-logo" src={`${BASE}logo-kumango.png`} alt="" /><span>ADMIN PANEL</span></a>
        {MENU.map(([k, n]) => <a key={k} href={`#/admin${k ? '/' + k : ''}`} className={sec === k ? 'on' : ''} onClick={() => setNav(false)}>{n}{badge(k) > 0 && <b>{badge(k)}</b>}</a>)}
        <div className="sideFoot">
          <a href="#/" target="_blank" rel="noreferrer">Lihat website ↗</a>
          <button onClick={() => { if (confirm('Kembalikan seluruh data demo ke kondisi awal?')) resetDB() }}>Reset data demo</button>
          <button onClick={() => { logout(); go('/admin') }}>Keluar</button>
        </div>
      </aside>
      <main className="adminMain">
        <button className="burger adminBurger" onClick={() => setNav(n => !n)} aria-label="Menu admin">☰</button>
        {storageError && <Alert kind="error">{storageError}</Alert>}
        {sec === '' && <Dashboard />}
        {sec === 'profil' && <AdmProfil />}
        {sec === 'portofolio' && <AdmPortofolio />}
        {sec === 'barang' && <AdmBarang />}
        {sec === 'jasa' && <AdmJasa />}
        {sec === 'pelanggan' && <AdmPelanggan />}
        {sec === 'pesanan' && <AdmPesanan />}
        {sec === 'konsultasi' && <AdmKonsultasi />}
        {sec === 'laporan' && <AdmLaporan />}
      </main>
    </div>
  )
}

const H = ({ uc, title, children }: { uc: string; title: string; children?: ReactNode }) => (
  <div className="admHead"><div><div className="sectionTag">{uc}</div><h1>{title}</h1></div><div className="actions">{children}</div></div>
)

function Dashboard() {
  const d = useDB(x => x)
  const paid = d.orders.filter(o => ['Lunas / Diproses', 'Dikirim', 'Selesai'].includes(o.status))
  const cards = [
    ['Pendapatan (lunas)', rupiah(paid.reduce((a, o) => a + o.total, 0))], ['Pesanan perlu dikirim', d.orders.filter(o => o.status === 'Lunas / Diproses').length],
    ['Refund / komplain', d.orders.filter(o => o.status === 'Pengajuan Refund / Komplain').length], ['Pengajuan jasa baru', d.consultations.filter(c => c.status === 'Menunggu Peninjauan Administrator').length],
    ['Pelanggan terdaftar', d.users.length], ['Produk stok habis', d.products.filter(p => p.stock <= 0).length],
  ]
  return (
    <>
      <H uc="DASHBOARD" title={`Selamat datang, ${d.admin.name}`} />
      <label className="captcha noPrint"><input type="checkbox" checked={d.gatewayDown} onChange={e => update(x => { x.gatewayDown = e.target.checked })} />
        <span><b>Mode uji: simulasikan gangguan API payment gateway</b><br /><small className="muted">Saat aktif, pembeli akan melihat pesan error dan tombol "Coba ulang" (UC-09 alur eksepsi).</small></span></label>
      <div className="kpis">{cards.map(([k, v]) => <div key={k} className="kpi"><small>{k}</small><b>{v}</b></div>)}</div>
      <div className="grid2">
        <section className="panel"><h3>Pesanan terbaru</h3>
          {d.orders.length === 0 ? <p className="muted">Belum ada pesanan.</p> : d.orders.slice(0, 6).map(o => <p key={o.id} className="rowLine"><span>{o.invoice}</span><Badge s={o.status} /></p>)}
          <a href="#/admin/pesanan">Kelola pesanan →</a></section>
        <section className="panel"><h3>Pengajuan jasa terbaru</h3>
          {d.consultations.length === 0 ? <p className="muted">Belum ada pengajuan.</p> : d.consultations.slice(0, 6).map(c => <p key={c.id} className="rowLine"><span>{c.code} · {c.category}</span><Badge s={c.status} /></p>)}
          <a href="#/admin/konsultasi">Tindak lanjuti →</a></section>
      </div>
    </>
  )
}

/* ================= UC-13 Kelola Data Profil & Legalitas ================= */
function AdmProfil() {
  const company = useDB(d => d.company)
  const [c, setC] = useState(company)
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null)
  const [files, setFiles] = useState<Record<string, File>>({})
  const save = async () => {
    for (const f of Object.values(files)) if (!isPDF(f)) { setMsg({ k: 'error', t: 'Format berkas harus PDF.' }); return }
    const next = structuredClone(c)
    for (const [id, f] of Object.entries(files)) {
      const doc = next.legal.find(l => l.id === id)!
      doc.fileName = f.name
      doc.fileData = f.size <= 1.5 * 1024 * 1024 ? await readAsDataURL(f) : undefined
    }
    update(d => { d.company = next }); setC(next); setFiles({})
    setMsg({ k: 'ok', t: 'Profil & legalitas diperbarui. Halaman publik langsung menampilkan data terbaru.' })
  }
  const set = (k: keyof typeof c) => (e: { target: { value: string } }) => setC(s => ({ ...s, [k]: e.target.value }))
  return (
    <>
      <H uc="UC-13" title="Kelola Profil & Legalitas"><a className="outline small" href="#/profil" target="_blank">Lihat halaman publik ↗</a></H>
      {msg && <Alert kind={msg.k}>{msg.t}</Alert>}
      <section className="panel">
        <Field label="Sejarah / profil perusahaan"><textarea rows={5} value={c.history} onChange={set('history')} /></Field>
        <div className="grid2">
          <Field label="Visi"><textarea rows={3} value={c.vision} onChange={set('vision')} /></Field>
          <Field label="Misi (satu per baris)"><textarea rows={5} value={c.mission.join('\n')} onChange={e => setC(s => ({ ...s, mission: e.target.value.split('\n') }))} /></Field>
          <Field label="Alamat kantor"><input value={c.address} onChange={set('address')} /></Field>
          <Field label="Telepon"><input value={c.phone} onChange={set('phone')} /></Field>
          <Field label="Email resmi"><input value={c.email} onChange={set('email')} /></Field>
          <Field label="Website"><input value={c.web} onChange={set('web')} /></Field>
        </div>
      </section>
      <section className="panel">
        <h3>Dokumen legalitas (PDF)</h3>
        <table className="table"><thead><tr><th>Dokumen</th><th>Nomor / keterangan</th><th>Berkas</th></tr></thead>
          <tbody>{c.legal.map((l, i) => (
            <tr key={l.id}><td><b>{l.name}</b><small className="block muted">{l.issuer}</small></td>
              <td><input value={l.number} onChange={e => setC(s => { const n = structuredClone(s); n.legal[i].number = e.target.value; return n })} /></td>
              <td><input type="file" accept="application/pdf,.pdf" onChange={e => { const f = e.target.files?.[0]; if (f) setFiles(s => ({ ...s, [l.id]: f })) }} />
                <small className="block muted">{files[l.id]?.name || l.fileName || 'Belum ada berkas (PDF ringkasan otomatis)'}</small></td></tr>
          ))}</tbody></table>
        <small className="muted">Berkas ≤1,5MB disimpan untuk diunduh publik pada mode demo; lebih besar dari itu hanya dicatat namanya.</small>
      </section>
      <button className="red" onClick={save}>Simpan Pembaruan</button>
    </>
  )
}

/* ================= UC-14 Kelola Data Portofolio Proyek ================= */
function AdmPortofolio() {
  const list = useDB(d => d.projects)
  const [edit, setEdit] = useState<Project | null>(null)
  const del = (p: Project) => { if (confirm(`Hapus portofolio "${p.title}"?`)) update(d => { d.projects = d.projects.filter(x => x.id !== p.id) }) }
  return (
    <>
      <H uc="UC-14" title="Kelola Portofolio Proyek"><button className="red small" onClick={() => setEdit({ id: '', title: '', category: 'Electrical', client: '', location: '', year: String(new Date().getFullYear()), description: '', photos: [] })}>+ Tambah Baru</button></H>
      <div className="panel"><table className="table">
        <thead><tr><th>Foto</th><th>Judul</th><th>Bidang</th><th>Klien</th><th /></tr></thead>
        <tbody>{list.map(p => (
          <tr key={p.id}><td><img className="thumb" src={media(p.photos[0])} alt="" /></td><td><b>{p.title}</b><small className="block muted">{p.location} · {p.year}</small></td><td>{p.category}</td><td>{p.client}</td>
            <td className="rowAct"><button className="outline small" onClick={() => setEdit(p)}>Edit</button><button className="danger small" onClick={() => del(p)}>Hapus</button></td></tr>
        ))}</tbody></table></div>
      {edit && <ProjectForm p={edit} onClose={() => setEdit(null)} />}
    </>
  )
}
function ProjectForm({ p, onClose }: { p: Project; onClose: () => void }) {
  const [v, setV] = useState(p)
  const [err, setErr] = useState('')
  const set = (k: keyof Project) => (e: { target: { value: string } }) => setV(s => ({ ...s, [k]: e.target.value }))
  const addPhotos = async (fl: FileList | null) => {
    if (!fl) return
    const arr = Array.from(fl).filter(f => f.type.startsWith('image/'))
    if (v.photos.length + arr.length > 5) { setErr('Jumlah foto per proyek maksimal 5 berkas gambar.'); return }
    const data = await Promise.all(arr.map(f => compressImage(f, 1000)))
    setV(s => ({ ...s, photos: [...s.photos, ...data] })); setErr('')
  }
  const save = () => {
    if (!v.title.trim() || !v.client.trim()) { setErr('Judul proyek dan nama klien wajib diisi.'); return }
    if (v.photos.length === 0) { setErr('Foto pengerjaan wajib diunggah.'); return }
    update(d => { if (v.id) d.projects[d.projects.findIndex(x => x.id === v.id)] = v; else d.projects.unshift({ ...v, id: uid() }) })
    onClose()
  }
  return (
    <Modal title={v.id ? 'Edit portofolio' : 'Tambah portofolio'} onClose={onClose} wide>
      {err && <Alert kind="error">{err}</Alert>}
      <div className="grid2">
        <Field label="Judul proyek *"><input value={v.title} onChange={set('title')} /></Field>
        <Field label="Kategori bidang jasa"><select value={v.category} onChange={set('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Nama klien *"><input value={v.client} onChange={set('client')} /></Field>
        <Field label="Lokasi"><input value={v.location} onChange={set('location')} /></Field>
        <Field label="Tahun"><input value={v.year} onChange={set('year')} /></Field>
      </div>
      <Field label="Deskripsi hasil"><textarea rows={3} value={v.description} onChange={set('description')} /></Field>
      <Field label={`Foto pengerjaan * (${v.photos.length}/5)`}><input type="file" accept="image/*" multiple onChange={e => addPhotos(e.target.files)} /></Field>
      <div className="thumbs">{v.photos.map((ph, i) => <span key={i} className="thumbEdit"><img src={media(ph)} alt="" /><button onClick={() => setV(s => ({ ...s, photos: s.photos.filter((_, k) => k !== i) }))} aria-label="Hapus foto">×</button></span>)}</div>
      <button className="red block" onClick={save}>Simpan Data</button>
    </Modal>
  )
}

/* ================= UC-15 Kelola Master Data Barang ================= */
function AdmBarang() {
  const list = useDB(d => d.products)
  const [edit, setEdit] = useState<Product | null>(null)
  const [opname, setOpname] = useState<Product | null>(null)
  const [stock, setStock] = useState('')
  const del = (p: Product) => { if (confirm(`Hapus produk ${p.name}?`)) update(d => { d.products = d.products.filter(x => x.id !== p.id) }) }
  return (
    <>
      <H uc="UC-15" title="Master Data Barang"><button className="red small" onClick={() => setEdit({ id: '', sku: '', name: '', category: '', price: 0, stock: 0, spec: '', description: '', icon: 'gear' })}>+ Tambah Produk Baru</button></H>
      <div className="panel"><table className="table">
        <thead><tr><th>SKU</th><th>Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th /></tr></thead>
        <tbody>{list.map(p => (
          <tr key={p.id}><td className="mono">{p.sku}</td><td><b>{p.name}</b></td><td>{p.category}</td><td>{rupiah(p.price)}</td><td><Badge s={p.stock > 0 ? 'Tersedia' : 'Habis'} /> {p.stock}</td>
            <td className="rowAct"><button className="outline small" onClick={() => { setOpname(p); setStock(String(p.stock)) }}>Stock opname</button><button className="outline small" onClick={() => setEdit(p)}>Edit</button><button className="danger small" onClick={() => del(p)}>Hapus</button></td></tr>
        ))}</tbody></table>
        <small className="muted">Harga awal pada data demo adalah contoh — sesuaikan dengan harga resmi perusahaan.</small></div>
      {edit && <ProductForm p={edit} onClose={() => setEdit(null)} />}
      {opname && (
        <Modal title={`Stock opname — ${opname.name}`} onClose={() => setOpname(null)}>
          <Field label="Jumlah stok fisik"><input type="number" min={0} value={stock} onChange={e => setStock(e.target.value)} /></Field>
          <button className="red block" disabled={stock === '' || Number(stock) < 0 || !Number.isInteger(Number(stock))} onClick={() => { update(d => { d.products.find(x => x.id === opname.id)!.stock = Number(stock) }); setOpname(null) }}>Simpan stok</button>
        </Modal>
      )}
    </>
  )
}
function ProductForm({ p, onClose }: { p: Product; onClose: () => void }) {
  const [v, setV] = useState({ ...p, price: String(p.price), stock: String(p.stock) })
  const [err, setErr] = useState('')
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV(s => ({ ...s, [k]: e.target.value }))
  const save = () => {
    const price = Number(v.price), stock = Number(v.stock)
    if (!v.sku.trim() || !v.name.trim() || !v.category.trim()) { setErr('Kode barang, nama dan kategori wajib diisi.'); return }
    if (!(price >= 0) || !(stock >= 0) || !Number.isInteger(stock)) { setErr('Harga dan stok tidak boleh bernilai minus.'); return }
    if (getDB().products.some(x => x.sku.toLowerCase() === v.sku.trim().toLowerCase() && x.id !== p.id)) { setErr('Kode Barang (SKU) sudah digunakan.'); return }
    const item: Product = { ...v, sku: v.sku.trim(), name: v.name.trim(), price, stock }
    update(d => { if (p.id) d.products[d.products.findIndex(x => x.id === p.id)] = item; else d.products.unshift({ ...item, id: uid() }) })
    onClose()
  }
  return (
    <Modal title={p.id ? 'Edit produk' : 'Tambah produk baru'} onClose={onClose} wide>
      {err && <Alert kind="error">{err}</Alert>}
      <div className="grid2">
        <Field label="Kode Barang (SKU) *"><input value={v.sku} onChange={set('sku')} /></Field>
        <Field label="Nama produk *"><input value={v.name} onChange={set('name')} /></Field>
        <Field label="Kategori *"><input value={v.category} onChange={set('category')} list="cats" /></Field>
        <Field label="Ikon ilustrasi"><select value={v.icon} onChange={set('icon')}>{['gear', 'battery', 'bolt', 'gate', 'camera'].map(i => <option key={i}>{i}</option>)}</select></Field>
        <Field label="Harga (IDR) *"><input type="number" min={0} value={v.price} onChange={set('price')} /></Field>
        <Field label="Jumlah stok *"><input type="number" min={0} value={v.stock} onChange={set('stock')} /></Field>
      </div>
      <datalist id="cats">{['Genset', 'Part Genset', 'Electrical', 'Security', 'Mechanical'].map(c => <option key={c} value={c} />)}</datalist>
      <Field label="Spesifikasi teknik"><textarea rows={2} value={v.spec} onChange={set('spec')} /></Field>
      <Field label="Deskripsi"><textarea rows={2} value={v.description} onChange={set('description')} /></Field>
      <Field label="Foto produk (opsional)"><input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) { const photo = await compressImage(f, 800); setV(s => ({ ...s, photo })) } }} /></Field>
      {v.photo && <img className="thumb big" src={media(v.photo)} alt="" />}
      <button className="red block" onClick={save}>Simpan Produk</button>
    </Modal>
  )
}

/* ================= UC-16 Kelola Master Data Jasa ================= */
function AdmJasa() {
  const list = useDB(d => d.subServices)
  const [edit, setEdit] = useState<SubService | null>(null)
  const [err, setErr] = useState('')
  const save = () => {
    if (!edit!.name.trim()) { setErr('Nama layanan wajib diisi.'); return }
    update(d => { if (edit!.id) d.subServices[d.subServices.findIndex(x => x.id === edit!.id)] = edit!; else d.subServices.push({ ...edit!, id: uid() }) })
    setEdit(null); setErr('')
  }
  return (
    <>
      <H uc="UC-16" title="Master Data Jasa"><button className="red small" onClick={() => setEdit({ id: '', category: 'Electrical', name: '', estimate: '', description: '' })}>+ Tambah sub-layanan</button></H>
      <div className="jasaGrid">{CATEGORIES.map(c => (
        <section key={c} className="panel"><h3>{c}</h3>
          {list.filter(s => s.category === c).map(s => (
            <div key={s.id} className="jasaItem"><b>{s.name}</b><small>Estimasi: {s.estimate || '—'}</small>
              <div className="rowAct"><button className="outline small" onClick={() => setEdit(s)}>Edit</button><button className="danger small" onClick={() => { if (confirm(`Hapus sub-layanan ${s.name}?`)) update(d => { d.subServices = d.subServices.filter(x => x.id !== s.id) }) }}>Hapus</button></div></div>
          ))}
        </section>
      ))}</div>
      {edit && (
        <Modal title={edit.id ? 'Edit sub-layanan' : 'Tambah sub-layanan'} onClose={() => { setEdit(null); setErr('') }}>
          {err && <Alert kind="error">{err}</Alert>}
          <Field label="Kategori"><select value={edit.category} onChange={e => setEdit({ ...edit, category: e.target.value as Category })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Nama layanan *"><input value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} placeholder="Contoh: Pemasangan Panel LVMDP" /></Field>
          <Field label="Informasi estimasi"><input value={edit.estimate} onChange={e => setEdit({ ...edit, estimate: e.target.value })} /></Field>
          <Field label="Deskripsi"><textarea rows={3} value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} /></Field>
          <button className="red block" onClick={save}>Simpan Jasa</button>
        </Modal>
      )}
    </>
  )
}

/* ================= UC-17 Kelola Data Pelanggan ================= */
function AdmPelanggan() {
  const d = useDB(x => x)
  const [q, setQ] = useState('')
  const [view, setView] = useState<string | null>(null)
  const list = d.users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
  const u = d.users.find(x => x.id === view)
  return (
    <>
      <H uc="UC-17" title="Data Pelanggan"><input type="search" placeholder="Cari nama / email…" value={q} onChange={e => setQ(e.target.value)} /></H>
      <div className="panel"><table className="table">
        <thead><tr><th>Nama</th><th>Email</th><th>Status</th><th>Registrasi</th><th /></tr></thead>
        <tbody>{list.length === 0 ? <tr><td colSpan={5} className="center muted">Data pelanggan tidak ditemukan</td></tr> : list.map(x => (
          <tr key={x.id}><td><b>{x.name}</b></td><td>{x.email}</td><td><Badge s={x.status} /></td><td>{fmtDate(x.createdAt)}</td>
            <td className="rowAct"><button className="outline small" onClick={() => setView(x.id)}>Riwayat</button>
              <button className={x.status === 'Aktif' ? 'danger small' : 'outline small'} onClick={() => { if (x.status === 'Suspend' || confirm(`Bekukan akun ${x.name}? Hak akses login akan dicabut.`)) update(db => { const y = db.users.find(z => z.id === x.id)!; y.status = y.status === 'Aktif' ? 'Suspend' : 'Aktif' }) }}>{x.status === 'Aktif' ? 'Suspend' : 'Aktifkan'}</button></td></tr>
        ))}</tbody></table>
        <small className="muted">Kata sandi pelanggan tidak pernah ditampilkan.</small></div>
      {u && (
        <Modal title={`Riwayat aktivitas — ${u.name}`} onClose={() => setView(null)} wide>
          <p className="muted">{u.email} · {u.phone} · {u.address}</p>
          <h3>Pembelian</h3>
          {d.orders.filter(o => o.userId === u.id).map(o => <p key={o.id} className="rowLine"><span>{o.invoice} · {rupiah(o.total)}</span><Badge s={o.status} /></p>)}
          {!d.orders.some(o => o.userId === u.id) && <p className="muted">Belum ada pembelian.</p>}
          <h3>Pengajuan jasa</h3>
          {d.consultations.filter(c => c.userId === u.id).map(c => <p key={c.id} className="rowLine"><span>{c.code} · {c.category}</span><Badge s={c.status} /></p>)}
          {!d.consultations.some(c => c.userId === u.id) && <p className="muted">Belum ada pengajuan jasa.</p>}
        </Modal>
      )}
    </>
  )
}

/* ================= UC-18 Kelola Pengiriman & Refund ================= */
function AdmPesanan() {
  const orders = useDB(d => d.orders)
  const users = useDB(d => d.users)
  const [tab, setTab] = useState<'kirim' | 'refund' | 'semua'>('kirim')
  const [sel, setSel] = useState<Order | null>(null)
  const list = orders.filter(o => tab === 'semua' ? true : tab === 'kirim' ? o.status === 'Lunas / Diproses' : o.status === 'Pengajuan Refund / Komplain')
  const sla = (o: Order) => o.paidAt ? Math.max(0, 48 - (Date.now() - new Date(o.paidAt).getTime()) / 3.6e6) : 0
  return (
    <>
      <H uc="UC-18" title="Pesanan, Pengiriman & Refund" />
      <div className="seg">
        <button className={tab === 'kirim' ? 'on' : ''} onClick={() => setTab('kirim')}>Perlu dikirim ({orders.filter(o => o.status === 'Lunas / Diproses').length})</button>
        <button className={tab === 'refund' ? 'on' : ''} onClick={() => setTab('refund')}>Refund / komplain ({orders.filter(o => o.status === 'Pengajuan Refund / Komplain').length})</button>
        <button className={tab === 'semua' ? 'on' : ''} onClick={() => setTab('semua')}>Semua ({orders.length})</button>
      </div>
      <div className="panel"><table className="table">
        <thead><tr><th>Invoice</th><th>Pelanggan</th><th>Total</th><th>Status</th><th>SLA kirim</th><th /></tr></thead>
        <tbody>{list.length === 0 ? <tr><td colSpan={6} className="center muted">Tidak ada pesanan.</td></tr> : list.map(o => (
          <tr key={o.id}><td><b>{o.invoice}</b><small className="block muted">{fmtDate(o.createdAt, true)}</small></td><td>{users.find(u => u.id === o.userId)?.name || '—'}</td><td>{rupiah(o.total)}</td><td><Badge s={o.status} /></td>
            <td>{o.status === 'Lunas / Diproses' ? <span className={sla(o) < 12 ? 'err' : ''}>{sla(o).toFixed(0)} jam tersisa</span> : '—'}</td>
            <td><button className="outline small" onClick={() => setSel(o)}>Proses</button></td></tr>
        ))}</tbody></table>
        <small className="muted">Rule: nomor resi wajib diinput maksimal 2×24 jam setelah pembayaran lunas.</small></div>
      {sel && <OrderAction o={sel} onClose={() => setSel(null)} />}
    </>
  )
}
function OrderAction({ o, onClose }: { o: Order; onClose: () => void }) {
  const [courier, setCourier] = useState('JNE')
  const [resi, setResi] = useState('')
  const [proof, setProof] = useState<string>('')
  const [err, setErr] = useState('')
  const ship = () => {
    if (!/^[A-Za-z0-9-]{8,30}$/.test(resi.trim())) { setErr('Nomor resi tidak valid (8–30 karakter huruf/angka).'); return }
    update(d => { const x = d.orders.find(y => y.id === o.id)!; x.status = 'Dikirim'; x.courier = courier; x.resi = resi.trim(); x.shippedAt = new Date().toISOString(); x.log.push({ at: x.shippedAt, text: `Barang dikirim via ${courier}, resi ${x.resi}.` }); notify(d, x.userId, `Pesanan ${x.invoice} dikirim via ${courier}. No. resi: ${x.resi}.`) })
    onClose()
  }
  const refund = () => {
    if (!proof) { setErr('Bukti transfer refund wajib dilampirkan.'); return }
    update(d => { const x = d.orders.find(y => y.id === o.id)!; x.status = 'Dana Dikembalikan (Refunded)'; x.refundProof = proof; x.log.push({ at: new Date().toISOString(), text: 'Refund disetujui. Bukti transfer pengembalian dana diunggah Administrator.' }); notify(d, x.userId, `Dana pesanan ${x.invoice} telah dikembalikan.`) })
    onClose()
  }
  return (
    <Modal title={`Pesanan ${o.invoice}`} onClose={onClose} wide>
      {err && <Alert kind="error">{err}</Alert>}
      <p><Badge s={o.status} /> · {o.channel} · {rupiah(o.total)}</p>
      <p className="muted">Kirim ke: <b>{o.recipient}</b> ({o.phone}) — {o.address}</p>
      <table className="table"><tbody>{o.items.map(i => <tr key={i.productId}><td>{i.name}</td><td>{i.sku}</td><td>× {i.qty}</td></tr>)}</tbody></table>
      {o.status === 'Lunas / Diproses' && <div className="grid2">
        <Field label="Ekspedisi / armada"><select value={courier} onChange={e => setCourier(e.target.value)}>{['JNE', 'J&T', 'SiCepat', 'TIKI', 'POS Indonesia', 'Armada Kumango'].map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Nomor resi / jadwal kirim"><input value={resi} onChange={e => setResi(e.target.value)} placeholder="Contoh: JNE1234567890" /></Field>
        <button className="red span2" onClick={ship}>Simpan & ubah status menjadi Dikirim</button>
      </div>}
      {o.status === 'Pengajuan Refund / Komplain' && <>
        <Alert kind="warn">Alasan pelanggan: {o.refundReason}</Alert>
        <Field label="Unggah bukti transfer refund (gambar/PDF) *"><input type="file" accept="image/*,application/pdf" onChange={async e => { const f = e.target.files?.[0]; if (f) setProof(f.type.startsWith('image/') ? await compressImage(f, 900) : f.name) }} /></Field>
        <button className="red block" onClick={refund}>Setujui refund — Dana Dikembalikan</button>
      </>}
      <h3>Log</h3><ol className="timeline">{o.log.map((l, k) => <li key={k}><small>{fmtDate(l.at, true)}</small>{l.text}</li>)}</ol>
    </Modal>
  )
}

/* ================= UC-19 Kelola & Tindak Lanjut Konsultasi ================= */
const toLocalInput = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) }

function AdmKonsultasi() {
  const list = useDB(d => d.consultations)
  const users = useDB(d => d.users)
  const [sel, setSel] = useState<string | null>(null)
  const c = list.find(x => x.id === sel)
  return (
    <>
      <H uc="UC-19" title="Pengajuan Konsultasi Jasa" />
      <div className="panel"><table className="table">
        <thead><tr><th>Kode</th><th>Pelanggan</th><th>Bidang / skala</th><th>Usulan survei</th><th>Status</th><th /></tr></thead>
        <tbody>{list.length === 0 ? <tr><td colSpan={6} className="center muted">Belum ada pengajuan.</td></tr> : list.map(x => (
          <tr key={x.id}><td><b>{x.code}</b></td><td>{users.find(u => u.id === x.userId)?.name}</td><td>{x.category}<small className="block muted">{x.scale}</small></td><td>{fmtDate(x.surveyDate, true)}</td><td><Badge s={x.status} /></td>
            <td><button className="outline small" onClick={() => setSel(x.id)}>Tinjau</button></td></tr>
        ))}</tbody></table></div>
      {c && <ConsultAction c={c} onClose={() => setSel(null)} />}
    </>
  )
}
function ConsultAction({ c, onClose }: { c: Consultation; onClose: () => void }) {
  const techs = useDB(d => d.technicians)
  const busy = useDB(d => d.consultations.filter(x => x.id !== c.id && x.confirmedDate && x.team && x.status !== 'Ditolak'))
  const [team, setTeam] = useState<string[]>(c.team || [])
  const [date, setDate] = useState(toLocalInput(c.confirmedDate || c.surveyDate))
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const log = (d: DB, text: string, status?: Consultation['status']) => { const x = d.consultations.find(y => y.id === c.id)!; if (status) x.status = status; x.log.push({ at: new Date().toISOString(), text }); notify(d, x.userId, `Pengajuan ${x.code}: ${text}`); return x }
  const clash = (name: string) => busy.some(b => b.team!.includes(name) && toLocalInput(b.confirmedDate!).slice(0, 10) === date.slice(0, 10))
  const confirmSurvey = () => {
    if (!team.length) { setErr('Pilih minimal satu teknisi.'); return }
    const conflict = team.filter(clash)
    if (conflict.length) {
      update(d => { const x = log(d, `Teknisi tidak tersedia pada ${fmtDate(date)}. Mohon sesuaikan jadwal survei.`, 'Penyesuaian Jadwal'); x.adminNote = `Tim ${conflict.join(', ')} tidak tersedia pada tanggal usulan. Admin akan menghubungi untuk penyesuaian jadwal.` })
      setErr(`Teknisi ${conflict.join(', ')} sudah dijadwalkan pada tanggal tersebut. Status diubah ke "Penyesuaian Jadwal" — pilih tanggal/teknisi lain.`); return
    }
    update(d => { const x = log(d, `Jadwal survei dikonfirmasi ${fmtDate(date, true)} oleh tim ${team.join(', ')}.`, 'Jadwal Survei Dikonfirmasi'); x.team = team; x.confirmedDate = new Date(date).toISOString(); x.adminNote = undefined })
    setErr('')
  }
  const uploadRAB = async (f?: File) => {
    if (!f || !c.confirmedDate) return
    if (!isPDF(f)) { setErr('Berkas RAB harus berformat PDF.'); return }
    const data = f.size <= 1.5 * 1024 * 1024 ? await readAsDataURL(f) : undefined
    update(d => { const x = log(d, 'Survei selesai. Dokumen Estimasi Biaya / RAB diterbitkan.', 'Survei Disetujui / RAB Diterbitkan'); x.rab = { name: f.name, data } })
    setErr('')
  }
  return (
    <Modal title={`Pengajuan ${c.code}`} onClose={onClose} wide>
      {err && <Alert kind="error">{err}</Alert>}
      <p><Badge s={c.status} /></p>
      <dl className="facts">
        <div><dt>Bidang</dt><dd>{c.category}</dd></div><div><dt>Skala</dt><dd>{c.scale}</dd></div>
        <div><dt>Lokasi</dt><dd>{c.location}</dd></div><div><dt>Usulan survei</dt><dd>{fmtDate(c.surveyDate, true)}</dd></div>
        <div><dt>Lampiran</dt><dd>{c.attachment ? `${c.attachment.name} (${(c.attachment.size / 1048576).toFixed(1)} MB)` : 'Tidak ada'}</dd></div>
      </dl>
      <p className="lead">{c.spec}</p>
      {!['Ditolak', 'Selesai'].includes(c.status) && <>
        <h3>1 · Tugaskan tim & konfirmasi jadwal survei</h3>
        <div className="choice">{techs.map(t => <button key={t.id} type="button" className={team.includes(t.name) ? 'on' : ''} onClick={() => setTeam(s => s.includes(t.name) ? s.filter(x => x !== t.name) : [...s, t.name])}>{t.name}<small> · {t.role}{clash(t.name) ? ' · terjadwal' : ''}</small></button>)}</div>
        <div className="grid2"><Field label="Tanggal survei"><input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} /></Field>
          <button className="red" onClick={confirmSurvey}>Konfirmasi Jadwal Survei</button></div>
        <h3>2 · Unggah Estimasi Biaya / RAB (PDF)</h3>
        <input type="file" accept="application/pdf,.pdf" disabled={!c.confirmedDate} onChange={e => uploadRAB(e.target.files?.[0])} />
        {!c.confirmedDate && <small className="block muted">Tersedia setelah jadwal survei dikonfirmasi.</small>}
        {c.rab && <p>RAB: <b>{c.rab.name}</b></p>}
        <h3>3 · Status akhir</h3>
        <div className="actions">
          <button className="outline" disabled={c.status !== 'Survei Disetujui / RAB Diterbitkan'} onClick={() => update(d => { log(d, 'Pekerjaan konsultasi dinyatakan selesai.', 'Selesai') })}>Tandai Selesai</button>
        </div>
        <h3>Tolak pengajuan</h3>
        <div className="grid2"><Field label="Alasan penolakan"><input value={reason} onChange={e => setReason(e.target.value)} placeholder="Contoh: lokasi di luar jangkauan operasional" /></Field>
          <button className="danger" disabled={reason.trim().length < 5} onClick={() => { update(d => { const x = log(d, `Pengajuan ditolak: ${reason.trim()}`, 'Ditolak'); x.rejectReason = reason.trim() }); onClose() }}>Tolak & kirim alasan</button></div>
      </>}
      <h3>Log</h3><ol className="timeline">{c.log.map((l, k) => <li key={k}><small>{fmtDate(l.at, true)}</small>{l.text}</li>)}</ol>
    </Modal>
  )
}

/* ================= UC-20 Lihat & Cetak Laporan ================= */
function AdmLaporan() {
  const d = useDB(x => x)
  const today = new Date().toISOString().slice(0, 10)
  const monthStart = today.slice(0, 8) + '01'
  const [type, setType] = useState<'barang' | 'jasa'>('barang')
  const [from, setFrom] = useState(monthStart)
  const [to, setTo] = useState(today)
  const [shown, setShown] = useState(false)
  const [msg, setMsg] = useState('')
  const inRange = (s?: string) => !!s && s.slice(0, 10) >= from && s.slice(0, 10) <= to
  const sales = useMemo(() => d.orders.filter(o => ['Lunas / Diproses', 'Dikirim', 'Selesai'].includes(o.status) && inRange(o.paidAt)), [d.orders, from, to]) // eslint-disable-line
  const jasa = useMemo(() => d.consultations.filter(c => ['Selesai', 'Survei Disetujui / RAB Diterbitkan'].includes(c.status) && inRange(c.createdAt)), [d.consultations, from, to]) // eslint-disable-line
  const rows = type === 'barang' ? sales : jasa
  const show = () => { setShown(true); setMsg(rows.length ? '' : 'Data laporan tidak ditemukan pada periode ini.') }
  const byDay = (type === 'barang' ? sales.map(o => [o.paidAt!.slice(0, 10), o.total] as const) : jasa.map(c => [c.createdAt.slice(0, 10), 1] as const))
    .reduce<Record<string, number>>((a, [k, v]) => { a[k] = (a[k] || 0) + v; return a }, {})
  const max = Math.max(1, ...Object.values(byDay))
  const exportExcel = () => {
    const head = type === 'barang' ? ['Invoice', 'Tanggal bayar', 'Pelanggan', 'Item', 'Total'] : ['Kode', 'Tanggal', 'Pelanggan', 'Bidang', 'Skala', 'Status']
    const body = type === 'barang'
      ? sales.map(o => [o.invoice, fmtDate(o.paidAt, true), d.users.find(u => u.id === o.userId)?.name || '', o.items.map(i => `${i.name} x${i.qty}`).join('; '), o.total])
      : jasa.map(c => [c.code, fmtDate(c.createdAt), d.users.find(u => u.id === c.userId)?.name || '', c.category, c.scale, c.status])
    const html = `<html><head><meta charset="utf-8"></head><body><h3>CV. KUMANGO TEKNIK — Laporan ${type === 'barang' ? 'Penjualan Barang' : 'Pengajuan Jasa'} (${from} s/d ${to})</h3><table border="1"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></body></html>`
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'application/vnd.ms-excel' })); a.download = `Laporan-${type}-${from}-${to}.xls`; a.click()
  }
  return (
    <>
      <H uc="UC-20" title="Laporan Penjualan & Konsultasi" />
      <section className="panel noPrint">
        <div className="grid4">
          <Field label="Jenis laporan"><select value={type} onChange={e => { setType(e.target.value as 'barang' | 'jasa'); setShown(false) }}><option value="barang">Laporan Penjualan Barang</option><option value="jasa">Laporan Pengajuan Jasa</option></select></Field>
          <Field label="Dari tanggal"><input type="date" value={from} onChange={e => { setFrom(e.target.value); setShown(false) }} /></Field>
          <Field label="Sampai tanggal"><input type="date" value={to} onChange={e => { setTo(e.target.value); setShown(false) }} /></Field>
          <button className="red" onClick={show}>Tampilkan Laporan</button>
        </div>
      </section>
      {msg && <Alert kind="warn">{msg}</Alert>}
      {shown && rows.length > 0 && (
        <section className="panel report">
          <div className="kop">
            <img src={`${BASE}logo-kumango.png`} alt="" />
            <div><b>CV. KUMANGO TEKNIK</b><span>Engineering · Electrical · Mechanical · Civil Work</span><span>{d.company.address} · {d.company.phone} · {d.company.email}</span></div>
          </div>
          <h2>Laporan {type === 'barang' ? 'Penjualan Barang' : 'Pengajuan Konsultasi Jasa'}</h2>
          <p className="muted">Periode {fmtDate(from)} s/d {fmtDate(to)} · dicetak {fmtDate(new Date().toISOString(), true)}</p>
          <div className="kpis">
            {type === 'barang' ? <>
              <div className="kpi"><small>Jumlah transaksi</small><b>{sales.length}</b></div>
              <div className="kpi"><small>Total penjualan</small><b>{rupiah(sales.reduce((a, o) => a + o.total, 0))}</b></div>
              <div className="kpi"><small>Unit terjual</small><b>{sales.reduce((a, o) => a + o.items.reduce((b, i) => b + i.qty, 0), 0)}</b></div>
            </> : CATEGORIES.map(c => <div key={c} className="kpi"><small>{c}</small><b>{jasa.filter(x => x.category === c).length}</b></div>)}
          </div>
          <div className="bars" aria-label="Grafik ringkasan per hari">
            {Object.entries(byDay).sort().map(([k, v]) => <div key={k} className="barCol"><span style={{ height: `${(v / max) * 100}%` }} title={`${k}: ${type === 'barang' ? rupiah(v) : v}`} /><small>{k.slice(5)}</small></div>)}
          </div>
          <table className="table">
            {type === 'barang' ? <>
              <thead><tr><th>Invoice</th><th>Tanggal bayar</th><th>Pelanggan</th><th>Item</th><th>Total</th></tr></thead>
              <tbody>{sales.map(o => <tr key={o.id}><td>{o.invoice}</td><td>{fmtDate(o.paidAt, true)}</td><td>{d.users.find(u => u.id === o.userId)?.name}</td><td>{o.items.map(i => `${i.name} ×${i.qty}`).join(', ')}</td><td>{rupiah(o.total)}</td></tr>)}</tbody>
            </> : <>
              <thead><tr><th>Kode</th><th>Tanggal</th><th>Pelanggan</th><th>Bidang</th><th>Skala</th><th>Status</th></tr></thead>
              <tbody>{jasa.map(c => <tr key={c.id}><td>{c.code}</td><td>{fmtDate(c.createdAt)}</td><td>{d.users.find(u => u.id === c.userId)?.name}</td><td>{c.category}</td><td>{c.scale}</td><td>{c.status}</td></tr>)}</tbody>
            </>}
          </table>
          <div className="actions noPrint"><button className="red" onClick={() => window.print()}>Cetak / Export PDF</button><button className="outline" onClick={exportExcel}>Export Excel</button></div>
        </section>
      )}
      {shown && rows.length === 0 && <Empty title="Data laporan tidak ditemukan pada periode ini" />}
    </>
  )
}
