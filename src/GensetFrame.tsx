import { useCallback, useEffect, useRef, useState } from 'react'

const BASE = import.meta.env.BASE_URL

export type GensetState = { ready: boolean; running: boolean; exploded: boolean; open: boolean; selected: string }

/** Jembatan postMessage ke model 3D (public/genset). Dipakai di hero dan di bagian anatomi. */
export function useGenset(autoIntro = false) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [state, setState] = useState<GensetState>({ ready: false, running: false, exploded: false, open: false, selected: '' })

  const send = useCallback((action: string, value?: string | boolean) => {
    frame.current?.contentWindow?.postMessage({ source: 'kumango-ui', action, value }, window.location.origin)
  }, [])

  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || e.data?.source !== 'kumango-model') return
      if (e.data.action === 'ready') setState(s => ({ ...s, ready: true }))
      if (e.data.action === 'state') setState(s => ({ ...s, running: !!e.data.running, exploded: !!e.data.exploded, open: !!e.data.open, selected: e.data.selected || '' }))
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])

  // animasi perakitan + mesin menyala otomatis saat model siap
  useEffect(() => {
    if (!autoIntro || !state.ready) return
    const t = setTimeout(() => send('intro'), 350)
    return () => clearTimeout(t)
  }, [autoIntro, state.ready, send])

  return { frame, state, send }
}

export function GensetFrame({ frame, send, className, title }: { frame: React.RefObject<HTMLIFrameElement>; send: (a: string, v?: string | boolean) => void; className?: string; title: string }) {
  return <iframe ref={frame} className={className} title={title} onLoad={() => send('hello')} src={`${BASE}genset/index.html?embedded=1`} loading="lazy" />
}
