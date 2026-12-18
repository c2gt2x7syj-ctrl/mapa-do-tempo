import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dados } from '../types'
import { gerarAvisos } from './avisos'
import { rpc } from './conta'
import { hoje } from './util'

/** Chave pública VAPID (a privada fica só na Vercel, em MAPA_PUSH_CHAVE). */
export const VAPID_PUBLICA = 'BOIOzEpHPzjpClQmL4h9HJdxW2c5s2uCqtAA5izeXB0jdFCSAV1QnHjQXtuJAuiXcI84NHcKRKaRHtFHhqIGRQ4'
const CHAVE_PREFS = 'mapa-do-tempo:avisos'

export interface PrefsAvisos { ligado: boolean; antes: number[] }
export type Suporte = 'sim' | 'instalar' | 'nao'
export type EstadoAvisos = 'parado' | 'ligando' | 'salvando' | 'salvo' | 'erro'

const lerPrefs = (): PrefsAvisos => {
  try { const p = JSON.parse(localStorage.getItem(CHAVE_PREFS) || ''); if (p && Array.isArray(p.antes)) return p } catch { /* nada salvo */ }
  return { ligado: false, antes: [0, 1] }
}
const gravarPrefs = (p: PrefsAvisos) => { try { localStorage.setItem(CHAVE_PREFS, JSON.stringify(p)) } catch { /* sem armazenamento */ } }

/** pra mostrar ou não o convite de ligar avisos */
export const avisosLigados = () => lerPrefs().ligado && typeof Notification !== 'undefined' && Notification.permission === 'granted'

const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const instalado = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function suporteAvisos(): Suporte {
  const tem = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  if (tem) return 'sim'
  return ehIOS() && !instalado() ? 'instalar' : 'nao'
}

const chaveBytes = (b64: string) => {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

async function registro() {
  return navigator.serviceWorker.register('/sw.js')
}

async function inscricao(criar: boolean): Promise<PushSubscription | null> {
  const reg = await registro()
  await navigator.serviceWorker.ready
  const atual = await reg.pushManager.getSubscription()
  if (atual || !criar) return atual
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(VAPID_PUBLICA) })
}

async function enviarAgenda(sub: PushSubscription, dados: Dados, antes: number[]) {
  const j = sub.toJSON()
  const r = await rpc<{ ok: boolean; erro?: string }>('mapa_push_salvar', {
    p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth,
    p_avisos: gerarAvisos(dados, antes, hoje()),
  })
  if (!r.ok) throw new Error(r.erro || 'salvar')
}

/** Liga, desliga e mantém a agenda de avisos deste aparelho em dia. */
export function useAvisos(dados: Dados) {
  const [prefs, setPrefs] = useState<PrefsAvisos>(lerPrefs)
  const [estado, setEstado] = useState<EstadoAvisos>('parado')
  const [msg, setMsg] = useState('')
  const suporte = typeof window === 'undefined' ? 'nao' : suporteAvisos()
  const permissao = suporte === 'sim' ? Notification.permission : 'default'
  const refDados = useRef(dados)
  refDados.current = dados

  const mudar = (p: PrefsAvisos) => { setPrefs(p); gravarPrefs(p) }

  // agenda acompanha cada mudança (1,5 s depois), e também ao abrir o app
  useEffect(() => {
    if (!prefs.ligado || suporte !== 'sim' || Notification.permission !== 'granted') return
    const t = setTimeout(async () => {
      try {
        setEstado('salvando')
        const sub = await inscricao(true)
        if (sub) await enviarAgenda(sub, refDados.current, prefs.antes)
        setEstado('salvo')
      } catch { setEstado('erro') }
    }, 1500)
    return () => clearTimeout(t)
  }, [dados, prefs, suporte])

  const ligar = useCallback(async () => {
    setMsg('')
    if (suporte !== 'sim') return
    setEstado('ligando')
    try {
      const p = await Notification.requestPermission()
      if (p !== 'granted') { setEstado('parado'); setMsg(p === 'denied' ? 'Os avisos estão bloqueados nos ajustes do navegador ou do celular. Libere por lá e tente de novo.' : 'Sem permissão, os avisos não chegam.'); return }
      const sub = await inscricao(true)
      if (!sub) throw new Error('sub')
      await enviarAgenda(sub, refDados.current, prefs.antes)
      mudar({ ...prefs, ligado: true })
      setEstado('salvo')
    } catch {
      setEstado('erro'); setMsg('Não consegui ligar os avisos agora. Confira a internet e tente de novo.')
    }
  }, [prefs, suporte])

  const desligar = useCallback(async () => {
    setMsg('')
    mudar({ ...prefs, ligado: false })
    setEstado('parado')
    try {
      const sub = suporte === 'sim' ? await inscricao(false) : null
      if (sub) {
        const j = sub.toJSON()
        await rpc('mapa_push_desligar', { p_endpoint: j.endpoint, p_auth: j.keys?.auth }).catch(() => null)
        await sub.unsubscribe()
      }
    } catch { /* já desligado aqui */ }
  }, [prefs, suporte])

  const testar = useCallback(async () => {
    setMsg('')
    try {
      const sub = await inscricao(false)
      if (!sub) throw new Error('sub')
      const j = sub.toJSON()
      const r = await fetch('/api/avisos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'teste', endpoint: j.endpoint, auth: j.keys?.auth }) })
      const b = await r.json().catch(() => ({}))
      setMsg(r.ok ? 'Mandei um aviso de teste. Deve chegar em alguns segundos.' : b.erro || 'O teste não saiu. Tente de novo daqui a pouco.')
    } catch { setMsg('O teste não saiu. Desligue e ligue os avisos de novo.') }
  }, [])

  const alternarAntes = (n: number) => {
    const tem = prefs.antes.includes(n)
    const antes = tem ? prefs.antes.filter((x) => x !== n) : [...prefs.antes, n].sort((a, b) => a - b)
    if (antes.length) mudar({ ...prefs, antes })
  }

  return { prefs, estado, msg, suporte, permissao, ligar, desligar, testar, alternarAntes }
}
