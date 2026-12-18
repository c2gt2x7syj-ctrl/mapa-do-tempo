import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dados } from '../types'
import { carregarDaConta, entrar, juntar, salvarNaConta, sair, sessaoSalva, temAlgo, type Sessao } from './conta'

export type EstadoSync = 'fora' | 'carregando' | 'salvando' | 'salvo' | 'sem-rede'

/**
 * Liga os dados do app à conta Ocupretar.
 * Ao entrar: junta o que está no aparelho com o que está na conta (nada se perde).
 * Depois: cada mudança é salva na conta 1,2 s após a última edição. O aparelho continua com a cópia local.
 */
export function useConta(dados: Dados, substituir: (d: Dados) => void) {
  const [sessao, setSessao] = useState<Sessao | null>(sessaoSalva)
  const [estado, setEstado] = useState<EstadoSync>(sessao ? 'carregando' : 'fora')
  const pronto = useRef(false)
  const ultimo = useRef(dados)
  ultimo.current = dados

  // carrega e junta ao entrar (ou ao abrir o app já logado)
  useEffect(() => {
    if (!sessao) { pronto.current = false; setEstado('fora'); return }
    let vivo = true
    pronto.current = false
    setEstado('carregando')
    carregarDaConta(sessao)
      .then(async (daConta) => {
        if (!vivo) return
        const local = ultimo.current
        const final = daConta ? (temAlgo(local) ? juntar(daConta, local) : daConta) : local
        if (daConta) substituir(final)
        await salvarNaConta(sessao, final)
        if (!vivo) return
        pronto.current = true
        setEstado('salvo')
      })
      .catch((e: Error) => {
        if (!vivo) return
        if (e.message === 'sessao') { setSessao(null); return }
        setEstado('sem-rede')
        pronto.current = true // segue salvando quando a rede voltar
      })
    return () => { vivo = false }
  }, [sessao, substituir])

  // salva cada mudança, com um pequeno atraso
  useEffect(() => {
    if (!sessao || !pronto.current) return
    setEstado('salvando')
    const t = setTimeout(() => {
      salvarNaConta(sessao, dados)
        .then(() => setEstado('salvo'))
        .catch((e: Error) => { if (e.message === 'sessao') setSessao(null); else setEstado('sem-rede') })
    }, 1200)
    return () => clearTimeout(t)
  }, [dados, sessao])

  const fazerLogin = useCallback(async (email: string, senha: string) => {
    const s = await entrar(email, senha)
    setSessao(s)
  }, [])

  const fazerLogout = useCallback(async () => {
    if (sessao) await sair(sessao)
    setSessao(null)
  }, [sessao])

  return { sessao, estado, fazerLogin, fazerLogout }
}
