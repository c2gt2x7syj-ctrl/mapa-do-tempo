import type { Dados } from '../types'
import { PALETAS } from './meses'
import { MESES, hoje } from './util'
import { GUIAS } from '../content/guias'

/** foto escolhida → quadrado de 320 px em JPEG (leve pra guardar e sincronizar) */
export async function fotoQuadrada(arquivo: File, lado = 320): Promise<string> {
  const url = URL.createObjectURL(arquivo)
  try {
    const img = await carregar(url)
    const c = document.createElement('canvas')
    c.width = c.height = lado
    const g = c.getContext('2d')!
    const m = Math.min(img.naturalWidth, img.naturalHeight)
    g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, lado, lado)
    return c.toDataURL('image/jpeg', 0.84)
  } finally { URL.revokeObjectURL(url) }
}

function carregar(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src })
}

function quebrar(g: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = []
  let atual = ''
  for (const p of texto.split(' ')) {
    const teste = atual ? `${atual} ${p}` : p
    if (g.measureText(teste).width > largura && atual) { linhas.push(atual); atual = p } else atual = teste
  }
  if (atual) linhas.push(atual)
  return linhas
}

function pilula(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = h / 2) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fill()
}

/**
 * Card de stories (1080 × 1920): degradê do mês, foto, frase do mês, números e o convite.
 */
export async function cartaoStories(dados: Dados, opcoes: { nome?: string; frase: string }): Promise<Blob> {
  await Promise.all([
    document.fonts.load('900 120px Figtree'), document.fonts.load('700 60px Figtree'), document.fonts.load('500 40px Figtree'),
    document.fonts.load('500 30px "IBM Plex Mono", ui-monospace, monospace'),
  ]).catch(() => null)
  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  const h = hoje()
  const mes = Number(h.slice(5, 7)) - 1
  const pal = PALETAS[mes]
  const tinta = '#683c11'

  // fundo: degradê do mês + brilho no canto
  const fundo = g.createLinearGradient(0, 0, W * 0.6, H)
  fundo.addColorStop(0, pal.topo[0]); fundo.addColorStop(0.55, pal.topo[1]); fundo.addColorStop(1, pal.topo[2])
  g.fillStyle = fundo; g.fillRect(0, 0, W, H)
  const brilho = g.createRadialGradient(W, H, 0, W, H, 900)
  brilho.addColorStop(0, pal.forte + 'cc'); brilho.addColorStop(1, pal.forte + '00')
  g.fillStyle = brilho; g.fillRect(0, 0, W, H)

  // formas do calendário ao fundo
  g.fillStyle = 'rgba(255,255,255,.28)'
  g.beginPath(); g.arc(940, 300, 190, 0, Math.PI * 2); g.fill()
  g.save(); g.translate(150, 1480); g.rotate(Math.PI / 4); g.beginPath(); g.roundRect(-70, -70, 140, 140, 22); g.fill(); g.restore()
  g.beginPath(); g.roundRect(860, 1250, 150, 150, 26); g.fill()

  // selo
  g.font = '700 38px Figtree, system-ui, sans-serif'
  const selo = 'OCP Mapa do Tempo'
  const sw = g.measureText(selo).width + 64
  g.fillStyle = '#ffffff'; pilula(g, 80, 110, sw, 78, 24)
  g.fillStyle = tinta; g.textBaseline = 'middle'; g.fillText(selo, 112, 150)

  // foto
  const cx = W / 2, cy = 560, r = 210
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, r + 16, 0, Math.PI * 2); g.fill()
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.clip()
  if (dados.perfil?.foto) {
    const foto = await carregar(dados.perfil.foto)
    g.drawImage(foto, cx - r, cy - r, r * 2, r * 2)
  } else {
    g.fillStyle = pal.forte; g.fillRect(cx - r, cy - r, r * 2, r * 2)
    g.fillStyle = '#ffffff'; g.font = '900 200px Figtree, system-ui, sans-serif'; g.textAlign = 'center'
    g.fillText((opcoes.nome || 'M').slice(0, 1).toUpperCase(), cx, cy + 8)
  }
  g.restore()

  // título
  g.textAlign = 'center'; g.fillStyle = tinta
  g.font = '700 58px Figtree, system-ui, sans-serif'
  g.fillText(opcoes.nome ? `${opcoes.nome.split(' ')[0]} tá organizando ${MESES[mes]} no` : `organizando ${MESES[mes]} no`, cx, 880)
  g.font = '900 132px Figtree, system-ui, sans-serif'
  g.fillText('Mapa do Tempo', cx, 1000)

  // frase do mês
  g.font = '500 50px Figtree, system-ui, sans-serif'
  const linhas = quebrar(g, `“${opcoes.frase}”`, 880)
  linhas.forEach((l, k) => g.fillText(l, cx, 1130 + k * 66))

  // números
  const mesIso = h.slice(0, 7)
  const nums: [string, string][] = [
    [String(dados.marcos.filter((m) => m.data.startsWith(mesIso)).length), 'eventos no mês'],
    [String(dados.marcos.filter((m) => !m.feito && m.data >= h).length), 'pela frente'],
    [`${GUIAS.filter((x) => dados.lidos.includes(x.id)).length}/${GUIAS.length}`, 'guias lidos'],
  ]
  const yN = 1330, wN = 290, gap = 25, x0 = (W - (wN * 3 + gap * 2)) / 2
  nums.forEach(([v, rot], k) => {
    const x = x0 + k * (wN + gap)
    g.fillStyle = 'rgba(255,255,255,.9)'; pilula(g, x, yN, wN, 200, 40)
    g.fillStyle = tinta; g.textAlign = 'center'
    g.font = '900 92px Figtree, system-ui, sans-serif'; g.fillText(v, x + wN / 2, yN + 88)
    g.font = '500 30px "IBM Plex Mono", ui-monospace, monospace'; g.fillText(rot.toUpperCase(), x + wN / 2, yN + 156)
  })

  // convite
  g.fillStyle = '#ceff00'; pilula(g, 140, 1640, W - 280, 120)
  g.fillStyle = tinta; g.font = '900 50px Figtree, system-ui, sans-serif'; g.fillText('mapa.ocupretar.com.br', cx, 1702)
  g.font = '500 36px Figtree, system-ui, sans-serif'; g.fillText('Gratuito. Vem organizar o mês também.', cx, 1820)

  return await new Promise<Blob>((ok, erro) => c.toBlob((b) => (b ? ok(b) : erro(new Error('canvas'))), 'image/png'))
}

/** abre a folha de compartilhar com a imagem (no celular aparece Instagram › Stories) */
export async function compartilharImagem(blob: Blob): Promise<'compartilhado' | 'baixado' | 'nada'> {
  const arquivo = new File([blob], 'meu-mapa-do-tempo.png', { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: 'Mapa do Tempo', text: 'mapa.ocupretar.com.br' })
      return 'compartilhado'
    }
  } catch (e) { if ((e as Error)?.name === 'AbortError') return 'nada' }
  baixar(blob)
  return 'baixado'
}

export function baixar(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'meu-mapa-do-tempo.png'; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
