// Leitura e escrita de agendas .ics (RFC 5545) sem dependências.
const TZ = 'America/Sao_Paulo'
const pad = (n) => String(n).padStart(2, '0')

/** horário local de Brasília a partir de um instante UTC */
function emBrasilia(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` }
}
/** instante UTC de um horário "de parede" num fuso */
function instante(a, m, d, h, mi, s, tz) {
  const chute = Date.UTC(a, m - 1, d, h, mi, s)
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date(chute)).map((x) => [x.type, x.value]))
    const visto = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second)
    return chute - (visto - chute)
  } catch { return chute }
}

/** lê DTSTART/DTEND: { diaInteiro, ms } ou { diaInteiro, data } */
function lerData(valor, params) {
  const v = String(valor || '').trim()
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/)
  if (!m) return null
  const [, a, me, d, h, mi, s, z] = m
  if (!h || params.VALUE === 'DATE') return { diaInteiro: true, data: `${a}-${me}-${d}` }
  const tz = z ? 'UTC' : params.TZID ? params.TZID.replace(/^"|"$/g, '') : TZ
  const ms = z ? Date.UTC(+a, +me - 1, +d, +h, +mi, +(s || 0)) : instante(+a, +me, +d, +h, +mi, +(s || 0), tz)
  return { diaInteiro: false, ms }
}

const desesc = (t) => String(t || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
const LINK_REUNIAO = /https:\/\/(?:meet\.google\.com\/[a-z0-9-]+|[\w.-]*zoom\.us\/[^\s<>"\\]+|teams\.microsoft\.com\/[^\s<>"\\]+|teams\.live\.com\/[^\s<>"\\]+)/i
const DIAS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }

function linhas(texto) {
  return String(texto).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/)
}

/** quebra cada linha em nome, parâmetros e valor */
function campo(l) {
  const i = l.indexOf(':')
  if (i < 0) return null
  const [nome, ...ps] = l.slice(0, i).split(';')
  const params = {}
  for (const p of ps) { const [k, v] = p.split('='); if (k) params[k.toUpperCase()] = v ?? '' }
  return { nome: nome.toUpperCase(), params, valor: l.slice(i + 1) }
}

/** expande repetições simples (diária, semanal, mensal, anual) dentro da janela */
function repeticoes(ini, regra, exdatas, de, ate) {
  const r = Object.fromEntries(regra.split(';').map((x) => x.split('=')))
  const freq = r.FREQ, intervalo = Math.max(1, +(r.INTERVAL || 1)), limite = r.COUNT ? +r.COUNT : 730
  const ateRegra = r.UNTIL ? (lerData(r.UNTIL, {}) || {}).ms ?? Date.parse(r.UNTIL.replace(/^(\d{4})(\d{2})(\d{2}).*/, '$1-$2-$3T23:59:59Z')) : Infinity
  const byday = r.BYDAY ? r.BYDAY.split(',').map((x) => DIAS[x.slice(-2)]).filter((x) => x !== undefined) : null
  const saida = []
  const base = new Date(ini)
  let n = 0
  for (let k = 0; k < 2000 && n < limite; k++) {
    const candidatos = []
    const d = new Date(base)
    if (freq === 'DAILY') d.setUTCDate(base.getUTCDate() + k * intervalo), candidatos.push(d)
    else if (freq === 'WEEKLY') {
      const semana = new Date(base); semana.setUTCDate(base.getUTCDate() + k * 7 * intervalo)
      const dias = byday && byday.length ? byday : [base.getUTCDay()]
      for (const dia of dias.sort()) { const x = new Date(semana); x.setUTCDate(semana.getUTCDate() + (dia - semana.getUTCDay())); if (x >= base) candidatos.push(x) }
    } else if (freq === 'MONTHLY') d.setUTCMonth(base.getUTCMonth() + k * intervalo), candidatos.push(d)
    else if (freq === 'YEARLY') d.setUTCFullYear(base.getUTCFullYear() + k * intervalo), candidatos.push(d)
    else break
    for (const c of candidatos) {
      const ms = c.getTime()
      if (ms > ateRegra || ms > ate || n >= limite) return saida
      n++
      if (ms >= de && !exdatas.has(ms)) saida.push(ms)
    }
  }
  return saida
}

/**
 * Lê um .ics e devolve eventos normalizados no horário de Brasília, dentro da janela [de, ate] (ms).
 * Reuniões canceladas saem; links do Meet/Zoom/Teams são achados no evento.
 */
export function lerIcs(texto, de, ate, max = 600) {
  const eventos = []
  let atual = null
  for (const l of linhas(texto)) {
    if (l === 'BEGIN:VEVENT') { atual = { ex: [] }; continue }
    if (l === 'END:VEVENT') { if (atual) eventos.push(atual); atual = null; continue }
    if (!atual) continue
    const c = campo(l)
    if (!c) continue
    if (c.nome === 'EXDATE') { for (const v of c.valor.split(',')) atual.ex.push(lerData(v, c.params)) } else atual[c.nome] = c
  }
  const sobrescritos = new Map()
  for (const e of eventos) if (e['RECURRENCE-ID']) { const rid = lerData(e['RECURRENCE-ID'].valor, e['RECURRENCE-ID'].params); if (rid) sobrescritos.set(`${e.UID?.valor}|${rid.ms ?? rid.data}`, e) }

  const saida = []
  const montar = (e, ini, fim, uid) => {
    const texto = [e.DESCRIPTION?.valor, e['X-GOOGLE-CONFERENCE']?.valor, e.LOCATION?.valor, e.URL?.valor].map(desesc).join('\n')
    const link = (e['X-GOOGLE-CONFERENCE']?.valor || '').match(LINK_REUNIAO)?.[0] || texto.match(LINK_REUNIAO)?.[0]
    const local = desesc(e.LOCATION?.valor || '')
    const item = { uid, titulo: desesc(e.SUMMARY?.valor || 'Sem título').slice(0, 120), notas: desesc(e.DESCRIPTION?.valor || '').replace(/<[^>]+>/g, ' ').replace(/\s+\n/g, '\n').trim().slice(0, 600) || undefined, link, local: local && !LINK_REUNIAO.test(local) ? local.slice(0, 160) : undefined }
    if (ini.diaInteiro) return { ...item, data: ini.data }
    const a = emBrasilia(ini.ms)
    const b = fim && !fim.diaInteiro ? emBrasilia(fim.ms) : null
    return { ...item, data: a.data, hora: a.hora, horaFim: b && b.data === a.data ? b.hora : undefined }
  }
  const dentro = (ini) => { const ms = ini.diaInteiro ? Date.parse(ini.data + 'T12:00:00Z') : ini.ms; return ms >= de && ms <= ate }

  for (const e of eventos) {
    if (e['RECURRENCE-ID']) continue
    if ((e.STATUS?.valor || '').toUpperCase() === 'CANCELLED') continue
    const ini = e.DTSTART && lerData(e.DTSTART.valor, e.DTSTART.params)
    if (!ini) continue
    const fim = e.DTEND && lerData(e.DTEND.valor, e.DTEND.params)
    const uid = (e.UID?.valor || `${e.SUMMARY?.valor}-${e.DTSTART.valor}`).slice(0, 200)
    if (e.RRULE) {
      const iniMs = ini.diaInteiro ? Date.parse(ini.data + 'T12:00:00Z') : ini.ms
      const dur = fim ? (fim.diaInteiro ? 0 : fim.ms - iniMs) : 0
      const ex = new Set(e.ex.filter(Boolean).map((x) => (x.diaInteiro ? Date.parse(x.data + 'T12:00:00Z') : x.ms)))
      for (const ms of repeticoes(iniMs, e.RRULE.valor, ex, de, ate)) {
        const chave = ini.diaInteiro ? new Date(ms).toISOString().slice(0, 10) : ms
        const outro = sobrescritos.get(`${e.UID?.valor}|${chave}`)
        if (outro) {
          if ((outro.STATUS?.valor || '').toUpperCase() === 'CANCELLED') continue
          const oi = lerData(outro.DTSTART.valor, outro.DTSTART.params), of = outro.DTEND && lerData(outro.DTEND.valor, outro.DTEND.params)
          if (oi) saida.push(montar({ ...e, ...outro }, oi, of, `${uid}|${chave}`))
          continue
        }
        const i2 = ini.diaInteiro ? { diaInteiro: true, data: new Date(ms).toISOString().slice(0, 10) } : { diaInteiro: false, ms }
        const f2 = ini.diaInteiro ? null : { diaInteiro: false, ms: ms + dur }
        saida.push(montar(e, i2, f2, `${uid}|${chave}`))
        if (saida.length >= max) break
      }
    } else if (dentro(ini)) saida.push(montar(e, ini, fim, uid))
    if (saida.length >= max) break
  }
  return saida.sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || ''))).slice(0, max)
}

// ————— escrita: o Mapa como agenda assinável —————
const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
const dobrar = (l) => { const out = []; let s = l; while (Buffer.byteLength(s) > 74) { let i = 74; while (Buffer.byteLength(s.slice(0, i)) > 74) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i) } out.push(s); return out.join('\r\n') }
const carimbo = (d, h) => d.replace(/-/g, '') + (h ? `T${h.replace(':', '')}00` : '')
const diaSeguinte = (d) => { const [a, m, x] = d.split('-').map(Number); return new Date(Date.UTC(a, m - 1, x + 1)).toISOString().slice(0, 10) }
const maisUmaHora = (h) => { const [a, b] = h.split(':').map(Number); return `${pad(Math.min(23, a + 1))}:${pad(b)}` }
const brl = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0)
const NOMES = { projeto: 'Projeto', reuniao: 'Reunião', lancamento: 'Lançamento', viagem: 'Viagem', pausa: 'Pausa', imposto: 'Imposto', vencimento: 'Vencimento' }

export function escreverIcs(dados) {
  const agora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const fontesIcs = new Set((dados.fontes || []).filter((f) => f.tipo === 'ics').map((f) => f.id))
  const ev = []
  const vevento = (uid, data, hora, horaFim, titulo, desc, local, url, alarme) => {
    const al = alarme === undefined || alarme === null ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(titulo)}`,
      hora ? `TRIGGER:-PT${alarme}M` : `TRIGGER:${alarme >= 1440 ? '-PT15H' : 'PT9H'}`, 'END:VALARM']
    ev.push('BEGIN:VEVENT', `UID:${uid}@mapa.ocupretar.com.br`, `DTSTAMP:${agora}`,
      hora ? `DTSTART;TZID=${TZ}:${carimbo(data, hora)}` : `DTSTART;VALUE=DATE:${carimbo(data)}`,
      hora ? `DTEND;TZID=${TZ}:${carimbo(data, horaFim || maisUmaHora(hora))}` : `DTEND;VALUE=DATE:${carimbo(diaSeguinte(data))}`,
      `SUMMARY:${esc(titulo)}`, desc ? `DESCRIPTION:${esc(desc)}` : '', local ? `LOCATION:${esc(local)}` : '', url ? `URL:${url}` : '', ...al, 'END:VEVENT')
  }
  for (const m of dados.marcos || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.data || '')) continue
    if (m.origem && fontesIcs.has(m.origem.fonteId)) continue // veio da sua agenda: não devolve duplicado
    const desc = [NOMES[m.tipo] || '', m.notas, m.link ? `Link da reunião: ${m.link}` : '', m.impactaCaixa ? 'Mexe no bolso' : '', 'Mapa do Tempo · mapa.ocupretar.com.br'].filter(Boolean).join('\n')
    vevento(m.id, m.data, m.hora, m.horaFim, (m.feito ? '✓ ' : '') + m.titulo, desc, m.local || m.link, m.link, m.feito ? undefined : m.alarme)
  }
  for (const l of dados.lancamentos || []) {
    if (l.status !== 'previsto' || l.tipo === 'entrada' || l.marcoId || !/^\d{4}-\d{2}-\d{2}$/.test(l.data || '')) continue
    vevento('conta-' + l.id, l.data, null, null, `Conta: ${l.categoria} · ${brl(l.valor)}`, 'Prevista no Caixa do Mapa do Tempo', null, null)
  }
  const cab = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ocupretar//Mapa do Tempo//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Mapa do Tempo', `X-WR-TIMEZONE:${TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    'BEGIN:VTIMEZONE', `TZID:${TZ}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE']
  return [...cab, ...ev.filter(Boolean), 'END:VCALENDAR'].map(dobrar).join('\r\n') + '\r\n'
}
