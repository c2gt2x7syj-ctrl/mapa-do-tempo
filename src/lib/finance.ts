import type { Ciclo, Lancamento, StatusLanc } from '../types'
import { dataNoCiclo, diasNoMes, novoId } from './util'

const r2 = (x: number) => Math.round(x * 100) / 100
export const soma = (ls: Lancamento[]) => r2(ls.reduce((a, l) => a + l.valor, 0))
/** "realizado" = já foi pago ou recebido */
export const realizado = (l: Lancamento) => l.status !== 'previsto'

export interface ResumoCiclo {
  entradasPrev: number
  entradasRec: number
  fixas: { total: number; pago: number }
  variaveis: { total: number; pago: number }
  reservas: { total: number; pago: number }
  /** entradas recebidas menos saídas e reservas já pagas */
  saldoLivre: number
  /** entradas previstas menos todas as saídas e reservas, pagas ou não */
  saldoPrevisto: number
}

const duplo = (ls: Lancamento[]) => ({ total: soma(ls), pago: soma(ls.filter(realizado)) })

/** recebe só os lançamentos do ciclo */
export function resumoDoCiclo(doMes: Lancamento[]): ResumoCiclo {
  const por = (t: Lancamento['tipo']) => doMes.filter((l) => l.tipo === t)
  const entradas = por('entrada')
  const fixas = por('saida_fixa'), variaveis = por('saida_variavel'), reservas = por('reserva')
  const saidas = [...fixas, ...variaveis, ...reservas]
  return {
    entradasPrev: soma(entradas),
    entradasRec: soma(entradas.filter(realizado)),
    fixas: duplo(fixas),
    variaveis: duplo(variaveis),
    reservas: duplo(reservas),
    saldoLivre: r2(soma(entradas.filter(realizado)) - soma(saidas.filter(realizado))),
    saldoPrevisto: r2(soma(entradas) - soma(saidas)),
  }
}

export type NivelTeto = 'ok' | 'atencao' | 'estourou'
export function usoDoTeto(gasto: number, teto: number) {
  const pct = teto > 0 ? gasto / teto : 0
  const nivel: NivelTeto = pct > 1 ? 'estourou' : pct > 0.8 ? 'atencao' : 'ok'
  return { pct, nivel, folga: r2(teto - gasto) }
}

export interface LinhaComparativo { nome: string; plan: number; real: number; entrada?: boolean }
export function comparativo(doMes: Lancamento[]): { linhas: LinhaComparativo[]; saldoPlan: number; saldoReal: number } {
  const lin = (t: Lancamento['tipo']) => {
    const ls = doMes.filter((l) => l.tipo === t)
    return { plan: soma(ls), real: soma(ls.filter(realizado)) }
  }
  const e = lin('entrada'), f = lin('saida_fixa'), v = lin('saida_variavel'), r = lin('reserva')
  return {
    linhas: [
      { nome: 'Entradas', ...e, entrada: true },
      { nome: 'Saídas fixas', ...f },
      { nome: 'Saídas variáveis', ...v },
      { nome: 'Reserva / imposto', ...r },
    ],
    saldoPlan: r2(e.plan - f.plan - v.plan - r.plan),
    saldoReal: r2(e.real - f.real - v.real - r.real),
  }
}

/** copia as saídas fixas do ciclo anterior para `ciclo`, sem duplicar o que já existe (mesma categoria e valor) */
export function fixosParaCopiar(base: Lancamento[], jaNoCiclo: Lancamento[], ciclo: Ciclo): Lancamento[] {
  const jaTem = new Set(jaNoCiclo.filter((l) => l.tipo === 'saida_fixa').map((l) => `${l.categoria}|${l.valor}`))
  return base
    .filter((l) => l.tipo === 'saida_fixa' && !jaTem.has(`${l.categoria}|${l.valor}`))
    .map((l) => ({
      ...l,
      id: novoId(),
      status: 'previsto' as StatusLanc,
      marcoId: undefined,
      data: dataNoCiclo(ciclo, Math.min(Number(l.data.slice(8, 10)), diasNoMes(ciclo))),
    }))
}
