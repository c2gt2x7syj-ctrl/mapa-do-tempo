import type { Dados } from '../types'
import { migrar } from './store'
import { validarDados } from './util'

/**
 * Conta Ocupretar: mesmo e-mail e senha do Adesivos Ocupretar.
 * O banco é o Supabase do Adesivos; o Mapa só usa as funções mapa_* (ver supabase/mapa_auth.sql).
 * A chave abaixo é a publicável (feita pra ir no navegador); nenhuma tabela é acessível direto.
 */
const URL_API = 'https://mijpmknmarazjaiysmnc.supabase.co/rest/v1/rpc'
const CHAVE_PUBLICA = 'sb_publishable_4MmJp7izM-JKWBgnhdCEsA_2uqRm00W'
const CHAVE_SESSAO = 'mapa-do-tempo:sessao'

export const URL_CRIAR_CONTA = 'https://adesivo.ocupretar.com.br'

export interface Sessao { token: string; email: string; nome?: string }

export async function rpc<T>(fn: string, corpo: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${URL_API}/${fn}`, {
    method: 'POST',
    headers: { apikey: CHAVE_PUBLICA, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
  if (!r.ok) throw new Error(`rede_${r.status}`)
  return r.json() as Promise<T>
}

export function sessaoSalva(): Sessao | null {
  try {
    const s = localStorage.getItem(CHAVE_SESSAO)
    return s ? (JSON.parse(s) as Sessao) : null
  } catch { return null }
}
const guardarSessao = (s: Sessao | null) => {
  try { if (s) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(s)); else localStorage.removeItem(CHAVE_SESSAO) } catch { /* sem armazenamento */ }
}

const MENSAGENS: Record<string, string> = {
  credenciais: 'E-mail ou senha não conferem.',
  sem_senha: 'Essa conta ainda não tem senha. Crie uma em "Esqueci minha senha" no Adesivos Ocupretar.',
  muitas_tentativas: 'Muitas tentativas seguidas. Espera uns 15 minutos e tenta de novo.',
}

export async function entrar(email: string, senha: string): Promise<Sessao> {
  let r: { ok: boolean; erro?: string; token?: string; nome?: string; email?: string }
  try { r = await rpc('mapa_entrar', { p_email: email, p_senha: senha }) }
  catch { throw new Error('Sem conexão agora. Tenta de novo daqui a pouco.') }
  if (!r.ok || !r.token) throw new Error(MENSAGENS[r.erro ?? ''] ?? 'Não deu pra entrar agora.')
  const s: Sessao = { token: r.token, email: r.email ?? email, nome: r.nome ?? undefined }
  guardarSessao(s)
  return s
}

export async function sair(s: Sessao) {
  guardarSessao(null)
  try { await rpc('mapa_sair', { p_token: s.token }) } catch { /* sai localmente mesmo sem rede */ }
}

/** null = conta sem dados ainda; lança 'sessao' se o login expirou */
export async function carregarDaConta(s: Sessao): Promise<Dados | null> {
  const r = await rpc<{ ok: boolean; erro?: string; dados?: unknown }>('mapa_carregar', { p_token: s.token })
  if (!r.ok) { if (r.erro === 'sessao') guardarSessao(null); throw new Error(r.erro ?? 'erro') }
  return r.dados && validarDados(r.dados) ? migrar(r.dados) : null
}

export async function salvarNaConta(s: Sessao, d: Dados) {
  const r = await rpc<{ ok: boolean; erro?: string }>('mapa_salvar', { p_token: s.token, p_dados: d })
  if (!r.ok) { if (r.erro === 'sessao') guardarSessao(null); throw new Error(r.erro ?? 'erro') }
}

/** junta dados do aparelho com os da conta sem perder nada (listas por id; na dúvida, vale a conta) */
export function juntar(conta: Dados, local: Dados): Dados {
  const porId = <T extends { id: string }>(a: T[], b: T[]) => {
    const m = new Map<string, T>()
    for (const x of b) m.set(x.id, x)
    for (const x of a) m.set(x.id, x)
    return [...m.values()]
  }
  return {
    versao: 1,
    marcos: porId(conta.marcos, local.marcos),
    prioridades: porId(conta.prioridades, local.prioridades),
    lancamentos: porId(conta.lancamentos, local.lancamentos),
    ideias: porId(conta.ideias, local.ideias),
    caixinhas: porId(conta.caixinhas, local.caixinhas),
    movimentos: porId(conta.movimentos, local.movimentos),
    fontes: porId(conta.fontes ?? [], local.fontes ?? []),
    metas: conta.metas.valores.length ? { ...conta.metas, jaGuardado: conta.metas.jaGuardado || local.metas.jaGuardado } : local.metas,
    dias: { ...local.dias, ...conta.dias },
    tetos: { ...local.tetos, ...conta.tetos },
    fechamentos: { ...local.fechamentos, ...conta.fechamentos },
    lidos: [...new Set([...conta.lidos, ...local.lidos])],
    perfil: conta.perfil?.foto ? conta.perfil : local.perfil,
  }
}

export const temAlgo = (d: Dados) =>
  d.marcos.length + d.prioridades.length + d.lancamentos.length + d.ideias.length + d.caixinhas.length + d.movimentos.length + Object.keys(d.dias).length > 0
