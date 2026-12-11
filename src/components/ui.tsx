import { useEffect, useState, type ReactNode } from 'react'

export function PageHead({ tag, title, accent, children }: { tag: string; title: string; accent?: string; children?: ReactNode }) {
  return (
    <header className="pageHead">
      <div className="sectionTag">{tag}</div>
      <h1>{title}{accent && <><br /><em>{accent}</em></>}</h1>
      {children && <div className="introText">{children}</div>}
    </header>
  )
}

export function Alert({ kind = 'info', children }: { kind?: 'info' | 'error' | 'ok' | 'warn'; children: ReactNode }) {
  return <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>
}

export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className={`field ${error ? 'hasErr' : ''}`}>
      <span>{label}</span>
      {children}
      {hint && !error && <small className="hint">{hint}</small>}
      {error && <small className="err">{error}</small>}
    </label>
  )
}

export function Modal({ onClose, title, children, wide }: { onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="modal" onClick={onClose}>
      <div className={`dialog ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <button className="close" aria-label="Tutup" onClick={onClose}>×</button>
        <h2 className="dialogTitle">{title}</h2>
        {children}
      </div>
    </div>
  )
}

const statusTone: Record<string, string> = {
  'Menunggu Pembayaran': 'amber', 'Lunas / Diproses': 'blue', 'Dikirim': 'violet', 'Selesai': 'green',
  'Pengajuan Refund / Komplain': 'red', 'Dana Dikembalikan (Refunded)': 'grey', 'Dibatalkan': 'grey',
  'Menunggu Peninjauan Administrator': 'amber', 'Jadwal Survei Dikonfirmasi': 'blue', 'Penyesuaian Jadwal': 'amber',
  'Survei Disetujui / RAB Diterbitkan': 'violet', 'Ditolak': 'red', 'Aktif': 'green', 'Suspend': 'red', 'Tersedia': 'green', 'Habis': 'red',
}
export const Badge = ({ s }: { s: string }) => <span className={`badge tone-${statusTone[s] || 'grey'}`}>{s}</span>

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><b>{title}</b>{children}</div>
}

export function Countdown({ to, onEnd }: { to: string; onEnd?: () => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const left = new Date(to).getTime() - now
  useEffect(() => { if (left <= 0) onEnd?.() }, [left <= 0]) // eslint-disable-line
  if (left <= 0) return <b>Kedaluwarsa</b>
  const h = Math.floor(left / 3.6e6), m = Math.floor(left / 6e4) % 60, s = Math.floor(left / 1000) % 60
  return <b className="mono">{String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</b>
}

export const icons: Record<string, ReactNode> = {
  Engineering: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.4" /><path d="M12 2.5v3.1M12 18.4v3.1M2.5 12h3.1M18.4 12h3.1M5.3 5.3l2.2 2.2M16.5 16.5l2.2 2.2M18.7 5.3l-2.2 2.2M7.5 16.5l-2.2 2.2" /></svg>,
  Electrical: <svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" /></svg>,
  Mechanical: <svg viewBox="0 0 24 24"><path d="M21 6.5a5 5 0 0 1-6.7 4.7L7 18.5a2 2 0 0 1-3-3l7.3-7.3A5 5 0 0 1 17.5 2l-3 3 .5 3.5L18.5 9l2.5-2.5Z" /></svg>,
  Civil: <svg viewBox="0 0 24 24"><path d="M3 18h18v2H3v-2Zm2-2a7 7 0 0 1 14 0H5Zm5-11h4v3h-4V5Z" /></svg>,
  battery: <svg viewBox="0 0 24 24"><rect x="3" y="7" width="16" height="11" rx="1.5" /><path d="M7 7V5h2v2M13 7V5h2v2M21 11v3M8 12.5h3M14 11v3M12.5 12.5h3" /></svg>,
  gear: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="6.6" /><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8" /></svg>,
  bolt: <svg viewBox="0 0 24 24"><path d="M13.2 2.5 4.8 13.4h6l-1 8.1 8.4-10.9h-6z" /></svg>,
  gate: <svg viewBox="0 0 24 24"><rect x="3" y="9" width="4" height="11" /><path d="M7 11.5h14v3H7zM10 11.5l2 3M14 11.5l2 3M18 11.5l2 3" /></svg>,
  camera: <svg viewBox="0 0 24 24"><path d="M3 8.5 15 5l2 6-12 3.5zM17 8.5l3.5-1.2v4.2L17.6 11M8 13.5V19M5 19h6" /></svg>,
}
icons['Civil Work'] = icons.Civil
