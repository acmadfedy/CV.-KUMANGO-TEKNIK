import { useState, type ReactNode } from 'react'
import AnatomyExplorer from '../AnatomyExplorer'
import { GensetFrame, useGenset } from '../GensetFrame'
import { useDB, media, rupiah } from '../lib/db'
import { go } from '../lib/app'
import { icons as uiIcons } from '../components/ui'

const BASE = import.meta.env.BASE_URL
const img = (n: string) => `${BASE}photos/${n}.jpg`

const services = [
  { name: 'Engineering', icon: 'Engineering', photo: 'engineering', desc: 'Service, overhaul genset dan rewinding generator.', detail: 'Service dan overhaul genset, rewinding rotor dan stator generator, perawatan mesin serta dukungan engineering untuk menjaga operasional tetap berjalan.', points: ['Service & overhaul genset', 'Rewinding generator', 'Perawatan mesin & kompresor'] },
  { name: 'Electrical', icon: 'Electrical', photo: 'electrical', desc: 'Panel, ATS, AVR, grounding dan sistem proteksi.', detail: 'Instalasi dan pemeliharaan panel listrik, ATS, AVR, kubikel, kapasitor bank, grounding dan arester penangkal petir.', points: ['Panel, ATS, AVR & kubikel', 'Kapasitor bank', 'Grounding & arester'] },
  { name: 'Mechanical', icon: 'Mechanical', photo: 'mechanical', desc: 'HVAC, chiller, cold storage dan sistem proteksi kebakaran.', detail: 'HVAC, chiller, cold storage dan cold room, AHU, FCU, split duct, serta sistem keamanan seperti fire alarm, hydrant, sprinkler dan gas detector.', points: ['HVAC, chiller & cold storage', 'AHU, FCU & split duct', 'Fire alarm, hydrant & sprinkler'] },
  { name: 'Civil Work', icon: 'Civil Work', photo: 'civil', desc: 'Renovasi, plumbing dan pekerjaan sipil fasilitas.', detail: 'Pekerjaan sipil, renovasi kantor, plumbing dan konstruksi pendukung fasilitas perusahaan, instansi dan industri.', points: ['Renovasi & konstruksi', 'Plumbing', 'Pekerjaan lantai & fasilitas'] },
]

const icons: Record<string, ReactNode> = {
  Engineering: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.4" /><path d="M12 2.5v3.1M12 18.4v3.1M2.5 12h3.1M18.4 12h3.1M5.3 5.3l2.200 2.200M16.500 16.500l2.200 2.200M18.700 5.300l-2.200 2.200M7.500 16.500l-2.200 2.200" /></svg>,
  Electrical: <svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" /></svg>,
  Mechanical: <svg viewBox="0 0 24 24"><path d="M21 6.500a5 5 0 0 1-6.700 4.700L7 18.500a2 2 0 0 1-3-3l7.300-7.300A5 5 0 0 1 17.500 2l-3 3 .5 3.500L18.500 9l2.500-2.500Z" /></svg>,
  'Civil Work': <svg viewBox="0 0 24 24"><path d="M3 18h18v2H3v-2Zm2-2a7 7 0 0 1 14 0H5Zm5-11h4v3h-4V5Z" /></svg>,
}

const experience = [
  { title: 'Genset & generator', items: ['Rewinding generator 1 MW — PT Halliburton, Duri', 'Overhaul genset 750 kVA — PT Graha Pena Riau', 'Service & overhaul genset — PT EMP Tonga, RS Surya Insan, PT Cipta Bangun Abadi', 'Service & rewinding generator — PT Perkasa Beton, PT Benvors Sarana Utama', 'Service turbin, doser dan exhaust genset — PT PJB'] },
  { title: 'Kelistrikan & proteksi', items: ['Grounding & arester — PT Andritz Pulp & Paper, UIN Suska, PT Indo Truck Utama, PT Indomarco Prismatama', 'Perbaikan ATS — Universitas Terbuka Pekanbaru', 'Instalasi panel & service genset — Dinas Perhubungan UPTPP Wil. II', 'Barrier gate, grounding dan LAN surge arrester parkir — PT Graha Pena Riau'] },
  { title: 'Sipil, HVAC & fasilitas', items: ['Service & civil work — UIN Suska, Pengadilan Agama, UNRI, KKP, BPKP, Bank BTN, BTPN dan BRI', 'Service genset, civil work, AC & listrik — PT Sejahtera Buana Trada dan cabang', 'Instalasi listrik & kompresor — PT Indo Truck Utama', 'Plumbing UIN Suska dan renovasi office Orico Balimor Finance, Sudirman City Square'] },
]

const clients = ['UIN Suska Riau', 'BPMP Riau', 'Universitas Terbuka', 'BPKP', 'Graha Pena Jawa Pos', 'PT Agung Automall', 'PT Karya Trans Niaga', 'PT Sejahtera Buana Trada', 'PT Suka Fajar', 'Dinas Lingkungan Hidup', 'PT Indo Truck Utama', 'PDAM', 'EMP', 'PT Tri Pakarta', 'PT Indomarco Prismatama', 'DJPb', 'Pengadilan Agama Pekanbaru', 'Orico Balimor Finance', 'PT Andritz Pulp & Paper', 'PT Mayora Indah Tbk', 'Halliburton', 'PT Golden Pratama', 'PT Capella Multidana', 'PT Indo Teknik Industri', 'Kanwil DJPb']


export default function Home() {
  const [serviceDetail, setServiceDetail] = useState<string | null>(null)
  const hero = useGenset(true)
  const CONTACT = useDB(d => d.company)
  const projects = useDB(d => d.projects)
  const products = useDB(d => d.products)

  const scroll = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  const openForm = (service: string) => go(`/pengajuan-jasa?bidang=${encodeURIComponent(service === 'Civil Work' ? 'Civil' : service)}`)

  return (
    <>
      <main id="home" className="home">
        <section className="hero">
          <div className="heroBg" aria-hidden="true">
            <svg className="truss" viewBox="0 0 1200 420" preserveAspectRatio="none">
              <g fill="none" stroke="#3b6fb6" strokeOpacity=".22" strokeWidth="2">
                <path d="M420 0 640 150 1200 40M520 0 700 120 1200 0M300 0 560 200 1200 120M700 120 760 0M900 70 960 0M1040 52 1090 0" />
                <path d="M0 40 420 0M0 140 560 200M0 260 560 200" strokeOpacity=".12" />
              </g>
            </svg>
            <div className="windows" />
            <div className="ribbon r1" /><div className="ribbon r2" /><div className="ribbon r3" />
            <div className="floor" />
          </div>

          <div className="heroText">
            <p className="eyebrow"><i />CV. KUMANGO TEKNIK · PEKANBARU, RIAU</p>
            <h1>KUMANGO</h1>
            <p className="pillars"><span>Engineering</span><span>Electrical</span><span>Mechanical</span><span>Civil Work</span></p>
            <span className="bar"><i /><i /></span>
            <p className="sub">Solusi teknis yang andal untuk industri, instansi dan perkantoran: dari service genset sampai konstruksi sipil, dikerjakan tuntas dan tepat waktu.</p>
            <div className="actions">
              <button className="red" onClick={() => scroll('services')}>Jelajahi Layanan <span>→</span></button>
              <button className="outline" onClick={() => scroll('projects')}>Dokumentasi <span>→</span></button>
            </div>
            <dl className="stats">
              <div><dt>2019</dt><dd>Berdiri</dd></div>
              <div><dt>4</dt><dd>Bidang layanan</dd></div>
              <div><dt>20+</dt><dd>Pengalaman proyek</dd></div>
            </dl>
          </div>

          <div className="machine">
            <GensetFrame frame={hero.frame} send={hero.send} className="heroFrame" title="Genset diesel 3D interaktif: seret untuk memutar, scroll untuk zoom" />
            <div className="machineBar" role="group" aria-label="Kontrol genset 3D">
              <span className="live"><i className={hero.state.running ? 'on' : ''} />{hero.state.running ? 'Mesin menyala' : 'Standby'}</span>
              <button onClick={() => hero.send('run', !hero.state.running)}>{hero.state.running ? 'Ⅱ Hentikan' : '▷ Jalankan'}</button>
              <button onClick={() => hero.send('doors', !hero.state.open)}>{hero.state.open ? 'Tutup pintu' : 'Buka pintu'}</button>
              <button onClick={() => hero.send('reset', '')}>↺ Reset</button>
            </div>
            <p className="machineHint">Seret untuk memutar · Scroll untuk zoom · <a href="#genset" onClick={e => { e.preventDefault(); scroll('genset') }}>Jelajahi anatomi genset</a></p>
          </div>
        </section>

        <section className="strip" aria-label="Ringkasan bidang layanan">
          <h2><i className="mini" />Solusi engineering yang dibangun untuk <em>keandalan</em></h2>
          <div className="stripCards">
            {services.map(s => (
              <button key={s.name} className="stripCard" onClick={() => setServiceDetail(s.name)}>
                <span className="stripHead">{icons[s.icon]}<b>{s.name}</b></span>
                <img src={img(s.photo)} alt={`Dokumentasi pekerjaan ${s.name}`} loading="lazy" />
              </button>
            ))}
          </div>
        </section>

        <section className="company section" id="company">
          <div className="sectionTag">01 — PROFIL PERUSAHAAN</div>
          <div className="two">
            <h2>Teknik yang tumbuh.<br /><em>Solusi yang bekerja.</em></h2>
            <div>
              <p>Kumango Teknik berawal dari bengkel kecil yang melayani service dan perbaikan genset. Seiring bertambahnya kebutuhan pelanggan, kami tumbuh menjadi kontraktor umum yang menangani pekerjaan engineering, kelistrikan, mekanikal dan sipil.</p>
              <p>CV. Kumango Teknik berdiri pada 2 Februari 2019, mulai beroperasi sehari setelahnya, dan berkantor di Pekanbaru, Provinsi Riau.</p>
            </div>
          </div>
          <div className="vision">
            <article>
              <div className="sectionTag">VISI</div>
              <h3>Menjadi perusahaan engineering, mechanical, electrical dan civil work yang terpercaya dan terdepan di Indonesia.</h3>
              <p>Memberikan pelayanan jasa yang berkualitas.</p>
            </article>
            <article>
              <div className="sectionTag">MISI</div>
              <ul>
                <li>Menjadi mitra yang baik, bertanggung jawab dan terpercaya bagi rekan bisnis.</li>
                <li>Memberi kepuasan pelanggan dengan menjaga kualitas, harga dan waktu pengerjaan.</li>
                <li>Menciptakan kondisi terbaik bagi karyawan untuk bertumbuh dan berprestasi.</li>
                <li>Meningkatkan keuntungan perusahaan secara berkelanjutan.</li>
              </ul>
            </article>
          </div>
          <div className="structure">
            <div className="sectionTag">STRUKTUR PERUSAHAAN</div>
            <div className="structureRow">
              <div><b>Direktur</b><span>Zalta Arman</span></div>
              <div><b>HRD</b><span>Lisma Yanti</span></div>
              <div><b>Administrasi</b><span>Ilham</span></div>
            </div>
            <p className="muted">Tim teknisi lintas bidang mendukung pekerjaan Engineering, Electrical, Generator, HVAC dan Civil Work.</p>
            <div className="actions"><a className="red" href="#/profil">Profil & Legalitas lengkap →</a><a className="outline" href="#/sertifikasi">Sertifikasi & Data Teknisi →</a></div>
          </div>
        </section>

        <section id="services" className="section services">
          <div className="sectionTag">02 — BIDANG LAYANAN</div>
          <h2>Keahlian untuk<br /><em>setiap kebutuhan.</em></h2>
          <div className="cards">
            {services.map((s, i) => (
              <article key={s.name} className="service" onClick={() => setServiceDetail(s.name)}>
                <span className="ico">{icons[s.icon]}</span>
                <span className="num">0{i + 1}</span>
                <h3>{s.name}</h3>
                <p>{s.desc}</p>
                <ul>{s.points.map(p => <li key={p}>{p}</li>)}</ul>
                <span className="more">Detail layanan →</span>
              </article>
            ))}
          </div>
          <AnatomyExplorer />
        </section>

        <section id="projects" className="section">
          <div className="sectionTag">03 — PENGALAMAN &amp; DOKUMENTASI</div>
          <h2>Pengalaman di<br /><em>berbagai sektor.</em></h2>
          <p className="introText">Dari pabrik dan perkantoran hingga rumah sakit, kampus dan instansi pemerintah, berikut dokumentasi pekerjaan dan pengalaman yang telah kami tangani.</p>
          <div className="gallery">
            {projects.slice(0, 8).map((p, i) => (
              <a className="galleryTile" key={p.id} href={`#/portofolio/${p.id}`}>
                <div className="shot"><img src={media(p.photos[0])} alt={p.title} loading="lazy" /><b>0{i + 1}</b></div>
                <figcaption><span>{p.category}</span><h3>{p.title}</h3></figcaption>
              </a>
            ))}
          </div>
          <div className="actions center"><a className="red" href="#/portofolio">Lihat semua portofolio →</a></div>
          <div className="experience">
            <h3>Pengalaman pekerjaan</h3>
            <div className="expGrid">
              {experience.map(g => (
                <div key={g.title}><h4>{g.title}</h4><ul>{g.items.map(x => <li key={x}>{x}</li>)}</ul></div>
              ))}
            </div>
          </div>
          <div className="clients">
            <div className="sectionTag">RELASI PERUSAHAAN</div>
            <p className="muted">Dipercaya oleh instansi pemerintah, institusi pendidikan dan perusahaan di berbagai sektor.</p>
            <ul>{clients.map(c => <li key={c}>{c}</li>)}</ul>
          </div>
        </section>

        <section id="products" className="section productsSection">
          <div className="sectionTag">04 — PRODUK</div>
          <h2>Produk &amp;<br /><em>peralatan teknis.</em></h2>
          <p className="introText">Belanja peralatan dan part teknik secara online, lengkap dengan stok, keranjang dan pembayaran digital.</p>
          <div className="products">
            {products.slice(0, 5).map((p, i) => (
              <a className="product" key={p.id} href={`#/katalog/barang/${p.id}`}>
                <div className="productImg">{p.photo ? <img src={media(p.photo)} alt="" /> : <div className="productShape">{uiIcons[p.icon]}</div>}<span>{p.category}</span><em>0{i + 1}</em></div>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <span className="priceLine"><b>{rupiah(p.price)}</b><i className={p.stock > 0 ? 'ok' : 'no'}>{p.stock > 0 ? 'Tersedia' : 'Habis'}</i></span>
              </a>
            ))}
          </div>
          <div className="actions center"><a className="red" href="#/katalog">Buka katalog barang & jasa →</a></div>
        </section>

        <section id="contact" className="section contact">
          <div className="sectionTag">05 — KONTAK</div>
          <div className="two">
            <div>
              <h2>Mari diskusikan<br /><em>kebutuhan Anda.</em></h2>
              <p>Ceritakan kebutuhan proyek atau perawatan Anda. Tim Kumango Teknik siap membantu dengan konsultasi teknis dan penawaran.</p>
            </div>
            <div className="contactInfo">
              <h3>CV. Kumango Teknik</h3>
              <p><b>Alamat</b>{CONTACT.address}</p>
              <p><b>Telepon / WhatsApp</b><a href={`tel:+${CONTACT.wa}`}>{CONTACT.phone}</a></p>
              <p><b>Email</b><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
              <p><b>Website</b>{CONTACT.web}</p>
              <button className="red" onClick={() => openForm('Engineering')}>Form Konsultasi →</button>
            </div>
          </div>
        </section>
      </main>

      {serviceDetail && (() => {
        const s = services.find(x => x.name === serviceDetail)!
        return (
          <div className="modal" onClick={() => setServiceDetail(null)}>
            <div className="dialog" role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
              <button className="close" aria-label="Tutup" onClick={() => setServiceDetail(null)}>×</button>
              <img className="dialogImg" src={img(s.photo)} alt={`Dokumentasi ${s.name}`} />
              <div className="sectionTag">DETAIL LAYANAN</div>
              <h2>{s.name}</h2>
              <p>{s.detail}</p>
              <button className="red" onClick={() => { setServiceDetail(null); openForm(s.name) }}>Ajukan konsultasi →</button>
            </div>
          </div>
        )
      })()}

    </>
  )
}
