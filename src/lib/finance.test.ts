import { describe, expect, it } from 'vitest'
import type { Lancamento } from '../types'
import { comparativo, ehPoupanca, fixosParaCopiar, progressoMetas, resumoDoAno, resumoDoCiclo, saldosCaixinhas, usoDoTeto } from './finance'
import { lerValor, moverCiclo, primeiroDiaSemana, diasNoMes } from './util'
import { corNoCiclo, posicaoNoCiclo } from './season'

let n = 0
const L = (p: Partial<Lancamento>): Lancamento => ({ id: `l${n++}`, tipo: 'saida_variavel', categoria: 'Mercado', valor: 100, data: '2027-02-10', status: 'pago', ...p })

describe('resumoDoCiclo', () => {
  const ls = [
    L({ tipo: 'entrada', valor: 5000, status: 'recebido' }),
    L({ tipo: 'entrada', valor: 2000, status: 'previsto' }),
    L({ tipo: 'saida_fixa', valor: 1500, status: 'pago' }),
    L({ tipo: 'saida_fixa', valor: 300, status: 'previsto' }),
    L({ tipo: 'saida_variavel', valor: 400, status: 'pago' }),
    L({ tipo: 'reserva', valor: 500, status: 'pago' }),
  ]
  const r = resumoDoCiclo(ls)
  it('separa previsto de realizado', () => {
    expect(r.entradasPrev).toBe(7000)
    expect(r.entradasRec).toBe(5000)
    expect(r.fixas).toEqual({ total: 1800, pago: 1500 })
  })
  it('saldo livre só conta o que já aconteceu', () => {
    expect(r.saldoLivre).toBe(5000 - 1500 - 400 - 500)
    expect(r.saldoPrevisto).toBe(7000 - 1800 - 400 - 500)
  })
  it('ciclo vazio zera tudo', () => {
    expect(resumoDoCiclo([]).saldoLivre).toBe(0)
  })
  it('soma centavos sem erro de ponto flutuante', () => {
    expect(resumoDoCiclo([L({ valor: 0.1 }), L({ valor: 0.2 })]).variaveis.total).toBe(0.3)
  })
})

describe('usoDoTeto', () => {
  it('muda de nível em 80% e 100%', () => {
    expect(usoDoTeto(500, 1000).nivel).toBe('ok')
    expect(usoDoTeto(850, 1000).nivel).toBe('atencao')
    expect(usoDoTeto(1000, 1000).nivel).toBe('atencao')
    expect(usoDoTeto(1200, 1000)).toMatchObject({ nivel: 'estourou', folga: -200 })
  })
  it('sem teto não divide por zero', () => {
    expect(usoDoTeto(100, 0).pct).toBe(0)
  })
})

describe('comparativo', () => {
  it('planejado inclui tudo; realizado só o pago', () => {
    const c = comparativo([L({ tipo: 'entrada', valor: 1000, status: 'previsto' }), L({ tipo: 'saida_fixa', valor: 400, status: 'pago' })])
    expect(c.saldoPlan).toBe(600)
    expect(c.saldoReal).toBe(-400)
  })
})

describe('fixosParaCopiar', () => {
  it('copia fixos como previstos, ajusta dia ao tamanho do mês e não duplica', () => {
    const base = [L({ tipo: 'saida_fixa', categoria: 'Aluguel', valor: 1500, data: '2027-01-31' }), L({ tipo: 'saida_variavel' })]
    const novos = fixosParaCopiar(base, [], '2027-02')
    expect(novos).toHaveLength(1)
    expect(novos[0]).toMatchObject({ data: '2027-02-28', status: 'previsto' })
    expect(fixosParaCopiar(base, novos, '2027-02')).toHaveLength(0)
  })
})

describe('util', () => {
  it('lê valores em formatos brasileiros e simples', () => {
    expect(lerValor('1.250,50')).toBe(1250.5)
    expect(lerValor('1250,5')).toBe(1250.5)
    expect(lerValor('1250.5')).toBe(1250.5)
    expect(lerValor('R$ 45')).toBe(45)
    expect(lerValor('1.250')).toBe(1250)
    expect(lerValor('abc')).toBeNaN()
  })
  it('calendário de fevereiro de 2027', () => {
    expect(diasNoMes('2027-02')).toBe(28)
    expect(primeiroDiaSemana('2027-02')).toBe(1) // segunda
    expect(moverCiclo('2027-12', 1)).toBe('2028-01')
    expect(moverCiclo('2027-01', -1)).toBe('2026-12')
  })
})

describe('estações', () => {
  it('fevereiro é verão pleno (laranja) e novembro é primavera (rosa)', () => {
    expect(corNoCiclo(posicaoNoCiclo(1))).toBe('rgb(232 78 27)')
    expect(corNoCiclo(posicaoNoCiclo(10))).toBe('rgb(239 93 160)')
  })
})

describe('ano e metas', () => {
  const ls = [
    L({ tipo: 'entrada', valor: 5000, status: 'recebido', data: '2027-01-05' }),
    L({ tipo: 'saida_fixa', valor: 2000, status: 'pago', data: '2027-01-10' }),
    L({ tipo: 'reserva', categoria: 'Reserva de emergência', valor: 500, status: 'pago', data: '2027-01-11' }),
    L({ tipo: 'reserva', categoria: 'Imposto (DAS, IR)', valor: 300, status: 'pago', data: '2027-01-12' }),
    L({ tipo: 'entrada', valor: 4000, status: 'recebido', data: '2027-02-05' }),
    L({ tipo: 'saida_variavel', valor: 1000, status: 'pago', data: '2027-02-08' }),
  ]
  it('reserva de emergência é poupança; imposto não', () => {
    expect(ehPoupanca(ls[2])).toBe(true)
    expect(ehPoupanca(ls[3])).toBe(false)
  })
  it('acumula sobra + poupança mês a mês, partindo do já guardado', () => {
    const a = resumoDoAno(2027, ls, 1000)
    expect(a[0].sobra).toBe(5000 - 2000 - 500 - 300)
    expect(a[0].guardado).toBe(2200 + 500)
    expect(a[0].acumulado).toBe(1000 + 2700)
    expect(a[1].acumulado).toBe(3700 + 3000)
    expect(a[2].acumulado).toBe(6700) // mês sem lançamento não muda
  })
  it('metas: quando bateu, quanto falta e ritmo', () => {
    const a = resumoDoAno(2027, ls, 1000)
    const [m5, m10] = progressoMetas([10000, 5000], a, 2)
    expect(m5).toMatchObject({ valor: 5000, falta: 0, bateEm: '2027-02' })
    expect(m10.falta).toBe(3300)
    expect(m10.porMes).toBe(330) // 10 meses restantes (mar–dez)
    expect(m10.noRitmo).toBe('2027-04') // média 2850/mês a partir de fevereiro
  })
})

describe('caixinhas', () => {
  it('guardar, mover e gastar', () => {
    const cx = [{ id: 's', nome: 'Sofá', meta: 1000, criado: '' }, { id: 'm', nome: 'Mesa', meta: 500, criado: '' }]
    const mv = [
      { id: '1', data: '2027-01-01', valor: 300, para: 's' },
      { id: '2', data: '2027-01-02', valor: 100, de: 's', para: 'm' },
      { id: '3', data: '2027-01-03', valor: 50, de: 'm' },
    ]
    expect(saldosCaixinhas(cx, mv)).toEqual({ s: 200, m: 50 })
  })
})
