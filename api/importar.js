// Mapa do Tempo · traz eventos e prazos de outros apps.
// POST { tipo: 'ics', url }                       → link de agenda (Google, Outlook, Todoist, Asana, ClickUp…)
// POST { tipo: 'notion', token, banco, coluna? }   → banco de dados do Notion
// Devolve só a lista de eventos já normalizada (não é um proxy aberto: nada além disso sai daqui).
import dns from 'node:dns/promises'
import net from 'node:net'
import { lerIcs } from './_lib/ics.js'
import { json, lerCorpo } from './_lib/comum.js'

const DIA = 86400000
const janela = () => { const agora = Date.now(); return [agora - 31 * DIA, agora + 200 * DIA] }

function ipPrivado(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  }
  const x = ip.toLowerCase()
  return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80') || x.startsWith('::ffff:')
}

async function urlSegura(texto) {
  let u
  try { u = new URL(String(texto).trim().replace(/^webcals?:\/\//i, 'https://')) } catch { throw new Error('Esse link não parece um endereço válido.') }
  if (u.protocol !== 'https:') throw new Error('O link precisa começar com https:// (ou webcal://).')
  if (u.username || u.password || (u.port && u.port !== '443')) throw new Error('Esse link não é aceito.')
  if (net.isIP(u.hostname)) throw new Error('Use o endereço com nome do serviço, não um número de IP.')
  const ips = await dns.lookup(u.hostname, { all: true }).catch(() => [])
  if (!ips.length || ips.some((i) => ipPrivado(i.address))) throw new Error('Não consegui chegar nesse endereço.')
  return u
}

async function baixarIcs(link) {
  let u = await urlSegura(link)
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { redirect: 'manual', headers: { 'User-Agent': 'MapaDoTempo/1.0 (+https://mapa.ocupretar.com.br)', Accept: 'text/calendar, */*' }, signal: AbortSignal.timeout(12000) })
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = await urlSegura(new URL(r.headers.get('location'), u).href); continue }
    if (r.status === 404 || r.status === 410) throw new Error('A agenda não existe mais nesse link. Gere um link novo no app de origem.')
    if (r.status === 401 || r.status === 403) throw new Error('Esse link é privado ou expirou. Copie de novo o endereço secreto no app de origem.')
    if (!r.ok) throw new Error('O app de origem não respondeu agora. Tento de novo mais tarde.')
    const leitor = r.body.getReader()
    let bytes = 0; const partes = []
    for (;;) { const { done, value } = await leitor.read(); if (done) break; bytes += value.length; if (bytes > 6_000_000) { leitor.cancel(); throw new Error('Essa agenda é grande demais.') } partes.push(value) }
    const texto = Buffer.concat(partes).toString('utf8')
    if (!texto.includes('BEGIN:VCALENDAR')) throw new Error('Esse link não é de uma agenda (.ics). Confira se copiou o endereço iCal.')
    const nome = (texto.match(/\r?\nX-WR-CALNAME:([^\r\n]+)/) || [])[1]
    return { nome: nome ? nome.trim().slice(0, 60) : null, texto }
  }
  throw new Error('Redirecionamentos demais nesse link.')
}

// ————— Notion —————
const FEITO = /^(done|feito|feita|conclu[ií]d[oa]|finalizad[oa]|entregue|completo|completed|complete|arquivado)$/i
const idDoBanco = (t) => { const m = String(t || '').replace(/-/g, '').match(/[0-9a-f]{32}/i); return m ? m[0] : null }
const textoDe = (arr) => (arr || []).map((x) => x.plain_text || '').join('').trim()

async function notion(token, caminho, corpo) {
  const r = await fetch('https://api.notion.com/v1/' + caminho, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(12000),
  })
  const j = await r.json().catch(() => ({}))
  if (r.status === 401) throw new Error('O Notion não aceitou essa chave. Copie de novo o "Internal Integration Secret".')
  if (r.status === 404) throw new Error('Não achei esse banco. No Notion, abra o banco, toque em ••• > Conexões e adicione a integração "Mapa do Tempo".')
  if (!r.ok) throw new Error(j.message ? 'Notion: ' + j.message : 'O Notion não respondeu agora.')
  return j
}

async function lerNotion(token, banco, coluna) {
  const id = idDoBanco(banco)
  if (!id) throw new Error('Cole o link do banco de dados do Notion (aquele com um código longo no fim).')
  if (!/^(secret_|ntn_)[\w-]{20,}$/.test(String(token || '').trim())) throw new Error('A chave do Notion começa com "ntn_" ou "secret_".')
  const db = await notion(token, 'databases/' + id)
  const props = Object.entries(db.properties || {})
  const titulo = props.find(([, p]) => p.type === 'title')?.[0]
  const datas = props.filter(([, p]) => p.type === 'date').map(([n]) => n)
  if (!datas.length) throw new Error('Esse banco não tem nenhuma coluna de data. Crie uma (ex.: Prazo) e tente de novo.')
  const col = coluna && datas.includes(coluna) ? coluna : (datas.find((n) => /prazo|deadline|entrega|data|due/i.test(n)) || datas[0])
  const status = props.find(([, p]) => p.type === 'status' || (p.type === 'select' && /status|etapa/i.test(p.name || '')))?.[0]
  const check = props.find(([, p]) => p.type === 'checkbox' && /feito|done|conclu/i.test(p.name || ''))?.[0]
  const [de] = janela()
  const itens = []
  let cursor
  for (let pg = 0; pg < 6; pg++) {
    const r = await notion(token, `databases/${id}/query`, { page_size: 100, start_cursor: cursor, filter: { property: col, date: { on_or_after: new Date(de).toISOString().slice(0, 10) } } })
    for (const p of r.results || []) {
      const d = p.properties?.[col]?.date
      if (!d?.start) continue
      const com = d.start.length > 10
      const inst = (s) => { const x = new Date(s); const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(x); const o = Object.fromEntries(f.map((y) => [y.type, y.value])); return { data: `${o.year}-${o.month}-${o.day}`, hora: `${o.hour === '24' ? '00' : o.hour}:${o.minute}` } }
      const a = com ? inst(d.start) : { data: d.start.slice(0, 10) }
      const b = com && d.end && d.end.length > 10 ? inst(d.end) : null
      const st = status ? (p.properties[status].status?.name || p.properties[status].select?.name || '') : ''
      const feito = FEITO.test(st.trim()) || (check ? !!p.properties[check].checkbox : false)
      itens.push({ uid: p.id, titulo: (titulo ? textoDe(p.properties[titulo].title) : '') || 'Sem título', data: a.data, hora: a.hora, horaFim: b && b.data === a.data ? b.hora : undefined, url: p.url, feito, notas: st ? `Status no Notion: ${st}` : undefined })
    }
    if (!r.has_more) break
    cursor = r.next_cursor
  }
  return { nome: textoDe(db.title) || 'Notion', colunas: datas, coluna: col, itens }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false })
  // só o próprio Mapa chama (o navegador manda a origem)
  const origem = req.headers.origin || ''
  if (origem && !/^https:\/\/(mapa\.ocupretar\.com\.br|mapa-do-tempo[\w-]*\.vercel\.app)$/.test(origem)) return json(res, 403, { ok: false })
  try {
    const b = await lerCorpo(req)
    if (b.tipo === 'ics') {
      const { nome, texto } = await baixarIcs(b.url)
      const [de, ate] = janela()
      return json(res, 200, { ok: true, nome, itens: lerIcs(texto, de, ate) })
    }
    if (b.tipo === 'notion') {
      const r = await lerNotion(String(b.token || '').trim(), b.banco, b.coluna)
      return json(res, 200, { ok: true, ...r })
    }
    return json(res, 400, { ok: false, erro: 'Tipo desconhecido.' })
  } catch (e) {
    return json(res, 200, { ok: false, erro: e && e.message ? e.message : 'Não consegui ler agora.' })
  }
}
