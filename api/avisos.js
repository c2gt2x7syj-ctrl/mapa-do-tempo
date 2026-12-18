// Mapa do Tempo · envio dos avisos (Web Push sem dependências: RFC 8291 aes128gcm + VAPID RFC 8292)
// GET  (cron diário da Vercel, 8h de Brasília): envia os avisos do dia.
// POST { acao: 'teste', endpoint, auth }: manda um aviso de teste pro próprio aparelho.
// A chave privada fica só na variável MAPA_PUSH_CHAVE da Vercel.
import crypto from 'node:crypto'

const URL_RPC = 'https://mijpmknmarazjaiysmnc.supabase.co/rest/v1/rpc'
const CHAVE_PUBLICA_SUPABASE = 'sb_publishable_4MmJp7izM-JKWBgnhdCEsA_2uqRm00W'
export const VAPID_PUBLICA = 'BOIOzEpHPzjpClQmL4h9HJdxW2c5s2uCqtAA5izeXB0jdFCSAV1QnHjQXtuJAuiXcI84NHcKRKaRHtFHhqIGRQ4'
const ASSUNTO = 'mailto:ocupretar@gmail.com'

const b64url = (buf) => Buffer.from(buf).toString('base64url')
const deB64url = (t) => Buffer.from(String(t || ''), 'base64url')
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest()

function chaves() {
  const d = process.env.MAPA_PUSH_CHAVE || ''
  if (!d) return null
  return { d, segredo: crypto.createHash('sha256').update('mapa-rpc:' + d).digest('hex') }
}

function autorizacao(endpoint, d) {
  const pub = deB64url(VAPID_PUBLICA)
  const key = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: b64url(pub.subarray(1, 33)), y: b64url(pub.subarray(33, 65)), d }, format: 'jwk' })
  const cab = b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))
  const corpo = b64url(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: ASSUNTO }))
  const ass = crypto.sign('sha256', Buffer.from(cab + '.' + corpo), { key, dsaEncoding: 'ieee-p1363' })
  return 'vapid t=' + cab + '.' + corpo + '.' + b64url(ass) + ', k=' + VAPID_PUBLICA
}

function cifrar(inscricao, texto) {
  const uaPub = deB64url(inscricao.p256dh)
  const auth = deB64url(inscricao.auth)
  const ecdh = crypto.createECDH('prime256v1')
  const asPub = ecdh.generateKeys()
  const comum = ecdh.computeSecret(uaPub)
  const ikm = hmac(hmac(auth, comum), Buffer.concat([Buffer.from('WebPush: info\0'), uaPub, asPub, Buffer.from([1])]))
  const sal = crypto.randomBytes(16)
  const prk = hmac(sal, ikm)
  const cek = hmac(prk, Buffer.concat([Buffer.from('Content-Encoding: aes128gcm\0'), Buffer.from([1])])).subarray(0, 16)
  const nonce = hmac(prk, Buffer.concat([Buffer.from('Content-Encoding: nonce\0'), Buffer.from([1])])).subarray(0, 12)
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce)
  const corpo = Buffer.concat([c.update(Buffer.concat([Buffer.from(texto), Buffer.from([2])])), c.final(), c.getAuthTag()])
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096)
  return Buffer.concat([sal, rs, Buffer.from([asPub.length]), asPub, corpo])
}

async function enviar(inscricao, dados, d) {
  const r = await fetch(inscricao.endpoint, {
    method: 'POST',
    headers: { Authorization: autorizacao(inscricao.endpoint, d), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'normal' },
    body: cifrar(inscricao, JSON.stringify(dados).slice(0, 3000)),
    signal: AbortSignal.timeout(8000),
  })
  return r.status
}

async function rpc(fn, corpo) {
  const r = await fetch(URL_RPC + '/' + fn, { method: 'POST', headers: { apikey: CHAVE_PUBLICA_SUPABASE, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
  if (!r.ok) throw new Error(fn + ' ' + r.status)
  const t = await r.text()
  return t ? JSON.parse(t) : null
}

// data de hoje em Brasília
function hojeBR() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}
function horaBR() {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).format(new Date()))
}

function json(res, status, corpo) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(corpo))
}

async function lerCorpo(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  let d = ''
  for await (const p of req) { d += p; if (d.length > 4096) throw new Error('grande') }
  return JSON.parse(d || '{}')
}

export default async function handler(req, res) {
  const k = chaves()
  if (req.method === 'GET' && !k) return json(res, 200, { ok: true, ligado: false, publica: VAPID_PUBLICA })
  if (!k) return json(res, 503, { ok: false, erro: 'Os avisos ainda não foram configurados no servidor.' })

  if (req.method === 'POST') {
    try {
      const b = await lerCorpo(req)
      if (b.acao !== 'teste') return json(res, 400, { ok: false })
      const linhas = await rpc('mapa_push_teste', { p_segredo: k.segredo, p_endpoint: String(b.endpoint || ''), p_auth: String(b.auth || '') })
      if (!linhas || !linhas.length) return json(res, 404, { ok: false, erro: 'Aparelho não encontrado. Desligue e ligue os avisos de novo.' })
      const st = await enviar(linhas[0], { title: 'Mapa do Tempo', body: 'Avisos ligados. É assim que eles vão chegar, de manhã.', url: '/#/tempo', tag: 'mapa-teste' }, k.d)
      return json(res, st < 300 ? 200 : 502, { ok: st < 300 })
    } catch (e) {
      console.error(e)
      return json(res, 500, { ok: false, erro: 'Não consegui mandar o teste.' })
    }
  }

  if (req.method !== 'GET') return json(res, 405, { ok: false })
  // cron: só a partir das 7h de Brasília (o envio é idempotente, mas aviso de madrugada não)
  if (horaBR() < 7) return json(res, 200, { ok: true, cedo: true })
  try {
    const lote = (await rpc('mapa_push_lote', { p_segredo: k.segredo, p_hoje: hojeBR() })) || []
    let enviados = 0
    for (let i = 0; i < lote.length; i += 20) {
      await Promise.all(lote.slice(i, i + 20).map(async (a) => {
        try {
          const st = await enviar(a, { title: a.titulo, body: a.corpo, url: a.url || '/#/tempo', tag: 'mapa-' + a.chave }, k.d)
          if (st < 300) enviados++
          else if (st === 404 || st === 410) await rpc('mapa_push_apagar', { p_segredo: k.segredo, p_endpoint: a.endpoint })
        } catch (e) { console.warn('push falhou', e && e.message) }
      }))
    }
    return json(res, 200, { ok: true, devidos: lote.length, enviados })
  } catch (e) {
    console.error(e)
    return json(res, 500, { ok: false })
  }
}
