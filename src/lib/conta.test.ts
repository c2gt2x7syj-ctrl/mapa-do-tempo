import { describe, expect, it } from 'vitest'
import { juntar, temAlgo } from './conta'
import { dadosVazios } from './store'

describe('juntar dados do aparelho com a conta', () => {
  it('não perde nada de nenhum lado e a conta vence nos conflitos', () => {
    const conta = { ...dadosVazios(), marcos: [{ id: 'a', titulo: 'Conta', data: '2027-01-02', tipo: 'projeto' as const, impactaCaixa: false }], tetos: { '2027-01': 1000 }, lidos: ['g1'] }
    const local = { ...dadosVazios(), marcos: [{ id: 'a', titulo: 'Local', data: '2027-01-02', tipo: 'projeto' as const, impactaCaixa: false }, { id: 'b', titulo: 'Só local', data: '2027-01-03', tipo: 'pausa' as const, impactaCaixa: false }], tetos: { '2027-01': 500, '2027-02': 800 }, lidos: ['g2'] }
    const j = juntar(conta, local)
    expect(j.marcos.map((m) => m.titulo).sort()).toEqual(['Conta', 'Só local'])
    expect(j.tetos).toEqual({ '2027-01': 1000, '2027-02': 800 })
    expect(j.lidos.sort()).toEqual(['g1', 'g2'])
  })
  it('temAlgo reconhece aparelho vazio', () => {
    expect(temAlgo(dadosVazios())).toBe(false)
  })
})
