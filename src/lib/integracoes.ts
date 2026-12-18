import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dados, Fonte } from '../types'
import { aplicarImportacao, type Importado } from './fontes'
import { rpc, sessaoSalva } from './conta'
import { hoje } from './util'

// ————— chave do Notion: fica só neste aparelho (não vai pro backup nem pra conta) —————
const chaveNotion = (id: string) => `mapa-do-tempo:notion:${id}`
export const lerTokenNotion = (id: string) => { try { return localStorage.getItem(chaveNotion(id)) || '' } catch { return '' } }
export const gravarTokenNotion = (id: string, t: string) => { try { if (t) localStorage.setItem(chaveNotion(id), t); else localStorage.removeItem(chaveNotion(id)) } catch { /* sem armazenamento */ } }

export interface RespostaImportar { ok: boolean; erro?: string; nome?: string | null; itens?: Importado[]; colunas?: string[]; coluna?: string }

export async function buscarFonte(f: Pick<Fonte, 'tipo' | 'url' | 'banco' | 'coluna'> & { id?: string }, token?: string): Promise<RespostaImportar> {
  const corpo = f.tipo === 'ics' ? { tipo: 'ics', url: f.url } : { tipo: 'notion', token: token ?? (f.id ? lerTokenNotion(f.id) : ''), banco: f.banco, coluna: f.coluna }
  if (f.tipo === 'notion' && !corpo.token) return { ok: false, erro: 'A chave do Notion não está neste aparelho. Cole de novo para atualizar daqui.' }
  try {
    const r = await fetch('/api/importar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
    return (await r.json()) as RespostaImportar
  } catch { return { ok: false, erro: 'Sem conexão agora.' } }
}

const SEIS_HORAS = 6 * 3600 * 1000

/** mantém as fontes em dia: ao abrir o app, a cada 6 horas e quando pedirem */
export function useFontes(dados: Dados, alterar: (fn: (d: Dados) => Dados) => void) {
  const [ocupadas, setOcupadas] = useState<string[]>([])
  const refDados = useRef(dados)
  refDados.current = dados

  const sincronizar = useCallback(async (id?: string) => {
    const alvo = refDados.current.fontes.filter((f) => !id || f.id === id)
    for (const f of alvo) {
      if (f.tipo === 'notion' && !lerTokenNotion(f.id)) continue // esta chave mora em outro aparelho
      setOcupadas((o) => [...o, f.id])
      const r = await buscarFonte(f)
      alterar((d) => {
        const atual = d.fontes.find((x) => x.id === f.id)
        if (!atual) return d
        if (!r.ok || !r.itens) return { ...d, fontes: d.fontes.map((x) => (x.id === f.id ? { ...x, erro: r.erro || 'Não consegui atualizar.' } : x)) }
        const { dados: novo } = aplicarImportacao(d, atual, r.itens, hoje())
        return { ...novo, fontes: novo.fontes.map((x) => (x.id === f.id ? { ...x, erro: undefined, ultima: new Date().toISOString(), total: r.itens!.length } : x)) }
      })
      setOcupadas((o) => o.filter((x) => x !== f.id))
    }
  }, [alterar])

  // ao abrir e a cada 6 h; também quando o app volta pra frente depois de muito tempo
  useEffect(() => {
    const vencidas = () => refDados.current.fontes.some((f) => !f.ultima || Date.now() - Date.parse(f.ultima) > SEIS_HORAS)
    const t0 = setTimeout(() => { if (vencidas()) sincronizar() }, 2500)
    const iv = setInterval(() => sincronizar(), SEIS_HORAS)
    const aoVoltar = () => { if (!document.hidden && vencidas()) sincronizar() }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => { clearTimeout(t0); clearInterval(iv); document.removeEventListener('visibilitychange', aoVoltar) }
  }, [sincronizar])

  return { sincronizar, ocupadas }
}

// ————— link de agenda do Mapa (assinável no Google, Apple, Outlook, Notion Calendar) —————
const CHAVE_FEED = 'mapa-do-tempo:feed'
export const URL_SITE = 'https://mapa.ocupretar.com.br'
export const feedSalvo = () => { try { return localStorage.getItem(CHAVE_FEED) || '' } catch { return '' } }
export const urlFeed = (token: string) => `${URL_SITE}/api/agenda?t=${token}`
export const webcal = (token: string) => urlFeed(token).replace(/^https:/, 'webcal:')
export const googleAssinar = (token: string) => `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal(token))}`

export async function criarFeed(): Promise<string> {
  const s = sessaoSalva()
  if (!s) throw new Error('Entre na conta primeiro.')
  const r = await rpc<{ ok: boolean; token?: string; erro?: string }>('mapa_feed_criar', { p_token: s.token })
  if (!r.ok || !r.token) throw new Error(r.erro === 'sessao' ? 'Sua sessão expirou. Saia e entre de novo.' : 'Não consegui gerar o link agora.')
  try { localStorage.setItem(CHAVE_FEED, r.token) } catch { /* sem armazenamento */ }
  return r.token
}

export async function desligarFeed() {
  const s = sessaoSalva()
  if (s) await rpc('mapa_feed_desligar', { p_token: s.token }).catch(() => null)
  try { localStorage.removeItem(CHAVE_FEED) } catch { /* sem armazenamento */ }
}
