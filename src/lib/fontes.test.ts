import { describe, expect, it } from 'vitest'
import { aplicarImportacao } from './fontes'
import { dadosVazios } from './store'
import type { Fonte } from '../types'

const f: Fonte = { id: 'f1', tipo: 'ics', nome: 'Google Agenda', url: 'https://x' }

describe('aplicarImportacao', () => {
  it('cria, atualiza e remove só o que ainda não passou', () => {
    let d = dadosVazios()
    d.marcos.push({ id: 'meu', titulo: 'Meu evento', data: '2026-12-20', tipo: 'pausa', impactaCaixa: false })
    let r = aplicarImportacao(d, f, [
      { uid: 'a', titulo: 'Call cliente', data: '2026-12-21', hora: '14:00', link: 'https://meet.google.com/abc-defg-hij' },
      { uid: 'b', titulo: 'Entrega', data: '2026-12-22' },
      { uid: 'c', titulo: 'Antiga', data: '2026-12-01' },
    ], '2026-12-18')
    expect(r.novos).toBe(3)
    d = r.dados
    expect(d.marcos.find((m) => m.origem?.uid === 'a')!.tipo).toBe('reuniao')
    expect(d.marcos.find((m) => m.origem?.uid === 'b')!.tipo).toBe('projeto')
    // marca feito no Mapa
    d = { ...d, marcos: d.marcos.map((m) => (m.origem?.uid === 'b' ? { ...m, feito: true } : m)) }
    r = aplicarImportacao(d, f, [{ uid: 'a', titulo: 'Call cliente', data: '2026-12-23', hora: '15:00' }, { uid: 'b', titulo: 'Entrega', data: '2026-12-22' }], '2026-12-18')
    expect(r.mudados).toBe(1)
    expect(r.removidos).toBe(0)
    expect(r.dados.marcos.find((m) => m.origem?.uid === 'a')!.data).toBe('2026-12-23')
    expect(r.dados.marcos.find((m) => m.origem?.uid === 'b')!.feito).toBe(true)
    expect(r.dados.marcos.some((m) => m.origem?.uid === 'c')).toBe(true) // passado fica
    expect(r.dados.marcos.some((m) => m.id === 'meu')).toBe(true)
    r = aplicarImportacao(r.dados, f, [], '2026-12-18')
    expect(r.removidos).toBe(2)
    expect(r.dados.marcos.map((m) => m.origem?.uid ?? m.id).sort()).toEqual(['c', 'meu'])
  })
})
