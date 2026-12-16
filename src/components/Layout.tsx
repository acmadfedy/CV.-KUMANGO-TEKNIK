import { useEffect, useState, type ReactNode } from 'react'
import { useRoute, useCurrentUser, logout, go } from '../lib/app'
import { useDB, BASE, media } from '../lib/db'

const NAV: [string, string][] = [
  ['Beranda', '/'], ['Profil & Legalitas', '/profil'], ['Sertifikasi & Teknisi', '/sertifikasi'],
  ['Portofolio Proyek', '/portofolio'], ['Katalog', '/katalog'], ['Pengajuan Jasa', '/pengajuan-jasa'],
]

export function Header() {
  const { path } = useRoute()
  const user = useCurrentUser()
  const cartCount = useDB(d => (user ? d.carts[user.id] || [] : []).length)
  const unread = useDB(d => user ? d.notices.filter(n => n.userId === user.id && !n.read).length : 0)
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  useEffect(() => { setOpen(false); setMenu(false) }, [path])
  const active = (to: string) => (to === '/' ? path === '/' : path.startsWith(to))

  return (
    <header className="top">
      <a className="brand" href="#/">
        <img className="kumango-logo" src={`${BASE}logo-kumango.png`} alt="Logo Kumango Teknik" />
        <span>KUMANGO TEKNIK</span>
      </a>
      <nav aria-label="Navigasi utama" className={open ? 'open' : ''}>
        {NAV.map(([n, to]) => <a key={to} href={`#${to}`} className={active(to) ? 'active' : ''}>{n}</a>)}
        <a href="#/#contact" onClick={e => { e.preventDefault(); go('/'); setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 80) }}>Kontak</a>
      </nav>
      <div className="topActions">
        <a className="cart" href="#/keranjang" aria-label={`Keranjang, ${cartCount} item`}>Keranjang <b>{cartCount}</b></a>
        {user ? (
          <div className="acct">
            <button className="acctBtn" onClick={() => setMenu(m => !m)} aria-expanded={menu}>
              {user.photo ? <img src={media(user.photo)} alt="" /> : <i>{user.name[0]}</i>}
              <span>{user.name.split(' ')[0]}</span>{unread > 0 && <b className="dot">{unread}</b>}
            </button>
            {menu && (
              <div className="acctMenu">
                <a href="#/akun/profil">Profil Saya</a>
                <a href="#/akun/pesanan">Riwayat Pesanan {unread > 0 && <b className="dot">{unread}</b>}</a>
                <a href="#/akun/pengajuan">Pengajuan Jasa Saya</a>
                <button onClick={() => { logout(); go('/') }}>Keluar</button>
              </div>
            )}
          </div>
        ) : (
          <a className="red small" href="#/login">Masuk</a>
        )}
        <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? '×' : '☰'}</button>
      </div>
    </header>
  )
}

export function Footer() {
  const c = useDB(d => d.company)
  return (
    <footer>
      <div className="footGrid">
        <div>
          <div className="brand"><img className="kumango-logo" src={`${BASE}logo-kumango.png`} alt="" />KUMANGO TEKNIK</div>
          <p>Engineering · Electrical · Mechanical · Civil Work</p>
        </div>
        <div><b>Perusahaan</b><a href="#/profil">Profil & Legalitas</a><a href="#/sertifikasi">Sertifikasi & Teknisi</a><a href="#/portofolio">Portofolio Proyek</a></div>
        <div><b>Layanan</b><a href="#/katalog">Katalog Barang & Jasa</a><a href="#/pengajuan-jasa">Pengajuan Konsultasi Jasa</a><a href="#/daftar">Registrasi Akun</a></div>
        <div><b>Kontak</b><span>{c.address}</span><span>{c.phone}</span><span>{c.email}</span></div>
      </div>
      <small>© {new Date().getFullYear()} {c.name} · <a href="#/admin">Panel Administrator</a></small>
    </footer>
  )
}

export function DemoBanner() {
  const [hide, setHide] = useState(() => sessionStorage.getItem('kmg-banner') === '1')
  useEffect(() => {
    if (hide) return
    const timer = setTimeout(() => {
      sessionStorage.setItem('kmg-banner', '1')
      setHide(true)
    }, 4000)
    return () => clearTimeout(timer)
  }, [hide])
  if (hide) return null
  return (
    <div className="demoBanner">
      <span><b>Terhubung ke XAMPP MySQL (db_kumango_teknik):</b> data akun, katalog, pesanan &amp; pengajuan jasa disinkronkan ke database MySQL.</span>
    </div>
  )
}

/** Halaman yang membutuhkan login Pembeli. */
export function RequireUser({ children }: { children: ReactNode }) {
  const user = useCurrentUser()
  const { path } = useRoute()
  if (!user) return (
    <div className="page narrow">
      <div className="authCard">
        <div className="sectionTag">PERLU LOGIN</div>
        <h2>Silakan masuk terlebih dahulu</h2>
        <p className="muted">Fitur ini hanya untuk Pembeli yang sudah terdaftar.</p>
        <div className="actions">
          <a className="red" href={`#/login?next=${encodeURIComponent(path)}`}>Masuk</a>
          <a className="outline" href="#/daftar">Daftar akun</a>
        </div>
      </div>
    </div>
  )
  return <>{children}</>
}