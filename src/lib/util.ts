import type { Ciclo, Dados, Forma, StatusLanc, TipoLanc } from '../types'

export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB']

const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoje = () => iso(new Date())
export const cicloDe = (dataIso: string): Ciclo => dataIso.slice(0, 7)
export const cicloAtual = (): Ciclo => cicloDe(hoje())

export function parseCiclo(c: Ciclo) {
  const [a, m] = c.split('-').map(Number)
  return { ano: a, mes: m - 1 }
}
export function moverCiclo(c: Ciclo, delta: number): Ciclo {
  const { ano, mes } = parseCiclo(c)
  const d = new Date(ano, mes + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
export const nomeCiclo = (c: Ciclo) => MESES[parseCiclo(c).mes]
export const diasNoMes = (c: Ciclo) => {
  const { ano, mes } = parseCiclo(c)
  return new Date(ano, mes + 1, 0).getDate()
}
/** 0 = domingo */
export const primeiroDiaSemana = (c: Ciclo) => {
  const { ano, mes } = parseCiclo(c)
  return new Date(ano, mes, 1).getDay()
}
export const dataNoCiclo = (c: Ciclo, dia: number) => `${c}-${pad(dia)}`
export const diaDe = (dataIso: string) => Number(dataIso.slice(8, 10))
export const formatarData = (dataIso: string) => `${dataIso.slice(8, 10)}/${dataIso.slice(5, 7)}`

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl = (v: number) => BRL.format(v || 0)

/** aceita "1.250,50", "1250,5" e "1250.5" */
export function lerValor(s: string): number {
  let t = s.replace(/[^\d.,]/g, '')
  if (!t) return NaN
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '')
  const n = parseFloat(t)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

export const novoId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const FORMAS: { id: Forma; nome: string; cor: string }[] = [
  { id: 'circulo', nome: 'É pra já', cor: '#f5b819' },
  { id: 'losango', nome: 'Um dia desses', cor: '#14a8dc' },
  { id: 'quadrado', nome: 'Sem pressa', cor: '#c99aea' },
]
export const corDaForma = (f: Forma) => FORMAS.find((x) => x.id === f)!.cor
export const proximaForma = (f?: Forma): Forma | undefined => {
  if (!f) return 'circulo'
  if (f === 'circulo') return 'losango'
  if (f === 'losango') return 'quadrado'
  return undefined
}

export const TIPOS_LANC: Record<TipoLanc, string> = {
  entrada: 'Entrada',
  saida_fixa: 'Saída fixa',
  saida_variavel: 'Saída variável',
  reserva: 'Reserva / imposto',
}
export const statusFinal = (t: TipoLanc): StatusLanc => (t === 'entrada' ? 'recebido' : 'pago')

export function validarDados(x: unknown): x is Dados {
  if (!x || typeof x !== 'object') return false
  const d = x as Record<string, unknown>
  return (
    d.versao === 1 &&
    Array.isArray(d.marcos) &&
    Array.isArray(d.prioridades) &&
    Array.isArray(d.lancamentos) &&
    typeof d.dias === 'object' &&
    d.dias !== null &&
    typeof d.tetos === 'object' &&
    d.tetos !== null &&
    typeof d.fechamentos === 'object' &&
    d.fechamentos !== null &&
    Array.isArray(d.lidos)
  )
}
