/**
 * Ciclo das estações do Mapa do Tempo (hemisfério sul):
 * verão = laranja, outono = amarelo ouro, inverno = marrom, primavera = rosa.
 * As linhas do material são tratadas como um degradê contínuo ao longo do ano:
 * cada linha avança um pouco no ciclo, então o mês atual aparece na linha de fora
 * e a próxima estação vai chegando linha a linha.
 */
type RGB = [number, number, number]

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB

// âncoras no meio de cada estação, em posição do ciclo 0..4
const ANCORAS: RGB[] = [hex('#e84e1b'), hex('#f5b819'), hex('#683c11'), hex('#ef5da0')]
export const ESTACOES = [
  { nome: 'Verão', cor: '#e84e1b', sentido: 'energia, expansão e calor' },
  { nome: 'Outono', cor: '#f5b819', sentido: 'colheita, transição e desapego' },
  { nome: 'Inverno', cor: '#683c11', sentido: 'recolhimento, introspecção e raízes' },
  { nome: 'Primavera', cor: '#ef5da0', sentido: 'florescimento, novos começos e leveza' },
]

/** posição no ciclo para um mês (0..11) com fração do mês (0..1). Verão pleno em fevereiro. */
export function posicaoNoCiclo(mes: number, fracao = 0.5): number {
  // fevereiro (mes 1) = 0 (verão), maio = 1 (outono), agosto = 2 (inverno), novembro = 3 (primavera)
  const meses = mes + fracao - 1.5
  return (((meses / 3) % 4) + 4) % 4
}

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB
const css = (c: RGB) => `rgb(${c[0]} ${c[1]} ${c[2]})`

export function corNoCiclo(pos: number): string {
  const p = ((pos % 4) + 4) % 4
  const i = Math.floor(p)
  const t = p - i
  // suaviza a passagem para as âncoras ficarem "seguradas" um pouco antes de mudar
  const s = t * t * (3 - 2 * t)
  return css(mix(ANCORAS[i], ANCORAS[(i + 1) % 4], s))
}

export const estacaoDoMes = (mes: number) => ESTACOES[Math.round(posicaoNoCiclo(mes)) % 4]

/** n linhas concêntricas: da linha de fora (mês atual) para dentro (o que vem depois) */
export function linhasDoCiclo(mes: number, fracao: number, n: number, passo = 0.3): string[] {
  const p0 = posicaoNoCiclo(mes, fracao)
  return Array.from({ length: n }, (_, k) => corNoCiclo(p0 + k * passo))
}

/** o ano inteiro como 12 linhas, uma por mês */
export function linhasDoAno(): string[] {
  return Array.from({ length: 12 }, (_, m) => corNoCiclo(posicaoNoCiclo(m)))
}
