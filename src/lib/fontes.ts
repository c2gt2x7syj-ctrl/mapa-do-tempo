import type { Dados, Fonte, Marco, TipoMarco } from '../types'
/** id fixo por fonte + evento: o mesmo evento importado em dois aparelhos vira um só ao juntar com a conta */
function idImportado(fonteId: string, uid: string) {
  let h1 = 0x811c9dc5, h2 = 0x01000193
  for (const c of fonteId + '|' + uid) { h1 = Math.imul(h1 ^ c.charCodeAt(0), 16777619); h2 = Math.imul(h2 ^ c.charCodeAt(0), 2246822519) }
  return 'imp-' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)
}

/** evento vindo de outro app, já normalizado pelo /api/importar */
export interface Importado {
  uid: string
  titulo: string
  data: string // YYYY-MM-DD
  hora?: string
  horaFim?: string
  link?: string
  local?: string
  notas?: string
  url?: string
  feito?: boolean
}

const tipoDe = (f: Fonte, i: Importado): TipoMarco => (f.tipo === 'notion' ? 'projeto' : i.hora || i.link ? 'reuniao' : 'projeto')

/**
 * Junta o que veio de uma fonte com os eventos do Mapa.
 * - atualiza título, data, hora, link e local do que já tinha vindo (pela uid)
 * - cria o que é novo
 * - tira o que sumiu lá, mas só se ainda não passou (o passado fica como registro)
 * - "feito" marcado no Mapa nunca é desfeito pela importação
 */
export function aplicarImportacao(dados: Dados, fonte: Fonte, itens: Importado[], hoje: string): { dados: Dados; novos: number; mudados: number; removidos: number } {
  const daFonte = new Map(dados.marcos.filter((m) => m.origem?.fonteId === fonte.id).map((m) => [m.origem!.uid, m]))
  const vistos = new Set<string>()
  let novos = 0, mudados = 0
  const resultado: Marco[] = dados.marcos.filter((m) => m.origem?.fonteId !== fonte.id)
  for (const i of itens) {
    if (!i.uid || !/^\d{4}-\d{2}-\d{2}$/.test(i.data) || vistos.has(i.uid)) continue
    vistos.add(i.uid)
    const antes = daFonte.get(i.uid)
    const base: Marco = {
      id: antes?.id ?? idImportado(fonte.id, i.uid),
      titulo: (i.titulo || 'Sem título').slice(0, 120),
      data: i.data,
      tipo: antes?.tipo ?? tipoDe(fonte, i),
      impactaCaixa: antes?.impactaCaixa ?? false,
      feito: antes?.feito || i.feito || undefined,
      hora: i.hora, horaFim: i.horaFim, link: i.link, local: i.local, notas: i.notas?.slice(0, 600),
      origem: { fonteId: fonte.id, uid: i.uid, url: i.url },
    }
    if (!antes) novos++
    else if (antes.titulo !== base.titulo || antes.data !== base.data || antes.hora !== base.hora || antes.link !== base.link || antes.local !== base.local) mudados++
    resultado.push(base)
  }
  let removidos = 0
  for (const [uid, m] of daFonte) {
    if (vistos.has(uid)) continue
    if (m.data < hoje) resultado.push(m) // passado fica
    else removidos++
  }
  return { dados: { ...dados, marcos: resultado }, novos, mudados, removidos }
}

export const NOME_ORIGEM = (f?: Fonte) => (f ? (f.tipo === 'notion' ? `do Notion · ${f.nome}` : `de ${f.nome}`) : 'de outro app')
