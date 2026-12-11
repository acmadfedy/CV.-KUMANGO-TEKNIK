import { useState } from 'react'
import { GensetFrame, useGenset } from './GensetFrame'

const parts = [
  { id: 'engine', name: 'Engine diesel', tag: '01 / SUMBER TENAGA', text: 'Mengubah energi pembakaran solar menjadi putaran mekanis yang menggerakkan alternator.' },
  { id: 'alt', name: 'Alternator', tag: '02 / KONVERSI ENERGI', text: 'Mengubah putaran mekanis dari engine menjadi energi listrik melalui induksi elektromagnetik.' },
  { id: 'rad', name: 'Radiator', tag: '03 / MANAJEMEN TERMAL', text: 'Melepas panas dari cairan pendingin mesin. Kipas membantu mengalirkan udara melewati inti radiator.' },
  { id: 'doorL', name: 'Panel kontrol', tag: '04 / KENDALI SISTEM', text: 'Antarmuka untuk memantau kondisi unit dan menjalankan perintah start, stop dan emergency stop.' },
  { id: 'bat', name: 'Aki starter', tag: '05 / DAYA AWAL', text: 'Menyediakan listrik untuk motor starter dan rangkaian kontrol saat mesin dihidupkan.' },
  { id: 'exh', name: 'Sistem exhaust', tag: '06 / SALURAN BUANG', text: 'Mengalirkan gas buang melalui knalpot dan peredam suara menuju saluran pembuangan.' },
]

export default function AnatomyExplorer() {
  const { frame, state, send } = useGenset()
  const [selected, setSelected] = useState('engine')
  const part = parts.find(p => p.id === selected) || parts[0]
  const anatomy = state.exploded

  const pick = (id: string) => { setSelected(id); send('mode', 'anatomy'); send('select', id) }
  const mode = (m: 'overview' | 'anatomy') => { send('mode', m); if (m === 'anatomy') send('select', selected) }

  return (
    <div className="lab" id="genset">
      <div className="labBar">
        <div className="labTitle"><i className={state.ready ? 'on' : ''} /> Kumango / Interactive Lab <span>— Anatomi genset diesel</span></div>
        <div className="seg" role="group" aria-label="Mode tampilan genset">
          <button aria-pressed={!anatomy} onClick={() => mode('overview')}>Overview</button>
          <button aria-pressed={anatomy} onClick={() => mode('anatomy')}>Anatomi motion</button>
        </div>
      </div>
      <div className="labGrid">
        <aside className="labSide">
          <p className="mono">MENGENAL KOMPONEN UTAMA</p>
          <h3>Setiap bagian.<br /><span>Satu pergerakan.</span></h3>
          <p className="labLead">Pilih komponen untuk melihat perannya, atau pisahkan susunan mesin dengan mode anatomi.</p>
          <div className="partList" role="group" aria-label="Komponen genset">
            {parts.map((p, i) => (
              <button key={p.id} aria-pressed={anatomy && selected === p.id} onClick={() => pick(p.id)}>
                <span><b>{String(i + 1).padStart(2, '0')}</b>{p.name}</span><em aria-hidden="true">↗</em>
              </button>
            ))}
          </div>
        </aside>
        <div className="labStage">
          <div className="labMeta mono"><span>{anatomy ? 'EXPLODED / COMPONENT VIEW' : 'ASSEMBLED / EXTERIOR VIEW'}</span><span>{state.running ? '● SIMULASI BERJALAN' : '○ STANDBY'}</span></div>
          <GensetFrame frame={frame} send={send} className="labFrame" title="Anatomi genset interaktif: seret untuk memutar, scroll untuk zoom" />
          <div className="labInfo" aria-live="polite">
            <p className="mono">{anatomy ? part.tag : 'MODEL EDUKATIF GENERIK'}</p>
            <h4>{anatomy ? part.name : 'Diesel generator / Genset'}</h4>
            <p>{anatomy ? part.text : 'Seret untuk memutar model. Jelajahi engine, alternator, radiator, panel kontrol, aki dan exhaust. Model ini bersifat edukatif, bukan spesifikasi produk tertentu.'}</p>
          </div>
        </div>
      </div>
      <div className="labFoot">
        <p>Seret untuk memutar · Scroll untuk zoom</p>
        <div>
          <button onClick={() => send('run', !state.running)}>{state.running ? 'Ⅱ Hentikan' : '▷ Jalankan'}</button>
          <button aria-label="Zoom out" onClick={() => send('zoom', 'out')}>−</button>
          <button aria-label="Zoom in" onClick={() => send('zoom', 'in')}>＋</button>
          <button onClick={() => send('reset', '')}>↺ Reset</button>
        </div>
      </div>
    </div>
  )
}
