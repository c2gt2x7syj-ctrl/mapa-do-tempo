import { describe, expect, it } from 'vitest'
import { gerarAvisos } from './avisos'
import { dadosVazios } from './store'

describe('gerarAvisos', () => {
  const base = () => {
    const d = dadosVazios()
    d.marcos = [
      { id: 'a', titulo: 'Entrega Caloi', data: '2026-12-20', tipo: 'projeto', impactaCaixa: true },
      { id: 'b', titulo: 'Já feito', data: '2026-12-20', tipo: 'pausa', impactaCaixa: false, feito: true },
      { id: 'c', titulo: 'Passado', data: '2026-12-10', tipo: 'viagem', impactaCaixa: false },
    ]
    d.lancamentos = [
      { id: 'l1', tipo: 'saida_fixa', categoria: 'Aluguel', valor: 1500, data: '2026-12-21', status: 'previsto' },
      { id: 'l2', tipo: 'saida_fixa', categoria: 'Luz', valor: 200, data: '2026-12-21', status: 'pago' },
      { id: 'l3', tipo: 'entrada', categoria: 'Cliente', valor: 3000, data: '2026-12-21', status: 'previsto' },
    ]
    return d
  }

  it('avisa no dia e na véspera, juntando o que cai na mesma manhã', () => {
    const av = gerarAvisos(base(), [0, 1], '2026-12-18')
    expect(av.map((a) => a.dia)).toEqual(['2026-12-19', '2026-12-20', '2026-12-21'])
    expect(av[0].titulo).toBe('Amanhã: Entrega Caloi')
    expect(av[1].titulo).toBe('Hoje: Entrega Caloi')
    expect(av[1].corpo).toContain('amanhã, Aluguel')
    expect(av[2].titulo).toBe('Hoje: Aluguel')
  })

  it('ignora eventos feitos, passados, contas pagas e entradas', () => {
    const txt = JSON.stringify(gerarAvisos(base(), [0, 1, 3], '2026-12-18'))
    expect(txt).not.toContain('Já feito')
    expect(txt).not.toContain('Passado')
    expect(txt).not.toContain('Luz')
    expect(txt).not.toContain('Cliente')
  })

  it('não manda aviso de antecedência que já passou', () => {
    const av = gerarAvisos(base(), [3], '2026-12-18')
    expect(av.map((a) => a.dia)).toEqual(['2026-12-18'])
    expect(av[0].titulo).toBe('Em 3 dias: Aluguel')
  })

  it('monta alarmes no minuto certo, com fuso de Brasília', () => {
    const d = base()
    d.marcos.push({ id: 'r', titulo: 'Call', data: '2026-12-21', tipo: 'reuniao', impactaCaixa: false, hora: '09:15', alarme: 30 })
    d.marcos.push({ id: 'v', titulo: 'Viagem', data: '2026-12-22', tipo: 'viagem', impactaCaixa: false, alarme: 1440 })
    const av = gerarAvisos(d, [], '2026-12-18')
    const call = av.find((a) => a.titulo === 'Em 30 min: Call')!
    expect(call.em).toBe('2026-12-21T08:45:00-03:00')
    const viagem = av.find((a) => a.titulo === 'Amanhã: Viagem')!
    expect(viagem.em).toBe('2026-12-21T09:00:00-03:00')
  })
})
