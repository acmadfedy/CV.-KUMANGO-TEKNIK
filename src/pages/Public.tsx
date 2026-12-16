import { useState, type FormEvent } from 'react'
import { useDB, update, uid, media, rupiah, CATEGORIES, getDB, resetDB, type Category, type Product } from '../lib/db'
import { useRoute, go, makePDF, download, validEmail, validPhone, strongPassword, loginUser, loginAdmin, useCurrentUser } from '../lib/app'
import { PageHead, Alert, Field, Empty, Badge, icons } from '../components/ui'
import { addToCart } from './Buyer'

/* ================= UC-01 Lihat Profil Perusahaan & Legalitas ================= */
export function ProfilPage() {
  const c = useDB(d => d.company)
  const failed = !c || !Array.isArray(c.legal) // EF-1: gagal memuat data profil
  const downloadDoc = (id: string) => {
    const doc = c.legal.find(l => l.id === id)!
    if (doc.fileData) { download(doc.fileData, doc.fileName || `${doc.name}.pdf`); return }
    const pdf = makePDF(doc.name, [
      `Perusahaan: ${c.name}`, `Nama dokumen: ${doc.name}`, `Nomor / keterangan: ${doc.number}`, `Penerbit: ${doc.issuer}`,
      `Alamat: ${c.address}`, '',
      'Ringkasan dokumen legalitas yang dipublikasikan di website resmi. Salinan berkas asli dapat diunggah Administrator melalui Panel Administrator (menu Profil & Legalitas).',
    ])
    download(pdf, `${doc.name.replace(/[^\w]+/g, '-')}-Kumango-Teknik.pdf`)
  }
  if (failed) return <div className="page"><Alert kind="error">Gagal memuat data profil. <button className="linkBtn" onClick={() => location.reload()}>Muat ulang</button></Alert></div>
  return (
    <div className="page">
      <PageHead tag="UC-01 · PROFIL & LEGALITAS" title="Profil perusahaan" accent="& legalitas.">{c.name} — kontraktor dan supplier Engineering, Electrical, Mechanical dan Civil Work di Pekanbaru, Riau.</PageHead>
      <section className="split">
        <figure className="photoCard"><img src={media('assets/projects/gen-tim-cat.jpg')} alt="Tim lapangan Kumango Teknik" /><figcaption>Tim lapangan CV. Kumango Teknik</figcaption></figure>
        <div>
          <div className="sectionTag">SEJARAH SINGKAT</div>
          <p className="lead">{c.history}</p>
          <dl className="facts">
            <div><dt>Berdiri</dt><dd>{c.founded}</dd></div>
            <div><dt>Direktur</dt><dd>{c.director}</dd></div>
            <div><dt>Alamat</dt><dd>{c.address}</dd></div>
            <div><dt>Kontak</dt><dd>{c.phone} · {c.email}</dd></div>
          </dl>
        </div>
      </section>
      <section className="vision">
        <article><div className="sectionTag">VISI</div><h3>{c.vision}</h3><p>{c.visionSub}</p></article>
        <article><div className="sectionTag">MISI</div><ul>{c.mission.map(m => <li key={m}>{m}</li>)}</ul></article>
      </section>
      <section>
        <div className="sectionTag">DOKUMEN LEGALITAS</div>
        <div className="docGrid">
          {c.legal.map(l => (
            <article key={l.id} className="docCard">
              <span className="docIcon">PDF</span>
              <h3>{l.name}</h3>
              <p>{l.number}</p>
              <small>{l.issuer}</small>
              <button className="outline small" onClick={() => downloadDoc(l.id)}>Unduh PDF ber-watermark ↓</button>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

/* ================= UC-02 Lihat Sertifikasi & Data Teknisi ================= */
export function SertifikasiPage() {
  const certs = useDB(d => d.certificates)
  const techs = useDB(d => d.technicians)
  return (
    <div className="page" onContextMenu={e => e.preventDefault()}>
      <PageHead tag="UC-02 · SERTIFIKASI & TEKNISI" title="Sertifikasi &" accent="tenaga teknis.">Kualifikasi tim teknisi ditampilkan tanpa kontak pribadi untuk menjaga privasi pegawai.</PageHead>
      <div className="sectionTag">SERTIFIKAT</div>
      <div className="certGrid protect">
        {certs.map(c => (
          <article key={c.id} className="cert">
            <div className="certPaper" aria-hidden="true"><b>SERTIFIKAT</b><span>{c.holder}</span><i>{c.issuer}</i><em>CV. KUMANGO TEKNIK</em></div>
            <span className="tag">{c.type}</span>
            <h3>{c.title}</h3>
            <p>{c.note}</p>
            <small>{c.issuer}{c.year !== '—' && ` · ${c.year}`}</small>
          </article>
        ))}
      </div>
      <div className="sectionTag" style={{ marginTop: 56 }}>DATA TEKNISI</div>
      {techs.length === 0 ? <Empty title="Belum ada data teknisi yang dipublikasikan" /> : (
        <div className="techGrid">
          {techs.map(t => (
            <article key={t.id} className="tech">
              <i>{t.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</i>
              <div><small>{t.role} · {t.field}</small><h3>{t.name}</h3><p>{t.competence}</p></div>
            </article>
          ))}
        </div>
      )}
      <p className="note">Gambar/sertifikat dilindungi: klik kanan dinonaktifkan pada halaman ini.</p>
    </div>
  )
}

/* ================= UC-03 Lihat Portofolio Proyek ================= */
const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="#0f2037"/><path d="M0 200 140 60 400 230" stroke="#e32236" stroke-width="18" fill="none" opacity=".5"/><text x="200" y="140" fill="#aebdd0" font-family="sans-serif" font-size="18" text-anchor="middle">Foto tidak tersedia</text></svg>')
const onImgErr = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.src = PLACEHOLDER }

export function PortofolioPage() {
  const { parts, query } = useRoute()
  const projects = useDB(d => d.projects)
  const cat = (query.get('kategori') || 'Semua') as Category | 'Semua'
  const page = Math.max(1, Number(query.get('hal') || 1))
  if (parts[1]) return <ProjectDetail id={parts[1]} />
  const list = projects.filter(p => cat === 'Semua' || p.category === cat)
  const pages = Math.max(1, Math.ceil(list.length / 12))
  const shown = list.slice((page - 1) * 12, page * 12)
  const link = (k: string, h = 1) => `#/portofolio?kategori=${k}&hal=${h}`
  return (
    <div className="page">
      <PageHead tag="UC-03 · PORTOFOLIO PROYEK" title="Portofolio" accent="proyek.">Dokumentasi pekerjaan CV. Kumango Teknik berdasarkan 4 bidang utama.</PageHead>
      <div className="filters">
        {(['Semua', ...CATEGORIES] as const).map(k => <a key={k} href={link(k)} className={cat === k ? 'on' : ''}>{k} <small>{k === 'Semua' ? projects.length : projects.filter(p => p.category === k).length}</small></a>)}
      </div>
      {shown.length === 0 ? <Empty title="Belum ada proyek pada kategori ini" /> : (
        <div className="pfGrid">
          {shown.map(p => (
            <a key={p.id} className="pfCard" href={`#/portofolio/${p.id}`}>
              <div className="pfImg"><img src={media(p.photos[0])} onError={onImgErr} alt={p.title} loading="lazy" /><span>{p.category}</span></div>
              <h3>{p.title}</h3><p>{p.client} · {p.location}</p>
            </a>
          ))}
        </div>
      )}
      {pages > 1 && <div className="pager">{Array.from({ length: pages }, (_, i) => <a key={i} href={link(cat, i + 1)} className={page === i + 1 ? 'on' : ''}>{i + 1}</a>)}</div>}
    </div>
  )
}

function ProjectDetail({ id }: { id: string }) {
  const p = useDB(d => d.projects.find(x => x.id === id))
  const [i, setI] = useState(0)
  if (!p) return <div className="page"><Empty title="Proyek tidak ditemukan"><a href="#/portofolio">Kembali ke portofolio</a></Empty></div>
  return (
    <div className="page">
      <a className="back" href="#/portofolio">← Portofolio</a>
      <div className="detail">
        <div>
          <img className="detailImg" src={media(p.photos[i])} onError={onImgErr} alt={p.title} />
          {p.photos.length > 1 && <div className="thumbs">{p.photos.map((ph, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)}><img src={media(ph)} onError={onImgErr} alt="" /></button>)}</div>}
        </div>
        <div>
          <span className="tag">{p.category}</span>
          <h1 className="detailTitle">{p.title}</h1>
          <dl className="facts">
            <div><dt>Klien</dt><dd>{p.client}</dd></div>
            <div><dt>Lokasi</dt><dd>{p.location}</dd></div>
            <div><dt>Tahun</dt><dd>{p.year}</dd></div>
            <div><dt>Bidang</dt><dd>{p.category}</dd></div>
          </dl>
          <p className="lead">{p.description}</p>
          <a className="red" href={`#/pengajuan-jasa?bidang=${p.category}`}>Ajukan pekerjaan serupa →</a>
        </div>
      </div>
    </div>
  )
}

/* ================= UC-04 Lihat Katalog Barang & Jasa ================= */
export function KatalogPage() {
  const { parts } = useRoute()
  const products = useDB(d => d.products)
  const subs = useDB(d => d.subServices)
  const [tab, setTab] = useState<'barang' | 'jasa'>(parts[1] === 'jasa' ? 'jasa' : 'barang')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('')
  if (parts[1] === 'barang' && parts[2]) return <ProductDetail id={parts[2]} />
  const kw = q.trim().toLowerCase()
  const prods = products.filter(p => !kw || `${p.name} ${p.category} ${p.sku} ${p.description}`.toLowerCase().includes(kw))
  if (sort === 'asc') prods.sort((a, b) => a.price - b.price)
  if (sort === 'desc') prods.sort((a, b) => b.price - a.price)
  const jasa = subs.filter(s => !kw || `${s.name} ${s.category} ${s.description}`.toLowerCase().includes(kw))
  const none = tab === 'barang' ? prods.length === 0 : jasa.length === 0
  return (
    <div className="page">
      <PageHead tag="UC-04 · KATALOG" title="Katalog barang" accent="& jasa.">Harga dan stok diperbarui langsung dari master data Administrator.</PageHead>
      <div className="toolbar">
        <div className="seg">
          <button className={tab === 'barang' ? 'on' : ''} onClick={() => setTab('barang')}>Barang ({products.length})</button>
          <button className={tab === 'jasa' ? 'on' : ''} onClick={() => setTab('jasa')}>Jasa ({subs.length})</button>
        </div>
        <input type="search" placeholder="Cari produk / jasa…" value={q} onChange={e => setQ(e.target.value)} aria-label="Cari katalog" />
        {tab === 'barang' && <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Urutkan harga"><option value="">Urutkan</option><option value="asc">Harga terendah</option><option value="desc">Harga tertinggi</option></select>}
      </div>
      {none ? <Empty title="Produk/Jasa tidak ditemukan"><button className="outline small" onClick={() => setQ('')}>Reset pencarian</button></Empty> : tab === 'barang' ? (
        <div className="catGrid">{prods.map(p => <ProductCard key={p.id} p={p} />)}</div>
      ) : (
        <div className="jasaGrid">
          {CATEGORIES.map(c => {
            const items = jasa.filter(s => s.category === c)
            if (!items.length) return null
            return (
              <section key={c} className="jasaCol">
                <h3><span className="ico">{icons[c]}</span>{c}</h3>
                {items.map(s => (
                  <article key={s.id} className="jasaItem">
                    <b>{s.name}</b><p>{s.description}</p><small>Estimasi: {s.estimate}</small>
                    <a href={`#/pengajuan-jasa?bidang=${c}`}>Ajukan konsultasi →</a>
                  </article>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ProductCard({ p }: { p: Product }) {
  return (
    <article className="catCard">
      <a href={`#/katalog/barang/${p.id}`} className="catImg">
        {p.photo ? <img src={media(p.photo)} onError={onImgErr} alt={p.name} /> : <span className="catIcon">{icons[p.icon] || icons.gear}</span>}
        <Badge s={p.stock > 0 ? 'Tersedia' : 'Habis'} />
      </a>
      <small className="tag">{p.category}</small>
      <h3><a href={`#/katalog/barang/${p.id}`}>{p.name}</a></h3>
      <p>{p.description}</p>
      <div className="priceRow"><b>{rupiah(p.price)}</b><span>Stok {p.stock}</span></div>
      <AddButton p={p} />
    </article>
  )
}

function AddButton({ p, qty = 1 }: { p: Product; qty?: number }) {
  const user = useCurrentUser()
  const [msg, setMsg] = useState('')
  const click = () => {
    if (!user) { go(`/login?next=${encodeURIComponent(`/katalog/barang/${p.id}`)}`); return }
    const r = addToCart(user.id, p.id, qty)
    setMsg(r); setTimeout(() => setMsg(''), 2500)
  }
  return (
    <>
      <button className="red small block" disabled={p.stock <= 0} onClick={click}>{p.stock <= 0 ? 'Stok habis' : '+ Tambah ke Keranjang'}</button>
      {msg && <small className={msg.startsWith('✓') ? 'okText' : 'err'}>{msg}</small>}
    </>
  )
}

function ProductDetail({ id }: { id: string }) {
  const p = useDB(d => d.products.find(x => x.id === id))
  const [qty, setQty] = useState(1)
  if (!p) return <div className="page"><Empty title="Produk tidak ditemukan"><a href="#/katalog">Kembali ke katalog</a></Empty></div>
  return (
    <div className="page">
      <a className="back" href="#/katalog">← Katalog</a>
      <div className="detail">
        <div className="catImg big">{p.photo ? <img src={media(p.photo)} onError={onImgErr} alt={p.name} /> : <span className="catIcon">{icons[p.icon] || icons.gear}</span>}</div>
        <div>
          <span className="tag">{p.category} · {p.sku}</span>
          <h1 className="detailTitle">{p.name}</h1>
          <p className="price">{rupiah(p.price)}</p>
          <p><Badge s={p.stock > 0 ? 'Tersedia' : 'Habis'} /> <span className="muted">Stok: {p.stock} unit</span></p>
          <p className="lead">{p.description}</p>
          <dl className="facts one"><div><dt>Spesifikasi teknik</dt><dd>{p.spec}</dd></div></dl>
          <div className="qtyRow">
            <div className="qty"><button onClick={() => setQty(q => Math.max(1, q - 1))}>−</button><output>{qty}</output><button onClick={() => setQty(q => q + 1)}>+</button></div>
            <div style={{ flex: 1 }}><AddButton p={p} qty={qty} /></div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================= UC-05 Registrasi Akun ================= */
export function DaftarPage() {
  const [v, setV] = useState({ name: '', email: '', phone: '', address: '', password: '', confirm: '', human: false })
  const [showPw, setShowPw] = useState(false)
  const [err, setErr] = useState<Record<string, string>>({})
  const [ok, setOk] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV(s => ({ ...s, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (v.name.trim().length < 3) er.name = 'Nama lengkap wajib diisi.'
    if (!validEmail(v.email)) er.email = 'Format email tidak valid.'
    else if (getDB().users.some(u => u.email.toLowerCase() === v.email.trim().toLowerCase())) er.email = 'Email sudah terdaftar.'
    if (!validPhone(v.phone)) er.phone = 'Nomor telepon/WhatsApp tidak valid (contoh 0812xxxxxxx).'
    if (v.address.trim().length < 8) er.address = 'Alamat wajib diisi.'
    if (!strongPassword(v.password)) er.password = 'Minimal 8 karakter, kombinasi huruf dan angka.'
    if (v.confirm !== v.password) er.confirm = 'Konfirmasi kata sandi tidak sama.'
    if (!v.human) er.human = 'Centang verifikasi bahwa Anda bukan robot.'
    setErr(er)
    if (Object.keys(er).length) return

    setLoading(true)
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          nama: v.name.trim(),
          email: v.email.trim(),
          password: v.password,
          no_hp: v.phone,
          alamat: v.address.trim(),
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        setErr({ email: data.error || 'Registrasi gagal disimpan ke database.' })
        setLoading(false)
        return
      }

      // Sinkronkan ke state lokal agar sesi useCurrentUser() tetap terbaca
      update(d => {
        d.users.push({
          id: String(data.userId || uid()),
          name: v.name.trim(),
          email: v.email.trim(),
          phone: v.phone,
          address: v.address.trim(),
          password: v.password,
          status: 'Aktif',
          createdAt: new Date().toISOString(),
          failed: 0,
        })
      })

      setOk(true)
      setTimeout(() => go(`/login?email=${encodeURIComponent(v.email.trim())}`), 1600)
    } catch {
      setErr({ email: 'Gagal terhubung ke server database.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page narrow">
      <form className="authCard" onSubmit={submit} noValidate>
        <div className="sectionTag">UC-05 · REGISTRASI AKUN</div>
        <h2>Daftar akun pelanggan</h2>
        {ok && <Alert kind="ok">Registrasi berhasil! Mengarahkan ke halaman login…</Alert>}
        <Field label="Nama lengkap *" error={err.name}><input value={v.name} onChange={set('name')} autoComplete="name" /></Field>
        <div className="grid2">
          <Field label="Email *" error={err.email}><input type="email" value={v.email} onChange={set('email')} autoComplete="email" /></Field>
          <Field label="No. Telepon / WhatsApp *" error={err.phone}><input value={v.phone} onChange={set('phone')} inputMode="tel" /></Field>
        </div>
        <Field label="Alamat *" error={err.address}><textarea rows={2} value={v.address} onChange={set('address')} /></Field>
        <div className="grid2">
          <Field label="Kata sandi *" error={err.password} hint="Min. 8 karakter, huruf + angka"><input type={showPw ? 'text' : 'password'} value={v.password} onChange={set('password')} autoComplete="new-password" /></Field>
          <Field label="Ulangi kata sandi *" error={err.confirm}><input type={showPw ? 'text' : 'password'} value={v.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
        </div>
        <label className="showPw">
          <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} />
          <span>Tampilkan kata sandi</span>
        </label>
        <label className={`captcha ${err.human ? 'hasErr' : ''}`}>
          <input type="checkbox" checked={v.human} onChange={e => setV(s => ({ ...s, human: e.target.checked }))} />
          <span>Saya bukan robot</span><small>verifikasi demo — ganti dengan Google reCAPTCHA saat backend tersedia</small>
        </label>
        {err.human && <small className="err">{err.human}</small>}
        <button className="red block" type="submit" disabled={loading}>{loading ? 'Menyimpan...' : 'Kirim / Registrasi'}</button>
        <p className="muted center">Sudah punya akun? <a href="#/login">Masuk</a></p>
      </form>
    </div>
  )
}

/* ================= UC-06 Login Akun ================= */
export function LoginPage() {
  const { query } = useRoute()
  const [email, setEmail] = useState(query.get('email') || '')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [msg, setMsg] = useState('')
  const [forgot, setForgot] = useState(false)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setMsg('')

    // Cek login admin lokal jika memakai kredensial bawaan lib/app
    if (loginAdmin(email, password).ok) { go('/admin'); return }

    setLoading(true)
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email: email.trim(), password }),
      })
      const data = await res.json()

      if (res.ok && data.user) {
        if (data.user.role === 'admin' || data.user.role === 'teknisi') {
          localStorage.setItem('tidb_admin', JSON.stringify(data.user))
          go('/admin')
          return
        }

        // Pastikan user dari TiDB Cloud juga terdaftar di state lokal agar sesi App.tsx aktif
        const exists = getDB().users.some(u => u.email.toLowerCase() === data.user.email.toLowerCase())
        if (!exists) {
          update(d => {
            d.users.push({
              id: String(data.user.id),
              name: data.user.nama,
              email: data.user.email,
              phone: data.user.no_hp || '',
              address: data.user.pelanggan?.alamat || '-',
              password,
              status: 'Aktif',
              createdAt: new Date().toISOString(),
              failed: 0,
            })
          })
        }

        const r = loginUser(data.user.email, password)
        if (!r.ok) { setMsg(r.msg); return }
        go(query.get('next') || '/katalog')
        return
      }

      // Fallback ke akun demo lokal (misal pembeli@demo.id) jika belum ada di TiDB Cloud
      const rLocal = loginUser(email, password)
      if (rLocal.ok) {
        go(query.get('next') || '/katalog')
        return
      }

      setMsg(data.error || rLocal.msg)
    } catch {
      const rLocal = loginUser(email, password)
      if (rLocal.ok) { go(query.get('next') || '/katalog'); return }
      setMsg('Gagal terhubung ke server.')
    } finally {
      setLoading(false)
    }
  }

  if (forgot) return (
    <div className="page narrow">
      <form className="authCard" onSubmit={e => { e.preventDefault(); if (validEmail(email)) setSent(true) }}>
        <div className="sectionTag">LUPA PASSWORD</div>
        <h2>Reset kata sandi</h2>
        {sent ? <Alert kind="ok">Jika email terdaftar, tautan reset kata sandi akan dikirim ke <b>{email}</b>. (Demo: pengiriman email membutuhkan backend.)</Alert> : <>
          <Field label="Email terdaftar"><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></Field>
          <button className="red block">Kirim tautan reset</button>
        </>}
        <button type="button" className="linkBtn" onClick={() => { setForgot(false); setSent(false) }}>← Kembali ke login</button>
      </form>
    </div>
  )

  return (
    <div className="page narrow">
      <form className="authCard" onSubmit={submit}>
        <div className="sectionTag">UC-06 · LOGIN AKUN</div>
        <h2>Masuk ke akun Anda</h2>
        {msg && <Alert kind="error">{msg}</Alert>}
        <Field label="Email"><input type="text" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" required /></Field>
        <Field label="Kata sandi"><input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
        <div className="pwRow">
          <label className="showPw">
            <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} />
            <span>Tampilkan kata sandi</span>
          </label>
          <button type="button" className="linkBtn" onClick={() => setForgot(true)}>Lupa password?</button>
        </div>
        <button className="red block" type="submit" disabled={loading}>{loading ? 'Memeriksa...' : 'Masuk'}</button>
        <p className="muted center">Belum punya akun? <a href="#/daftar">Daftar</a></p>
        <p className="demoCred">Akun demo Pembeli: <code>pembeli@demo.id</code> / <code>Demo1234</code>
          <button type="button" className="linkBtn" onClick={() => { setEmail('pembeli@demo.id'); setPassword('Demo1234'); setMsg('') }}>Isi otomatis akun demo</button></p>
        {msg && <button type="button" className="linkBtn" onClick={() => { if (confirm('Kembalikan data demo di browser ini ke kondisi awal? Akun yang Anda daftarkan sendiri akan terhapus.')) { resetDB(); setMsg('') } }}>Masih gagal? Reset data demo di browser ini</button>}
      </form>
    </div>
  )
}
