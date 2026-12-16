import { useEffect, useState, type FormEvent } from 'react'
import {
  useDB, update, getDB, uid, rupiah, fmtDate, media, notify, nextInvoice, SHIPPING, CATEGORIES,
  compressImage, type Category, type Order,
} from '../lib/db'
import { useRoute, go, useCurrentUser, makePDF, download, validPhone, strongPassword } from '../lib/app'
import { PageHead, Alert, Field, Empty, Badge, Countdown, Modal } from '../components/ui'

/* ---------- keranjang (UC-08 langkah 1–2, AF-1, AF-2, EF-1) ---------- */
export function addToCart(userId: string, productId: string, qty = 1): string {
  const d = getDB(); const p = d.products.find(x => x.id === productId)
  if (!p) return 'Produk tidak ditemukan.'
  const cur = (d.carts[userId] || []).find(i => i.productId === productId)?.qty || 0
  if (qty < 1 || cur + qty > p.stock) return 'Kuantitas tidak valid / Stok barang tidak mencukupi.'
  update(db => {
    const c = db.carts[userId] || (db.carts[userId] = [])
    const it = c.find(i => i.productId === productId)
    it ? (it.qty += qty) : c.push({ productId, qty })
  })
  return '✓ Ditambahkan ke keranjang.'
}

export function CartPage() {
  const user = useCurrentUser()!
  const cart = useDB(d => d.carts[user.id] || [])
  const products = useDB(d => d.products)
  const [msg, setMsg] = useState('')
  const rows = cart.map(c => ({ ...c, p: products.find(p => p.id === c.productId) })).filter(r => r.p)
  const subtotal = rows.reduce((a, r) => a + r.p!.price * r.qty, 0)
  const setQty = (id: string, q: number) => {
    const p = products.find(x => x.id === id)!
    if (q < 1 || q > p.stock) { setMsg('Kuantitas tidak valid / Stok barang tidak mencukupi.'); return }
    setMsg(''); update(d => { const it = d.carts[user.id].find(i => i.productId === id); if (it) it.qty = q })
  }
  const remove = (id: string) => update(d => { d.carts[user.id] = d.carts[user.id].filter(i => i.productId !== id) })
  return (
    <div className="page">
      <PageHead tag="UC-08 · KERANJANG BELANJA" title="Keranjang" accent="belanja." />
      {msg && <Alert kind="error">{msg}</Alert>}
      {rows.length === 0 ? <Empty title="Keranjang masih kosong"><a className="red small" href="#/katalog">Buka katalog</a></Empty> : (
        <div className="checkout">
          <div className="panel">
            <table className="table">
              <thead><tr><th>Produk</th><th>Harga</th><th>Jumlah</th><th>Subtotal</th><th /></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.productId}>
                    <td><b>{r.p!.name}</b><small className="block muted">{r.p!.sku} · stok {r.p!.stock}</small></td>
                    <td>{rupiah(r.p!.price)}</td>
                    <td><div className="qty"><button onClick={() => setQty(r.productId, r.qty - 1)} aria-label="Kurangi">−</button><output>{r.qty}</output><button onClick={() => setQty(r.productId, r.qty + 1)} aria-label="Tambah">+</button></div></td>
                    <td><b>{rupiah(r.p!.price * r.qty)}</b></td>
                    <td><button className="iconBtn" onClick={() => remove(r.productId)} aria-label="Hapus">×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button className="linkBtn" onClick={() => { if (confirm('Kosongkan seluruh keranjang?')) update(d => { d.carts[user.id] = [] }) }}>Kosongkan Keranjang</button>
          </div>
          <aside className="panel summaryBox">
            <h3>Ringkasan</h3>
            <p><span>Subtotal</span><b>{rupiah(subtotal)}</b></p>
            <p><span>Ongkos kirim</span><b>{rupiah(SHIPPING)}</b></p>
            <p className="total"><span>Total</span><b>{rupiah(subtotal + SHIPPING)}</b></p>
            <a className="red block" href="#/checkout">Lanjut ke Checkout →</a>
          </aside>
        </div>
      )}
    </div>
  )
}

/* ---------- checkout (UC-08 langkah 3–7, AF-3, EF-2) ---------- */
const CHANNELS = [
  { id: 'VA BCA', group: 'Virtual Account' }, { id: 'VA Mandiri', group: 'Virtual Account' }, { id: 'VA BRI', group: 'Virtual Account' },
  { id: 'QRIS', group: 'QRIS' }, { id: 'GoPay', group: 'E-Wallet' }, { id: 'OVO', group: 'E-Wallet' }, { id: 'DANA', group: 'E-Wallet' },
]
export function CheckoutPage() {
  const user = useCurrentUser()!
  const cart = useDB(d => d.carts[user.id] || [])
  const products = useDB(d => d.products)
  const [addr, setAddr] = useState({ recipient: user.name, phone: user.phone, address: user.address })
  const [editAddr, setEditAddr] = useState(false)
  const [channel, setChannel] = useState('')
  const [err, setErr] = useState('')
  const rows = cart.map(c => ({ ...c, p: products.find(p => p.id === c.productId)! })).filter(r => r.p)
  const subtotal = rows.reduce((a, r) => a + r.p.price * r.qty, 0)
  if (!rows.length) return <div className="page"><Empty title="Keranjang kosong"><a href="#/katalog">Buka katalog</a></Empty></div>

  const create = () => {
    if (!channel) { setErr('Pilih kanal pembayaran digital.'); return }
    if (addr.address.trim().length < 8 || !validPhone(addr.phone) || !addr.recipient.trim()) { setErr('Lengkapi alamat pengiriman, nama penerima dan nomor telepon yang valid.'); return }
    const d = getDB()
    const short = rows.find(r => (d.products.find(p => p.id === r.productId)?.stock || 0) < r.qty)
    if (short) { setErr(`Stok barang telah habis: ${short.p.name}.`); setTimeout(() => go('/keranjang'), 1800); return }
    let invoice = ''
    update(db => {
      invoice = nextInvoice(db)
      const now = new Date()
      const code = channel === 'QRIS' ? `QRIS-${invoice}` : channel.startsWith('VA') ? `8808${Math.floor(1e11 + Math.random() * 9e11)}` : `${channel.toUpperCase()}-${Math.floor(1e7 + Math.random() * 9e7)}`
      const order: Order = {
        id: uid(), invoice, userId: user.id, shipping: SHIPPING, total: subtotal + SHIPPING,
        items: rows.map(r => ({ productId: r.productId, name: r.p.name, sku: r.p.sku, price: r.p.price, qty: r.qty })),
        address: addr.address, recipient: addr.recipient, phone: addr.phone, channel, payCode: code,
        status: 'Menunggu Pembayaran', createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 864e5).toISOString(),
        log: [{ at: now.toISOString(), text: `Invoice ${invoice} diterbitkan. Stok dikunci sementara, batas pembayaran 24 jam.` }],
      }
      order.items.forEach(it => { db.products.find(p => p.id === it.productId)!.stock -= it.qty })
      db.orders.unshift(order); db.carts[user.id] = []
      notify(db, user.id, `Invoice ${invoice} menunggu pembayaran (${rupiah(order.total)}).`)
    })
    go(`/bayar/${invoice}`)
  }
  return (
    <div className="page">
      <PageHead tag="UC-08 · CHECKOUT" title="Checkout" accent="pesanan." />
      {err && <Alert kind="error">{err}</Alert>}
      <div className="checkout">
        <div>
          <section className="panel">
            <div className="panelHead"><h3>Alamat pengiriman</h3><button className="linkBtn" onClick={() => setEditAddr(e => !e)}>{editAddr ? 'Selesai' : 'Ubah alamat'}</button></div>
            {editAddr ? (
              <div className="grid2">
                <Field label="Nama penerima"><input value={addr.recipient} onChange={e => setAddr(a => ({ ...a, recipient: e.target.value }))} /></Field>
                <Field label="No. telepon"><input value={addr.phone} onChange={e => setAddr(a => ({ ...a, phone: e.target.value }))} /></Field>
                <div className="span2"><Field label="Alamat lengkap"><textarea rows={2} value={addr.address} onChange={e => setAddr(a => ({ ...a, address: e.target.value }))} /></Field></div>
              </div>
            ) : <p><b>{addr.recipient}</b> · {addr.phone}<br /><span className="muted">{addr.address}</span></p>}
          </section>
          <section className="panel">
            <h3>Kanal pembayaran digital (Payment Gateway)</h3>
            {['Virtual Account', 'QRIS', 'E-Wallet'].map(g => (
              <div key={g} className="payGroup"><small>{g}</small>
                <div className="payOpts">{CHANNELS.filter(c => c.group === g).map(c => <button key={c.id} className={channel === c.id ? 'on' : ''} onClick={() => { setChannel(c.id); setErr('') }}>{c.id}</button>)}</div>
              </div>
            ))}
          </section>
        </div>
        <aside className="panel summaryBox">
          <h3>Ringkasan pesanan</h3>
          {rows.map(r => <p key={r.productId}><span>{r.p.name} × {r.qty}</span><b>{rupiah(r.p.price * r.qty)}</b></p>)}
          <p><span>Ongkos kirim</span><b>{rupiah(SHIPPING)}</b></p>
          <p className="total"><span>Total</span><b>{rupiah(subtotal + SHIPPING)}</b></p>
          <button className="red block" onClick={create}>Buat Pesanan</button>
          <small className="muted">Invoice berformat INV-YYYYMMDD-XXX dengan batas pembayaran 24 jam.</small>
        </aside>
      </div>
    </div>
  )
}

/* ---------- UC-09 Pembayaran Otomatis via Payment Gateway (simulasi) ---------- */
function FakeQR({ seed }: { seed: string }) {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const cells: boolean[] = []; for (let i = 0; i < 625; i++) { h = (h * 1103515245 + 12345) >>> 0; cells.push((h >> 16) % 2 === 0) }
  const finder = (x: number, y: number) => <g key={`${x}${y}`}><rect x={x} y={y} width="7" height="7" fill="#000" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#000" /></g>
  return (
    <svg viewBox="-2 -2 29 29" className="qr" role="img" aria-label="Kode QRIS simulasi">
      <rect x="-2" y="-2" width="29" height="29" fill="#fff" />
      {cells.map((c, i) => c && <rect key={i} x={i % 25} y={Math.floor(i / 25)} width="1" height="1" fill="#000" />)}
      {finder(0, 0)}{finder(18, 0)}{finder(0, 18)}
    </svg>
  )
}

export function markPaid(invoice: string) {
  update(d => {
    const o = d.orders.find(x => x.invoice === invoice)
    if (!o || o.status !== 'Menunggu Pembayaran') return
    const now = new Date().toISOString()
    o.status = 'Lunas / Diproses'; o.paidAt = now; o.receipt = `KW-${invoice.slice(4)}`
    o.log.push({ at: now, text: `Webhook payment gateway: pembayaran ${rupiah(o.total)} via ${o.channel} terverifikasi otomatis. Stok dikurangi permanen, kuitansi ${o.receipt} diterbitkan.` })
    notify(d, o.userId, `Pembayaran ${invoice} berhasil. Pesanan sedang diproses.`)
  })
}

export function PayPage() {
  const { parts } = useRoute()
  const user = useCurrentUser()!
  const order = useDB(d => d.orders.find(o => o.invoice === parts[1] && o.userId === user.id))
  const gatewayDown = useDB(d => d.gatewayDown)
  const [processing, setProcessing] = useState(false)
  const [apiErr, setApiErr] = useState(false)
  if (!order) return <div className="page"><Empty title="Invoice tidak ditemukan"><a href="#/akun/pesanan">Riwayat pesanan</a></Empty></div>
  const expire = () => update(d => {
    const o = d.orders.find(x => x.id === order.id)!
    if (o.status !== 'Menunggu Pembayaran') return
    o.status = 'Dibatalkan'; o.items.forEach(it => { const p = d.products.find(x => x.id === it.productId); if (p) p.stock += it.qty })
    o.log.push({ at: new Date().toISOString(), text: 'Batas waktu pembayaran habis. Pesanan dibatalkan otomatis dan stok dirilis.' })
  })
  const simulate = () => {
    if (gatewayDown) { setApiErr(true); return }
    setProcessing(true)
    setTimeout(() => { markPaid(order.invoice); setProcessing(false) }, 1800)
  }
  if (order.status !== 'Menunggu Pembayaran') return (
    <div className="page narrow">
      <div className="authCard center">
        {order.status === 'Dibatalkan' ? <><h2>Pesanan dibatalkan</h2><p className="muted">Batas waktu pembayaran telah habis dan stok dirilis kembali.</p></> : <>
          <div className="okIcon">✓</div>
          <div className="sectionTag">TRANSAKSI BERHASIL</div>
          <h2>Pembayaran terverifikasi</h2>
          <p className="muted">Invoice <b>{order.invoice}</b> · {rupiah(order.total)} via {order.channel}<br />Status: <Badge s={order.status} /></p>
          <button className="outline" onClick={() => downloadReceipt(order)}>Unduh kuitansi digital (PDF)</button>
        </>}
        <a className="red block" href={`#/akun/pesanan/${order.invoice}`}>Lihat detail pesanan</a>
      </div>
    </div>
  )
  return (
    <div className="page narrow">
      <div className="authCard">
        <div className="sectionTag">UC-09 · PEMBAYARAN DIGITAL</div>
        <h2>Selesaikan pembayaran</h2>
        <Alert kind="warn">Simulasi payment gateway (sandbox). Tidak ada dana yang ditarik. Pada sistem produksi, status lunas dikirim otomatis oleh webhook Midtrans/Xendit melalui HTTPS + signature key.</Alert>
        {apiErr && <Alert kind="error">Gangguan koneksi API payment gateway. Silakan coba ulang beberapa saat lagi. <button className="linkBtn" onClick={() => { setApiErr(false); setTimeout(simulate, 300) }}>Coba ulang</button></Alert>}
        <div className="payBox">
          <p><span>Invoice</span><b>{order.invoice}</b></p>
          <p><span>Total tagihan (terkunci)</span><b className="price">{rupiah(order.total)}</b></p>
          <p><span>Bayar sebelum</span><Countdown to={order.expiresAt} onEnd={expire} /></p>
          <p><span>Kanal</span><b>{order.channel}</b></p>
          {order.channel === 'QRIS' ? <FakeQR seed={order.payCode} /> : <div className="vaCode"><small>{order.channel.startsWith('VA') ? 'Nomor Virtual Account' : 'Kode pembayaran e-wallet'}</small><b className="mono">{order.payCode}</b><button className="linkBtn" onClick={() => navigator.clipboard?.writeText(order.payCode)}>Salin</button></div>}
        </div>
        <button className="red block" disabled={processing} onClick={simulate}>{processing ? 'Menunggu callback payment gateway…' : 'Simulasikan pembayaran berhasil'}</button>
        <div className="actions center"><a className="linkBtn" href="#/akun/pesanan">Bayar nanti (Riwayat Pesanan)</a>
          <button type="button" className="linkBtn" title="Hanya untuk demonstrasi alur kedaluwarsa" onClick={() => { if (confirm('Demo: anggap batas waktu 24 jam sudah habis?')) expire() }}>Demo: simulasikan batas waktu habis</button></div>
      </div>
    </div>
  )
}

function downloadReceipt(o: Order) {
  download(makePDF(`Kuitansi ${o.receipt || ''} - ${o.invoice}`, [
    `Tanggal bayar: ${fmtDate(o.paidAt, true)}`, `Kanal: ${o.channel}`, `Penerima: ${o.recipient} (${o.phone})`, `Alamat: ${o.address}`, '',
    ...o.items.map(i => `${i.name} (${i.sku}) x ${i.qty} = ${rupiah(i.price * i.qty)}`),
    `Ongkos kirim: ${rupiah(o.shipping)}`, `TOTAL: ${rupiah(o.total)}`, '', `Status: ${o.status}`,
  ]), `Kuitansi-${o.invoice}.pdf`)
}

/* ---------- UC-10 Lihat Riwayat & Status Pemesanan Barang ---------- */
export function OrdersPage() {
  const { parts } = useRoute()
  const user = useCurrentUser()!
  const orders = useDB(d => d.orders.filter(o => o.userId === user.id))
  const notices = useDB(d => d.notices.filter(n => n.userId === user.id).slice(0, 6))
  useEffect(() => { if (notices.some(n => !n.read)) update(d => d.notices.forEach(n => { if (n.userId === user.id) n.read = true })) }, []) // eslint-disable-line
  if (parts[2]) return <OrderDetail invoice={parts[2]} />
  return (
    <div className="page">
      <PageHead tag="UC-10 · RIWAYAT PESANAN" title="Riwayat pesanan" accent="saya." />
      {notices.length > 0 && <div className="notices"><b>Notifikasi</b>{notices.map(n => <p key={n.id}><small>{fmtDate(n.at, true)}</small>{n.text}</p>)}</div>}
      {orders.length === 0 ? <Empty title="Belum ada riwayat pemesanan"><a className="red small" href="#/katalog">Mulai belanja</a></Empty> : (
        <div className="panel"><table className="table">
          <thead><tr><th>Invoice</th><th>Tanggal</th><th>Total</th><th>Status</th><th /></tr></thead>
          <tbody>{orders.map(o => (
            <tr key={o.id}><td><b>{o.invoice}</b></td><td>{fmtDate(o.createdAt, true)}</td><td>{rupiah(o.total)}</td><td><Badge s={o.status} /></td>
              <td><a href={`#/akun/pesanan/${o.invoice}`}>Detail →</a></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  )
}

function OrderDetail({ invoice }: { invoice: string }) {
  const user = useCurrentUser()!
  const o = useDB(d => d.orders.find(x => x.invoice === invoice && x.userId === user.id))
  const [refund, setRefund] = useState(false)
  const [reason, setReason] = useState('')
  if (!o) return <div className="page"><Empty title="Pesanan tidak ditemukan" /></div>
  const received = () => update(d => { const x = d.orders.find(y => y.id === o.id)!; x.status = 'Selesai'; x.log.push({ at: new Date().toISOString(), text: 'Pembeli mengonfirmasi pesanan diterima.' }) })
  const submitRefund = () => {
    if (reason.trim().length < 10) return
    update(d => { const x = d.orders.find(y => y.id === o.id)!; x.status = 'Pengajuan Refund / Komplain'; x.refundReason = reason.trim(); x.log.push({ at: new Date().toISOString(), text: `Pengajuan refund/komplain: ${reason.trim()}` }) })
    setRefund(false)
  }
  return (
    <div className="page">
      <a className="back" href="#/akun/pesanan">← Riwayat pesanan</a>
      <div className="panelHead"><h1 className="detailTitle">{o.invoice}</h1><Badge s={o.status} /></div>
      <div className="checkout">
        <div className="panel">
          <table className="table"><thead><tr><th>Produk</th><th>Qty</th><th>Subtotal</th></tr></thead>
            <tbody>{o.items.map(i => <tr key={i.productId}><td>{i.name}<small className="block muted">{i.sku}</small></td><td>{i.qty}</td><td>{rupiah(i.price * i.qty)}</td></tr>)}</tbody></table>
          <h3>Riwayat status</h3>
          <ol className="timeline">{o.log.map((l, k) => <li key={k}><small>{fmtDate(l.at, true)}</small>{l.text}</li>)}</ol>
        </div>
        <aside className="panel summaryBox">
          <p><span>Total</span><b>{rupiah(o.total)}</b></p>
          <p><span>Kanal</span><b>{o.channel}</b></p>
          <p><span>Penerima</span><b>{o.recipient}</b></p>
          <p className="muted">{o.address}</p>
          <p><span>Ekspedisi</span><b>{o.courier || '—'}</b></p>
          <p><span>No. resi</span><b className="mono">{o.resi || '—'}</b></p>
          {o.status === 'Menunggu Pembayaran' && <a className="red block" href={`#/bayar/${o.invoice}`}>Bayar sekarang</a>}
          {o.status === 'Dikirim' && <button className="red block" onClick={received}>Pesanan Diterima</button>}
          {['Lunas / Diproses', 'Dikirim', 'Selesai'].includes(o.status) && <button className="outline block" onClick={() => setRefund(true)}>Ajukan Refund / Komplain</button>}
          {o.receipt && <button className="linkBtn" onClick={() => downloadReceipt(o)}>Unduh kuitansi</button>}
        </aside>
      </div>
      {refund && (
        <Modal title="Ajukan refund / komplain" onClose={() => setRefund(false)}>
          <Field label="Alasan pengajuan (min. 10 karakter)"><textarea rows={4} value={reason} onChange={e => setReason(e.target.value)} /></Field>
          <button className="red block" disabled={reason.trim().length < 10} onClick={submitRefund}>Kirim pengajuan</button>
        </Modal>
      )}
    </div>
  )
}

/* ---------- UC-07 Kelola Profil Pelanggan ---------- */
export function ProfilePage() {
  const user = useCurrentUser()!
  const [v, setV] = useState({ name: user.name, phone: user.phone, address: user.address })
  const [msg, setMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null)
  const [pw, setPw] = useState({ old: '', next: '' })
  const [pwMsg, setPwMsg] = useState<{ k: 'ok' | 'error'; t: string } | null>(null)
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!v.name.trim() || !v.phone.trim() || !v.address.trim()) { setMsg({ k: 'error', t: 'Harap isi bidang wajib.' }); return }
    if (!validPhone(v.phone)) { setMsg({ k: 'error', t: 'Nomor telepon tidak valid.' }); return }
    update(d => Object.assign(d.users.find(u => u.id === user.id)!, { name: v.name.trim(), phone: v.phone, address: v.address.trim() }))
    setMsg({ k: 'ok', t: 'Perubahan profil disimpan.' })
  }
  const photo = async (f?: File) => {
    if (!f) return
    if (!/^image\/(jpeg|png)$/.test(f.type) || f.size > 2 * 1024 * 1024) { setMsg({ k: 'error', t: 'Ukuran foto maksimal 2MB dengan format JPG atau PNG.' }); return }
    const data = await compressImage(f, 320)
    update(d => { d.users.find(u => u.id === user.id)!.photo = data })
    setMsg({ k: 'ok', t: 'Foto profil diperbarui.' })
  }
  const [showPw, setShowPw] = useState(false)
  const changePw = (e: FormEvent) => {
    e.preventDefault()
    if (pw.old !== user.password) { setPwMsg({ k: 'error', t: 'Kata sandi lama salah.' }); return }
    if (!strongPassword(pw.next)) { setPwMsg({ k: 'error', t: 'Kata sandi baru minimal 8 karakter, kombinasi huruf dan angka.' }); return }
    update(d => { d.users.find(u => u.id === user.id)!.password = pw.next }); setPw({ old: '', next: '' }); setPwMsg({ k: 'ok', t: 'Kata sandi berhasil diperbarui.' })
  }
  return (
    <div className="page">
      <PageHead tag="UC-07 · PROFIL SAYA" title="Profil" accent="pelanggan." />
      <div className="checkout">
        <form className="panel" onSubmit={save} noValidate>
          {msg && <Alert kind={msg.k}>{msg.t}</Alert>}
          <div className="avatarRow">
            {user.photo ? <img className="avatar" src={media(user.photo)} alt="Foto profil" /> : <i className="avatar">{user.name[0]}</i>}
            <label className="outline small">Unggah foto (JPG/PNG ≤2MB)<input type="file" accept="image/jpeg,image/png" hidden onChange={e => photo(e.target.files?.[0])} /></label>
          </div>
          <Field label="Email (tidak dapat diubah tanpa konfirmasi ulang)"><input value={user.email} disabled /></Field>
          <Field label="Nama lengkap *"><input value={v.name} onChange={e => setV(s => ({ ...s, name: e.target.value }))} /></Field>
          <Field label="No. telepon / WhatsApp *"><input value={v.phone} onChange={e => setV(s => ({ ...s, phone: e.target.value }))} /></Field>
          <Field label="Alamat pengiriman utama *"><textarea rows={3} value={v.address} onChange={e => setV(s => ({ ...s, address: e.target.value }))} /></Field>
          <button className="red" type="submit">Simpan Perubahan</button>
        </form>
        <form className="panel" onSubmit={changePw}>
          <h3>Ubah kata sandi</h3>
          {pwMsg && <Alert kind={pwMsg.k}>{pwMsg.t}</Alert>}
          <Field label="Kata sandi lama"><input type={showPw ? 'text' : 'password'} value={pw.old} onChange={e => setPw(s => ({ ...s, old: e.target.value }))} /></Field>
          <Field label="Kata sandi baru" hint="Min. 8 karakter, huruf + angka"><input type={showPw ? 'text' : 'password'} value={pw.next} onChange={e => setPw(s => ({ ...s, next: e.target.value }))} /></Field>
          <label className="showPw">
            <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} />
            <span>Tampilkan kata sandi</span>
          </label>
          <button className="outline" type="submit">Perbarui kata sandi</button>
        </form>
      </div>
    </div>
  )
}

/* ---------- UC-11 Pengajuan Konsultasi Jasa ---------- */
const SCALES = ['Rumah/Residensial', 'Gedung/Komersial', 'Perusahaan/Pabrik/Industri']
const minSurvey = () => { const d = new Date(); d.setDate(d.getDate() + 2); d.setHours(8, 0, 0, 0); return d }
const toLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)

export function ConsultPage() {
  const { query } = useRoute()
  const user = useCurrentUser()!
  const initial = CATEGORIES.includes(query.get('bidang') as Category) ? query.get('bidang') as Category : ''
  const [v, setV] = useState({ category: initial as Category | '', scale: '', spec: '', location: user.address, survey: '' })
  const [file, setFile] = useState<File | null>(null)
  const [err, setErr] = useState<Record<string, string>>({})
  const [done, setDone] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!v.category) er.category = 'Pilih kategori bidang jasa.'
    if (!v.scale) er.scale = 'Pilih skala proyek.'
    if (v.spec.trim().length < 20) er.spec = 'Jelaskan spesifikasi teknis minimal 20 karakter.'
    if (v.location.trim().length < 5) er.location = 'Isi lokasi proyek.'
    const min = minSurvey(); min.setHours(0, 0, 0, 0)
    if (!v.survey || new Date(v.survey) < min) er.survey = 'Usulan tanggal survei minimal H+2 dari hari ini.'
    if (file && (!/\.(pdf|zip)$/i.test(file.name) || file.size > 10 * 1024 * 1024)) er.file = 'Berkas penunjang harus PDF/ZIP maksimal 10MB.'
    setErr(er)
    if (Object.keys(er).length) return
    const code = `KJ-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(getDB().consultations.length + 1).padStart(3, '0')}`
    update(d => {
      d.consultations.unshift({
        id: uid(), code, userId: user.id, category: v.category as Category, scale: v.scale, spec: v.spec.trim(), location: v.location.trim(),
        attachment: file ? { name: file.name, size: file.size } : undefined, surveyDate: new Date(v.survey).toISOString(),
        status: 'Menunggu Peninjauan Administrator', createdAt: new Date().toISOString(),
        log: [{ at: new Date().toISOString(), text: 'Pengajuan dikirim, menunggu peninjauan Administrator.' }],
      })
      notify(d, user.id, `Pengajuan jasa ${code} diterima dan menunggu peninjauan.`)
    })
    setDone(code)
  }
  if (done) return (
    <div className="page narrow"><div className="authCard center">
      <div className="okIcon">✓</div><h2>Pengajuan jasa tersimpan</h2>
      <p className="muted">Kode pengajuan <b>{done}</b> berstatus <Badge s="Menunggu Peninjauan Administrator" />.</p>
      <a className="red block" href="#/akun/pengajuan">Lihat pengajuan saya</a>
      <button type="button" className="linkBtn" onClick={() => { setDone(''); setFile(null); setErr({}); setV({ category: '', scale: '', spec: '', location: user.address, survey: '' }) }}>+ Buat pengajuan lain</button>
    </div></div>
  )
  return (
    <div className="page">
      <PageHead tag="UC-11 · PENGAJUAN KONSULTASI JASA" title="Pengajuan" accent="konsultasi jasa.">Isi kebutuhan proyek Anda dalam satu alur: bidang, skala, spesifikasi, dokumen penunjang dan jadwal survei.</PageHead>
      <form className="panel consultForm" onSubmit={submit} noValidate>
        <div className="step"><b>1</b><div><h3>Kategori bidang jasa</h3>
          <div className="choice">{CATEGORIES.map(c => <button type="button" key={c} className={v.category === c ? 'on' : ''} onClick={() => setV(s => ({ ...s, category: c }))}>{c}</button>)}</div>
          {err.category && <small className="err">{err.category}</small>}</div></div>
        <div className="step"><b>2</b><div><h3>Skala proyek</h3>
          <div className="choice">{SCALES.map(c => <button type="button" key={c} className={v.scale === c ? 'on' : ''} onClick={() => setV(s => ({ ...s, scale: c }))}>{c}</button>)}</div>
          {err.scale && <small className="err">{err.scale}</small>}</div></div>
        <div className="step"><b>3</b><div><h3>Spesifikasi & dokumen</h3>
          <Field label="Detail spesifikasi teknis *" error={err.spec}><textarea rows={4} value={v.spec} onChange={e => setV(s => ({ ...s, spec: e.target.value }))} placeholder="Contoh: overhaul genset Perkins 500 kVA, unit mati setelah 8.000 jam operasi…" /></Field>
          <Field label="Lokasi proyek *" error={err.location}><input value={v.location} onChange={e => setV(s => ({ ...s, location: e.target.value }))} /></Field>
          <Field label="Berkas penunjang (opsional, PDF/ZIP maks. 10MB)" error={err.file}><input type="file" accept=".pdf,.zip" onChange={e => setFile(e.target.files?.[0] || null)} /></Field>
        </div></div>
        <div className="step"><b>4</b><div><h3>Usulan jadwal survei lapangan</h3>
          <Field label="Tanggal & waktu (minimal H+2)" error={err.survey}><input type="datetime-local" min={toLocal(minSurvey())} value={v.survey} onChange={e => setV(s => ({ ...s, survey: e.target.value }))} /></Field>
        </div></div>
        <button className="red" type="submit">Kirim Pengajuan Jasa →</button>
      </form>
    </div>
  )
}

export function MyConsultations() {
  const user = useCurrentUser()!
  const list = useDB(d => d.consultations.filter(c => c.userId === user.id))
  return (
    <div className="page">
      <PageHead tag="PENGAJUAN SAYA" title="Status pengajuan" accent="konsultasi jasa." />
      <div className="actions"><a className="red small" href="#/pengajuan-jasa">+ Pengajuan baru</a></div>
      {list.length === 0 ? <Empty title="Belum ada pengajuan jasa" /> : list.map(c => (
        <article key={c.id} className="panel consultCard">
          <div className="panelHead"><h3>{c.code} · {c.category}</h3><Badge s={c.status} /></div>
          <p className="muted">{c.scale} · {c.location}</p>
          <p>{c.spec}</p>
          <dl className="facts">
            <div><dt>Usulan survei</dt><dd>{fmtDate(c.surveyDate, true)}</dd></div>
            <div><dt>Jadwal dikonfirmasi</dt><dd>{c.confirmedDate ? fmtDate(c.confirmedDate, true) : '—'}</dd></div>
            <div><dt>Tim teknisi</dt><dd>{c.team?.join(', ') || '—'}</dd></div>
            <div><dt>Dokumen RAB</dt><dd>{c.rab ? (c.rab.data ? <button className="linkBtn" onClick={() => download(c.rab!.data!, c.rab!.name)}>{c.rab.name}</button> : c.rab.name) : '—'}</dd></div>
          </dl>
          {c.rejectReason && <Alert kind="error">Alasan penolakan: {c.rejectReason}</Alert>}
          {c.adminNote && <Alert kind="info">{c.adminNote}</Alert>}
        </article>
      ))}
    </div>
  )
}
