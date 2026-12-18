// Mapa do Tempo · agenda assinável (.ics) com os eventos e as contas previstas da conta.
// GET /api/agenda?t=TOKEN  (link pessoal gerado em Conta e ajustes; dá pra trocar a qualquer hora)
import { escreverIcs } from './_lib/ics.js'
import { rpc, segredo } from './_lib/comum.js'

export default async function handler(req, res) {
  const s = segredo()
  const token = String((req.query && req.query.t) || new URL(req.url, 'https://x').searchParams.get('t') || '').replace(/\.ics$/, '')
  if (!s || !/^[A-Za-z0-9_-]{30,80}$/.test(token)) { res.statusCode = 404; return res.end('Agenda não encontrada.') }
  try {
    const dados = await rpc('mapa_feed_dados', { p_segredo: s, p_token: token })
    if (!dados) { res.statusCode = 404; return res.end('Esse link de agenda foi trocado ou desligado.') }
    res.statusCode = 200
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
    res.setHeader('Content-Disposition', 'inline; filename="mapa-do-tempo.ics"')
    res.setHeader('Cache-Control', 'private, max-age=900')
    res.end(escreverIcs(dados))
  } catch (e) {
    console.error(e)
    res.statusCode = 503
    res.end('Agenda indisponível agora.')
  }
}
