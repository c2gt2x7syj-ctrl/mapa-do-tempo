import { Video, Bus, CalendarClock, Car, Coins, Folder, GraduationCap, HeartPulse, Home, Landmark, Laptop, Pause, PiggyBank, Plane, Popcorn, Receipt, Rocket, ShoppingBag, ShoppingCart, Utensils, Wifi, Zap, type LucideIcon } from 'lucide-react'
import type { TipoLanc, TipoMarco } from '../types'

/** cor e ícone de cada tipo de marco (etiquetas coloridas, como nas referências de agenda) */
export const TIPOS_MARCO: Record<TipoMarco, { nome: string; Icone: LucideIcon; cor: string; tinta: string }> = {
  projeto: { nome: 'Projeto', Icone: Folder, cor: '#14a8dc', tinta: '#ffffff' },
  reuniao: { nome: 'Reunião', Icone: Video, cor: '#9fd9ee', tinta: '#683c11' },
  lancamento: { nome: 'Lançamento', Icone: Rocket, cor: '#ef5da0', tinta: '#ffffff' },
  viagem: { nome: 'Viagem', Icone: Plane, cor: '#95c11f', tinta: '#2c3a05' },
  pausa: { nome: 'Pausa', Icone: Pause, cor: '#c99aea', tinta: '#3b1d55' },
  imposto: { nome: 'Imposto', Icone: Landmark, cor: '#e84e1b', tinta: '#ffffff' },
  vencimento: { nome: 'Vencimento', Icone: CalendarClock, cor: '#f5b819', tinta: '#683c11' },
}

export const COR_TIPO_LANC: Record<TipoLanc, string> = {
  entrada: '#95c11f',
  saida_fixa: '#14a8dc',
  saida_variavel: '#e84e1b',
  reserva: '#c99aea',
}

const ICONES_CAT: [RegExp, LucideIcon][] = [
  [/aluguel|casa|condom/i, Home],
  [/luz|energia/i, Zap],
  [/internet|wi-?fi/i, Wifi],
  [/programa|software|assinatura/i, Laptop],
  [/mercado|feira/i, ShoppingCart],
  [/aliment|restaurante|delivery/i, Utensils],
  [/transporte|uber|ônibus|onibus/i, Bus],
  [/carro|combust/i, Car],
  [/saúde|saude|farm/i, HeartPulse],
  [/lazer|cinema|show/i, Popcorn],
  [/compra/i, ShoppingBag],
  [/educa|curso/i, GraduationCap],
  [/imposto|das|ir\b/i, Landmark],
  [/reserva/i, PiggyBank],
  [/projeto|venda|salário|salario|pró-labore|pro-labore/i, Coins],
]
export const iconeCategoria = (cat: string): LucideIcon => ICONES_CAT.find(([r]) => r.test(cat))?.[1] ?? Receipt

/** texto claro ou escuro conforme a cor de fundo */
export function tintaSobre(rgb: string): string {
  const m = rgb.match(/\d+/g)
  let [r, g, b] = [0, 0, 0]
  if (rgb.startsWith('#')) [r, g, b] = [1, 3, 5].map((i) => parseInt(rgb.slice(i, i + 2), 16))
  else if (m) [r, g, b] = m.slice(0, 3).map(Number)
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return l > 0.62 ? '#683c11' : '#fff8ea'
}
