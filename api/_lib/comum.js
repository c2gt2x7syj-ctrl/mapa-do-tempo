import crypto from 'node:crypto'

export const URL_RPC = 'https://mijpmknmarazjaiysmnc.supabase.co/rest/v1/rpc'
const CHAVE_PUBLICA_SUPABASE = 'sb_publishable_4MmJp7izM-JKWBgnhdCEsA_2uqRm00W'

/** segredo do servidor, derivado da chave dos avisos (MAPA_PUSH_CHAVE na Vercel) */
export function segredo() {
  const d = process.env.MAPA_PUSH_CHAVE || ''
  return d ? crypto.createHash('sha256').update('mapa-rpc:' + d).digest('hex') : null
}

export async function rpc(fn, corpo) {
  const r = await fetch(URL_RPC + '/' + fn, { method: 'POST', headers: { apikey: CHAVE_PUBLICA_SUPABASE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
  if (!r.ok) throw new Error(fn + ' ' + r.status)
  const t = await r.text()
  return t ? JSON.parse(t) : null
}

export function json(res, status, corpo) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(corpo))
}

export async function lerCorpo(req, max = 8192) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  let d = ''
  for await (const p of req) { d += p; if (d.length > max) throw new Error('grande') }
  return JSON.parse(d || '{}')
}
