import type { Caixinha, Ciclo, Lancamento, Movimento, StatusLanc } from '../types'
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

/* ---------- ano, metas e caixinhas ---------- */

/** reserva que é poupança (não imposto): conta como guardado */
export const ehPoupanca = (l: Lancamento) => l.tipo === 'reserva' && !/imposto|das\b|\bir\b/i.test(l.categoria)

export interface MesDoAno {
  ciclo: Ciclo
  entradas: number // recebidas
  saidas: number // pagas (fixas + variáveis + reservas)
  sobra: number // saldo livre realizado
  guardado: number // sobra + reservas de poupança pagas
  temLancamento: boolean
  acumulado: number // já guardado antes + soma do guardado até este mês
}

/** os 12 meses de um ano com o acumulado; `lancamentos` pode ter qualquer data */
export function resumoDoAno(ano: number, lancamentos: Lancamento[], jaGuardado: number): MesDoAno[] {
  let acc = r2(jaGuardado)
  return Array.from({ length: 12 }, (_, m) => {
    const ciclo = `${ano}-${String(m + 1).padStart(2, '0')}`
    const doMes = lancamentos.filter((l) => l.data.startsWith(ciclo))
    const r = resumoDoCiclo(doMes)
    const poup = soma(doMes.filter((l) => ehPoupanca(l) && realizado(l)))
    const guardado = r2(r.saldoLivre + poup)
    if (doMes.length) acc = r2(acc + guardado)
    return { ciclo, entradas: r.entradasRec, saidas: r2(r.fixas.pago + r.variaveis.pago + r.reservas.pago), sobra: r.saldoLivre, guardado, temLancamento: doMes.length > 0, acumulado: acc }
  })
}

export interface ProgressoMeta {
  valor: number
  pct: number
  falta: number
  porMes: number // quanto guardar por mês, nos meses que restam do ano
  bateEm?: Ciclo // primeiro mês em que o acumulado passou da meta
  noRitmo?: Ciclo | 'depois' // projeção pela média dos meses com lançamento
}

/** `mesAtual` 0..11 do ano em questão (para dividir o que falta) */
export function progressoMetas(valores: number[], meses: MesDoAno[], mesAtual: number): ProgressoMeta[] {
  const lancados = meses.filter((m) => m.temLancamento)
  const atual = lancados.length ? lancados[lancados.length - 1].acumulado : meses[0] ? meses[0].acumulado - meses[0].guardado * Number(meses[0].temLancamento) : 0
  const media = lancados.length ? lancados.reduce((a, m) => a + m.guardado, 0) / lancados.length : 0
  const ultimo = lancados.length ? meses.indexOf(lancados[lancados.length - 1]) : mesAtual - 1
  const restantes = Math.max(1, 12 - mesAtual)
  return [...valores].sort((a, b) => a - b).map((valor) => {
    const falta = r2(Math.max(0, valor - atual))
    const bate = meses.find((m) => m.temLancamento && m.acumulado >= valor)
    let noRitmo: ProgressoMeta['noRitmo']
    if (!bate && media > 0) {
      const alvo = ultimo + Math.ceil(falta / media)
      noRitmo = alvo <= 11 ? meses[alvo].ciclo : 'depois'
    }
    return { valor, pct: valor > 0 ? Math.max(0, Math.min(1, atual / valor)) : 0, falta, porMes: r2(falta / restantes), bateEm: bate?.ciclo, noRitmo }
  })
}

export function saldosCaixinhas(caixinhas: Caixinha[], movimentos: Movimento[]): Record<string, number> {
  const s: Record<string, number> = {}
  for (const c of caixinhas) s[c.id] = 0
  for (const m of movimentos) {
    if (m.para && m.para in s) s[m.para] += m.valor
    if (m.de && m.de in s) s[m.de] -= m.valor
  }
  for (const k in s) s[k] = r2(s[k])
  return s
}
