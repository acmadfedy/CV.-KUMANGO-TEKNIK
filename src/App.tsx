import { useEffect, type ReactNode } from 'react'
import { useRoute, useSession, useCurrentUser, touch, logout } from './lib/app'
import { expireOrders, useDB } from './lib/db'
import { Header, Footer, DemoBanner, RequireUser } from './components/Layout'
import Home from './pages/Home'
import { ProfilPage, SertifikasiPage, PortofolioPage, KatalogPage, DaftarPage, LoginPage } from './pages/Public'
import { CartPage, CheckoutPage, PayPage, OrdersPage, ProfilePage, ConsultPage, MyConsultations } from './pages/Buyer'
import AdminApp from './pages/Admin'
import { Empty } from './components/ui'

function Page() {
  const { parts } = useRoute()
  const [a, b] = parts
  const U = (n: ReactNode) => <RequireUser>{n}</RequireUser>
  switch (a) {
    case undefined: return <Home />
    case 'profil': return <ProfilPage />
    case 'sertifikasi': return <SertifikasiPage />
    case 'portofolio': return <PortofolioPage />
    case 'katalog': return <KatalogPage />
    case 'daftar': return <DaftarPage />
    case 'login': return <LoginPage />
    case 'keranjang': return U(<CartPage />)
    case 'checkout': return U(<CheckoutPage />)
    case 'bayar': return U(<PayPage />)
    case 'pengajuan-jasa': return U(<ConsultPage />)
    case 'akun':
      if (b === 'pesanan') return U(<OrdersPage />)
      if (b === 'profil') return U(<ProfilePage />)
      if (b === 'pengajuan') return U(<MyConsultations />)
  }
  return <div className="page narrow"><Empty title="Halaman tidak ditemukan"><a className="red" href="#/">Kembali ke beranda</a></Empty></div>
}

export default function App() {
  const { parts, path } = useRoute()
  const session = useSession()
  const user = useCurrentUser()
  const suspended = useDB(d => !!session && session.role === 'user' && d.users.find(u => u.id === session.id)?.status === 'Suspend')

  useEffect(() => {
    const act = () => touch()
    const evs = ['click', 'keydown', 'scroll', 'touchstart']
    evs.forEach(e => window.addEventListener(e, act, { passive: true }))
    expireOrders()
    const t = setInterval(() => { expireOrders(); touch() }, 30_000)
    return () => { evs.forEach(e => window.removeEventListener(e, act)); clearInterval(t) }
  }, [])
  // UC-17: akun yang di-suspend kehilangan akses login seketika
  useEffect(() => { if (suspended) { logout(); alert('Akun Anda dibekukan oleh Administrator.') } }, [suspended])
  // sesi kedaluwarsa / pengguna dihapus
  useEffect(() => { if (session?.role === 'user' && !user) logout() }, [session, user])
  useEffect(() => { if (parts[0] !== undefined) window.scrollTo({ top: 0 }) }, [path]) // eslint-disable-line

  if (parts[0] === 'admin') return <AdminApp />
  return (
    <>
      <DemoBanner />
      <Header />
      <main className={parts[0] ? 'subpage' : ''}><Page /></main>
      <Footer />
    </>
  )
}
