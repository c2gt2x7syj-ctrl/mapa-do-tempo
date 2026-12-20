import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dados } from '../types'
import { validarDados } from './util'

const CHAVE = 'mapa-do-tempo:v1'

export const dadosVazios = (): Dados => ({
  versao: 1,
  marcos: [],
  prioridades: [],
  dias: {},
  lancamentos: [],
  tetos: {},
  fechamentos: {},
  lidos: [],
  ideias: [],
  metas: { jaGuardado: 0, valores: [5000, 10000, 15000, 20000] },
  caixinhas: [],
  movimentos: [],
  fontes: [],
})

/** completa campos que backups e versões antigas não tinham */
export const migrar = (d: Dados): Dados => ({
  ...d,
  ideias: Array.isArray(d.ideias) ? d.ideias : [],
  metas: d.metas && Array.isArray(d.metas.valores) ? d.metas : { jaGuardado: 0, valores: [5000, 10000, 15000, 20000] },
  caixinhas: Array.isArray(d.caixinhas) ? d.caixinhas : [],
  movimentos: Array.isArray(d.movimentos) ? d.movimentos : [],
  fontes: Array.isArray(d.fontes) ? d.fontes : [],
  perfil: d.perfil && typeof d.perfil === 'object' ? { foto: typeof d.perfil.foto === 'string' && d.perfil.foto.startsWith('data:image/') ? d.perfil.foto : undefined } : undefined,
})

function carregar(): Dados {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (!bruto) return dadosVazios()
    const x = JSON.parse(bruto)
    return validarDados(x) ? migrar(x) : dadosVazios()
  } catch {
    return dadosVazios()
  }
}

/** estado único do app, salvo no localStorage a cada mudança */
export function useDados() {
  const [dados, setDados] = useState<Dados>(carregar)
  const [erroSalvar, setErroSalvar] = useState(false)
  const primeira = useRef(true)

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    try {
      localStorage.setItem(CHAVE, JSON.stringify(dados))
      setErroSalvar(false)
    } catch {
      setErroSalvar(true)
    }
  }, [dados])

  const alterar = useCallback((fn: (d: Dados) => Dados) => setDados((d) => fn(d)), [])
  const substituir = useCallback((d: Dados) => setDados(d), [])
  return { dados, alterar, substituir, erroSalvar }
}

export function exportarJson(d: Dados) {
  const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `mapa-do-tempo-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function lerBackup(arquivo: File): Promise<Dados> {
  const texto = await arquivo.text()
  const x = JSON.parse(texto)
  if (!validarDados(x)) throw new Error('Esse arquivo não parece um backup do Mapa do Tempo.')
  return migrar(x)
}
