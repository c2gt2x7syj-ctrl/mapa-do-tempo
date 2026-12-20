import type { Dados } from '../types'
import { brl, formatarData } from './util'

/** Um aviso que o servidor manda de manhã (8h de Brasília) no dia `dia`. */
export interface Aviso { chave: string; dia: string; titulo: string; corpo: string; url: string; /** instante exato (alarme), com fuso de Brasília */ em?: string }

const NOMES_TIPO: Record<string, string> = { projeto: 'Projeto', reuniao: 'Reunião', lancamento: 'Lançamento', viagem: 'Viagem', pausa: 'Pausa', imposto: 'Imposto', vencimento: 'Vencimento' }

const somar = (dia: string, n: number) => {
  const [a, m, d] = dia.split('-').map(Number)
  const x = new Date(Date.UTC(a, m - 1, d + n))
  return x.toISOString().slice(0, 10)
}
const quando = (n: number) => (n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `Em ${n} dias`)

interface Item { dia: string; titulo: string; detalhe: string }

/**
 * Monta a agenda de avisos dos próximos dias: um aviso por manhã, juntando tudo que chega.
 * `antes` = com quantos dias de antecedência avisar (0 = no dia).
 */
export function gerarAvisos(dados: Dados, antes: number[], hoje: string, janela = 45): Aviso[] {
  const fim = somar(hoje, janela)
  const itens: Item[] = []
  for (const m of dados.marcos) {
    if (m.feito) continue
    itens.push({ dia: m.data, titulo: m.hora ? `${m.titulo} às ${m.hora}` : m.titulo, detalhe: NOMES_TIPO[m.tipo] + (m.link ? ' · tem link da reunião' : '') + (m.impactaCaixa ? ' · mexe no bolso' : '') })
  }
  for (const l of dados.lancamentos) {
    if (l.status !== 'previsto' || l.tipo === 'entrada' || l.marcoId) continue
    itens.push({ dia: l.data, titulo: l.categoria, detalhe: `${brl(l.valor)} previsto pra ${formatarData(l.data)}` })
  }
  const porDia = new Map<string, { n: number; item: Item }[]>()
  const ns = [...new Set(antes)].filter((n) => n >= 0 && n <= 30).sort((a, b) => a - b)
  for (const it of itens) {
    for (const n of ns) {
      const envio = somar(it.dia, -n)
      if (envio < hoje || envio > fim) continue
      const l = porDia.get(envio) ?? []
      l.push({ n, item: it })
      porDia.set(envio, l)
    }
  }
  const avisos: Aviso[] = []
  for (const [dia, lista] of [...porDia.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    lista.sort((a, b) => a.n - b.n || a.item.titulo.localeCompare(b.item.titulo))
    const [p, ...resto] = lista
    const titulo = `${quando(p.n)}: ${p.item.titulo}`.slice(0, 110)
    const corpo = resto.length
      ? `${p.item.detalhe}. Também: ${resto.slice(0, 4).map((r) => `${quando(r.n).toLowerCase()}, ${r.item.titulo}`).join('; ')}${resto.length > 4 ? '…' : ''}`
      : `${p.item.detalhe}. Tá no seu Mapa do Tempo.`
    avisos.push({ chave: dia, dia, titulo, corpo: corpo.slice(0, 280), url: '/#/tempo' })
  }
  // alarmes: um aviso no minuto certo (o servidor confere a cada 5 minutos)
  for (const m of dados.marcos) {
    if (m.feito || m.alarme === undefined) continue
    const em = momentoDoAlarme(m.data, m.hora, m.alarme)
    if (!em || em.slice(0, 10) < hoje || em.slice(0, 10) > fim) continue
    const quanto = m.alarme === 0 ? (m.hora ? 'Agora' : 'Hoje') : m.alarme >= 1440 ? 'Amanhã' : m.alarme >= 60 ? `Em ${m.alarme / 60} h` : `Em ${m.alarme} min`
    avisos.push({
      chave: `al:${m.id}:${em}`.slice(0, 80), dia: em.slice(0, 10), em,
      titulo: `${quanto}: ${m.titulo}`.slice(0, 110),
      corpo: [m.hora ? `${m.hora}${m.horaFim ? `–${m.horaFim}` : ''}` : 'O dia todo', m.link ? 'toque pra abrir o link da reunião no Mapa' : m.local || ''].filter(Boolean).join(' · ').slice(0, 280),
      url: '/#/tempo',
    })
  }
  return avisos.sort((a, b) => (a.em ?? a.dia).localeCompare(b.em ?? b.dia)).slice(0, 120)
}

/** "YYYY-MM-DDTHH:MM:00-03:00" do alarme (base = hora do evento ou 9h) */
export function momentoDoAlarme(data: string, hora: string | undefined, antes: number): string | null {
  const [a, me, d] = data.split('-').map(Number)
  const [h, mi] = (hora || '09:00').split(':').map(Number)
  if ([a, me, d, h, mi].some((x) => Number.isNaN(x))) return null
  // conta em "horário de Brasília" fixo (-03:00, sem horário de verão)
  const t = new Date(Date.UTC(a, me - 1, d, h, mi) - antes * 60000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}T${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:00-03:00`
}
