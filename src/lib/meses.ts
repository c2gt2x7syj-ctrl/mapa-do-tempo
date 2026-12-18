/**
 * Paleta de cada mês, feita com as cores do calendário Mapa do Tempo
 * (rosa, laranja, oliva, marrom, ouro, azul, céu, lavanda) e seguindo as estações
 * do hemisfério sul: verão laranja, outono ouro, inverno marrom, primavera rosa.
 *
 * - topo: três tons claros do degradê da abertura (texto marrom por cima)
 * - forte: a cor de destaque do mês (blocos cheios, dia escolhido, filtro ativo)
 * - suave: o tom claro para abas ativas e o brilho do fundo
 * - tinta: cor do texto sobre `forte`
 */
export interface PaletaMes {
  nome: string
  topo: [string, string, string]
  forte: string
  suave: string
  tinta: string
}

const ESCURO = '#683c11'
const CLARO = '#fffef6'

export const PALETAS: PaletaMes[] = [
  { nome: 'Sol de janeiro', topo: ['#ffd27a', '#ff9a6b', '#ff8cc5'], forte: '#e84e1b', suave: '#ffd9c4', tinta: CLARO },
  { nome: 'Carnaval', topo: ['#ff8cc5', '#ffb36b', '#ceff00'], forte: '#ef5da0', suave: '#ffd0e8', tinta: ESCURO },
  { nome: 'Fim do verão', topo: ['#ffb36b', '#f5d94a', '#9fd9ee'], forte: '#f0802a', suave: '#ffe0c2', tinta: ESCURO },
  { nome: 'Primeira colheita', topo: ['#f5d94a', '#d8ec7a', '#9fd9ee'], forte: '#f5b819', suave: '#fff0b8', tinta: ESCURO },
  { nome: 'Ouro de maio', topo: ['#f5d94a', '#ffb36b', '#e3c49a'], forte: '#d99a0f', suave: '#fbe7b0', tinta: ESCURO },
  { nome: 'Fogueira', topo: ['#d8ec7a', '#f5d94a', '#e3a56b'], forte: '#95c11f', suave: '#e6f4b8', tinta: ESCURO },
  { nome: 'Raiz', topo: ['#e3c49a', '#f5d94a', '#d9c2f0'], forte: '#683c11', suave: '#ecdcc6', tinta: CLARO },
  { nome: 'Vento de agosto', topo: ['#e3a56b', '#ff9a6b', '#ffb0d4'], forte: '#8a4a1a', suave: '#f3d6c0', tinta: CLARO },
  { nome: 'Primeiras flores', topo: ['#d9c2f0', '#ffb0d4', '#d8ec7a'], forte: '#c99aea', suave: '#ece0fa', tinta: ESCURO },
  { nome: 'Florada', topo: ['#ff8cc5', '#d9c2f0', '#9fd9ee'], forte: '#ef5da0', suave: '#ffd0e8', tinta: ESCURO },
  { nome: 'Céu aberto', topo: ['#9fd9ee', '#ff8cc5', '#f5d94a'], forte: '#14a8dc', suave: '#c9ecf8', tinta: CLARO },
  { nome: 'Virada', topo: ['#8fdcf5', '#ff9fce', '#e9f75a'], forte: '#e84e1b', suave: '#ffe0cf', tinta: CLARO },
]

export const paletaDoMes = (mes: number) => PALETAS[((mes % 12) + 12) % 12]

/** variáveis CSS do mês, para usar em qualquer componente (bg-[var(--mes-forte)] etc.) */
export function varsDoMes(mes: number): Record<string, string> {
  const p = paletaDoMes(mes)
  return {
    '--mes-a': p.topo[0],
    '--mes-b': p.topo[1],
    '--mes-c': p.topo[2],
    '--mes-forte': p.forte,
    '--mes-suave': p.suave,
    '--mes-tinta': p.tinta,
  }
}
