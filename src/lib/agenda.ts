import type { Marco } from '../types'

/** Convites como no Radar: abrir no Google Agenda, baixar .ics (Apple/Outlook) e sala do Google Meet. */
const TZ = 'America/Sao_Paulo'
export const URL_NOVO_MEET = 'https://meet.google.com/new'

const pad = (n: number) => String(n).padStart(2, '0')
const umaHoraDepois = (h: string) => { const [a, b] = h.split(':').map(Number); return `${pad(Math.min(23, a + 1))}:${pad(b)}` }
const diaSeguinte = (d: string) => { const [a, m, x] = d.split('-').map(Number); return new Date(Date.UTC(a, m - 1, x + 1)).toISOString().slice(0, 10) }
const carimbo = (d: string, h?: string) => d.replace(/-/g, '') + (h ? `T${h.replace(':', '')}00` : '')

const detalhes = (m: Marco) => [m.notas, m.link ? `Link da reunião: ${m.link}` : '', m.local ? `Local: ${m.local}` : '', 'Do Mapa do Tempo · mapa.ocupretar.com.br'].filter(Boolean).join('\n\n')

/** link "Adicionar ao Google Agenda", já preenchido */
export function googleAgendaUrl(m: Marco) {
  const datas = m.hora ? `${carimbo(m.data, m.hora)}/${carimbo(m.data, m.horaFim || umaHoraDepois(m.hora))}` : `${carimbo(m.data)}/${carimbo(diaSeguinte(m.data))}`
  const q = new URLSearchParams({ action: 'TEMPLATE', text: m.titulo, dates: datas, ctz: TZ, details: detalhes(m), location: m.local || m.link || '' })
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

/** arquivo .ics de um evento (Apple, Outlook e Google importam) */
export function icsEvento(m: Marco) {
  const agora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const ini = m.hora ? `DTSTART;TZID=${TZ}:${carimbo(m.data, m.hora)}` : `DTSTART;VALUE=DATE:${carimbo(m.data)}`
  const fim = m.hora ? `DTEND;TZID=${TZ}:${carimbo(m.data, m.horaFim || umaHoraDepois(m.hora))}` : `DTEND;VALUE=DATE:${carimbo(diaSeguinte(m.data))}`
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ocupretar//Mapa do Tempo//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${m.id}@mapa.ocupretar.com.br`, `DTSTAMP:${agora}`, ini, fim, `SUMMARY:${esc(m.titulo)}`, `DESCRIPTION:${esc(detalhes(m))}`,
    m.local || m.link ? `LOCATION:${esc(m.local || m.link || '')}` : '', m.link ? `URL:${m.link}` : '',
    ...(m.alarme === undefined ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(m.titulo)}`, m.hora ? `TRIGGER:-PT${m.alarme}M` : `TRIGGER:${m.alarme >= 1440 ? '-PT15H' : 'PT9H'}`, 'END:VALARM']),
    'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n')
}

export function baixarIcs(m: Marco) {
  const url = URL.createObjectURL(new Blob([icsEvento(m)], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${m.titulo.normalize('NFD').replace(/[^\w-]+/g, '-').slice(0, 40) || 'evento'}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** acha um link de reunião (Meet, Zoom, Teams) num texto */
export function acharLinkReuniao(texto = ''): string | undefined {
  const m = texto.match(/https:\/\/(?:meet\.google\.com\/[a-z0-9-]+|[\w.-]*zoom\.us\/[^\s<>"]+|teams\.microsoft\.com\/[^\s<>"]+|teams\.live\.com\/[^\s<>"]+)/i)
  return m ? m[0] : undefined
}
