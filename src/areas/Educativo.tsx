import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Coffee, PiggyBank, Plane, Play, RotateCcw, Scissors, Sprout, X } from 'lucide-react'
import { VideoGuia } from '../components/VideoGuia'
import { Passos } from '../components/ui'
import { duracaoVideo, FUNDO_TRILHA, NOVOS, VIDEOS } from '../content/videos'
import type { Area, Dados, Guia, Painel as PainelId } from '../types'
import { GUIAS, minutosDeLeitura, TRILHAS } from '../content/guias'
import { parseCiclo } from '../lib/util'
import type { Ciclo } from '../types'

interface Props {
  dados: Dados
  alterar: (fn: (d: Dados) => Dados) => void
  ciclo: Ciclo
  irPara: (area: Area, painel?: PainelId) => void
}

const NOMES_AREA: Record<Area, string> = { tempo: 'Tempo', caixa: 'Caixa', educativo: 'Educativo', conta: 'Conta' }

export default function Educativo({ dados, alterar, ciclo, irPara }: Props) {
  const [aberto, setAberto] = useState<string | null>(null)
  const [assistir, setAssistir] = useState(false)
  const [trilha, setTrilha] = useState<string>('todas')
  const [aba, setAba] = useState<'guias' | 'lidos'>('guias')
  const guia = GUIAS.find((g) => g.id === aberto)
  const { mes } = parseCiclo(ciclo)
  const corTrilha = (id: string) => TRILHAS.find((t) => t.id === id)?.cor ?? '#683c11'
  const abrir = (id: string, video = false) => { setAberto(id); setAssistir(video); window.scrollTo({ top: 0 }) }

  if (guia) {
    return <Leitura guia={guia} lido={dados.lidos.includes(guia.id)} mes={mes} autoplay={assistir}
      onVoltar={() => { setAberto(null); window.scrollTo({ top: 0 }) }}
      onLido={(v) => alterar((d) => ({ ...d, lidos: v ? [...new Set([...d.lidos, guia.id])] : d.lidos.filter((x) => x !== guia.id) }))}
      onAcao={() => irPara(guia.acao.area, guia.acao.painel)} />
  }

  const lidosN = GUIAS.filter((g) => dados.lidos.includes(g.id)).length
  const destaque = GUIAS.find((g) => !dados.lidos.includes(g.id)) ?? GUIAS[0]
  const daTrilha = GUIAS.filter((g) => trilha === 'todas' || g.trilha === trilha)
  const lista = daTrilha.filter((g) => (aba === 'lidos' ? dados.lidos.includes(g.id) : true))
  // vídeos: primeiro os novos e não vistos
  const videos = [...GUIAS].filter((g) => VIDEOS[g.id]).sort((a, b) => Number(NOVOS.has(b.id)) - Number(NOVOS.has(a.id)) || Number(dados.lidos.includes(a.id)) - Number(dados.lidos.includes(b.id)))

  const nomeTrilha = (id: string) => TRILHAS.find((t) => t.id === id)!.nome
  return (
    <div className="space-y-9">
      {/* cabeçalho */}
      <header className="flex items-center gap-4 lg:max-w-3xl">
        <div className="min-w-0 flex-1">
          <p className="mono text-[10px] uppercase tracking-[.12em] text-marrom/55">Educativo · gratuito</p>
          <h2 className="mt-1 text-[26px] font-bold leading-[1.1] tracking-[-0.025em]">Aprenda no seu ritmo</h2>
          <p className="mt-1.5 text-[14px] leading-snug text-marrom/70">{GUIAS.length} guias curtos, cada um com um vídeo de um minuto.</p>
        </div>
        <Anel valor={lidosN} total={GUIAS.length} />
      </header>

      <Passos titulo="Como usar" passos={[
        { n: '1', t: 'Assista', d: 'um minuto, com trilha' },
        { n: '2', t: 'Leia', d: 'dois minutos, um critério' },
        { n: '3', t: 'Faça no app', d: 'um botão leva direto' },
        { n: '4', t: 'Marque como lido', d: 'e veja a trilha andar' },
      ]} />

      {/* destaque: cartão calmo com capinha animada */}
      <article className="flex gap-4 rounded-[24px] bg-cinza p-3 pr-4 lg:max-w-3xl">
        <button onClick={() => abrir(destaque.id, true)} className="relative w-[104px] shrink-0 overflow-hidden rounded-[18px] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none" style={{ aspectRatio: '4 / 5', background: FUNDO_TRILHA[destaque.trilha] }} aria-label={`Assistir: ${destaque.titulo}`}>
          <Miniatura id={destaque.id} cor={corTrilha(destaque.trilha)} />
          <span className="absolute bottom-2 left-2 grid h-8 w-8 place-items-center rounded-full bg-white"><Play size={13} className="translate-x-[1px]" /></span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col py-1">
          <p className="etiqueta self-start">{dados.lidos.includes(destaque.id) ? 'Vale rever' : 'Comece por aqui'}</p>
          <h3 className="mt-2 text-[18px] font-bold leading-[1.2] tracking-[-0.015em]">{destaque.titulo}</h3>
          <p className="mono mt-1 text-[10px] uppercase tracking-[.06em] text-marrom/55">{nomeTrilha(destaque.trilha)} · {minutosDeLeitura(destaque)} min</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-3">
            <button className="inline-flex h-10 items-center gap-1.5 rounded-full bg-marrom px-4 text-[13px] font-bold text-creme" onClick={() => abrir(destaque.id, true)}><Play size={14} /> Assistir</button>
            <button className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold" onClick={() => abrir(destaque.id)}><BookOpen size={14} /> Ler</button>
          </div>
        </div>
      </article>

      {/* vídeos de 1 minuto */}
      <section aria-labelledby="t-videos">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="t-videos" className="text-[20px] font-bold tracking-[-0.02em]">Assista em 1 minuto</h2>
          <span className="mono text-[10px] text-marrom/50">{videos.length} vídeos</span>
        </div>
        <ul className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 lg:mx-0 lg:px-0">
          {videos.map((g) => {
            const capa = VIDEOS[g.id][0]
            const lido = dados.lidos.includes(g.id)
            return (
              <li key={g.id} className="w-[148px] shrink-0 snap-start">
                <button onClick={() => abrir(g.id, true)} className="group block w-full text-left focus-visible:outline-none">
                  <span className="relative block overflow-hidden rounded-[20px] group-focus-visible:shadow-[var(--ocp-foco)]" style={{ aspectRatio: '4 / 5', background: FUNDO_TRILHA[g.trilha] }}>
                    <Miniatura id={g.id} cor={corTrilha(g.trilha)} />
                    {NOVOS.has(g.id) && !lido && <span className="absolute left-2.5 top-2.5 rounded-[6px] bg-lima px-1.5 py-0.5 text-[10px] font-bold">novo</span>}
                    {lido && <span className="absolute left-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-white"><Check size={12} strokeWidth={3} /></span>}
                    <span className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white/90 transition group-hover:scale-110"><Play size={13} className="translate-x-[1px]" /></span>
                    <span className="absolute inset-x-2.5 bottom-2.5 text-[14px] font-bold leading-[1.15] tracking-[-0.015em]">{capa.t === 'abre' ? capa.titulo : g.titulo}</span>
                  </span>
                  <span className="mono mt-1.5 flex items-center gap-1.5 text-[10px] text-marrom/55"><span className="h-1.5 w-1.5 rounded-full" style={{ background: corTrilha(g.trilha) }} />{duracaoVideo(g.id)} segundos</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {/* por assunto: blocos compactos, uma cor por trilha */}
      <section aria-labelledby="t-trilhas">
        <h2 id="t-trilhas" className="mb-3 text-[20px] font-bold tracking-[-0.02em]">Por assunto</h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
          {TRILHAS.map((t) => {
            const gs = GUIAS.filter((g) => g.trilha === t.id)
            const feitos = gs.filter((g) => dados.lidos.includes(g.id)).length
            const novos = gs.filter((g) => NOVOS.has(g.id) && !dados.lidos.includes(g.id)).length
            const on = trilha === t.id
            const Icone = ICONE_TRILHA[t.id] ?? BookOpen
            return (
              <button key={t.id} aria-pressed={on} onClick={() => { setTrilha(on ? 'todas' : t.id); setAba('guias'); setTimeout(() => document.getElementById('t-lista')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60) }}
                className="flex items-center gap-3 rounded-[18px] p-2.5 pr-3 text-left transition active:scale-[.98] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none"
                style={{ background: on ? t.cor : t.cor + '1a', color: on ? '#fff' : undefined }}>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ background: on ? 'rgb(255 255 255 / .25)' : t.cor, color: '#fff' }}><Icone size={19} /></span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-bold leading-tight">{t.nome}</span>
                  <span className="mt-1 flex items-center gap-1.5">
                    <span className={`mono text-[10px] ${on ? 'opacity-90' : 'text-marrom/60'}`}>{feitos} de {gs.length}</span>
                    {novos > 0 && <span className="rounded-[5px] bg-lima px-1 text-[9px] font-bold leading-[14px] text-marrom">{novos > 1 ? `${novos} novos` : 'novo'}</span>}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        {trilha !== 'todas' && <p className="mt-3 text-[14px] text-marrom/70">{TRILHAS.find((t) => t.id === trilha)!.frase}</p>}
      </section>

      {/* abas grandes com contagem */}
      <div id="t-lista" className="flex scroll-mt-6 flex-wrap items-end gap-x-5 gap-y-2" role="tablist" aria-label="Guias">
        {([['guias', 'Guias', daTrilha.length], ['lidos', 'Lidos', daTrilha.filter((g) => dados.lidos.includes(g.id)).length]] as const).map(([id, nome, n]) => (
          <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={`text-[26px] font-bold leading-none tracking-[-0.03em] transition focus-visible:outline-none focus-visible:underline ${aba === id ? 'text-marrom' : 'text-marrom/30'}`}>
            {nome}<sup className="mono ml-0.5 align-super text-[11px] font-medium">{n}</sup>
          </button>
        ))}
        {trilha !== 'todas' && <button className="filtro ml-auto" aria-pressed onClick={() => setTrilha('todas')}>{TRILHAS.find((t) => t.id === trilha)!.nome} <X size={14} /></button>}
      </div>

      {/* guias em pílulas */}
      {lista.length === 0 ? (
        <p className="text-sm text-marrom/70">{aba === 'lidos' ? 'Nenhum guia lido nesta trilha ainda.' : 'Nenhum guia nesta trilha.'}</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {lista.map((g) => {
            const lido = dados.lidos.includes(g.id)
            const cor = corTrilha(g.trilha)
            return (
              <li key={g.id} className="relative">
                <button onClick={() => abrir(g.id)} className="flex w-full items-center gap-4 rounded-full bg-cinza p-2 pr-14 text-left transition hover:brightness-[.98] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full" style={{ background: lido ? cor : cor + '26', color: lido ? '#fff' : cor }}>
                    {lido ? <Check size={22} strokeWidth={2.5} /> : (() => { const I = ICONE_TRILHA[g.trilha] ?? BookOpen; return <I size={21} /> })()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold leading-snug">{g.titulo}{NOVOS.has(g.id) && !lido && <span className="ml-1.5 inline-block -translate-y-0.5 rounded-[6px] bg-lima px-1.5 py-0.5 align-middle text-[10px] font-bold">novo</span>}</span>
                    <span className="mono mt-1 block text-[10px] text-marrom/60">{minutosDeLeitura(g)} min de leitura{VIDEOS[g.id] ? ` · vídeo de ${duracaoVideo(g.id)} s` : ''}</span>
                  </span>
                </button>
                {VIDEOS[g.id] && <button onClick={() => abrir(g.id, true)} className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white transition hover:scale-105 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none" aria-label={`Ver o vídeo: ${g.titulo}`}><Play size={16} className="translate-x-[1px]" /></button>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

const ICONE_TRILHA: Record<string, typeof BookOpen> = { comecando: Sprout, apertado: Scissors, projeto: Plane, fechamento: RotateCcw, guardar: PiggyBank, rotina: Coffee }

/** anel de progresso geral */
function Anel({ valor, total }: { valor: number; total: number }) {
  const r = 26, c = 2 * Math.PI * r
  return (
    <div className="relative grid h-[68px] w-[68px] shrink-0 place-items-center" aria-label={`${valor} de ${total} guias lidos`}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90"><circle cx="32" cy="32" r={r} fill="none" stroke="#f1f2ec" strokeWidth="7" /><circle cx="32" cy="32" r={r} fill="none" stroke="var(--mes-forte)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - valor / total)} /></svg>
      <span className="mono text-[11px] font-semibold">{valor}/{total}</span>
    </div>
  )
}

/** capinha animada do vídeo: a forma da primeira cena flutuando */
function Miniatura({ id, cor }: { id: string; cor: string }) {
  const tipos = VIDEOS[id].map((c) => c.t)
  const forma = tipos.includes('pote') ? 'pote' : tipos.includes('calendario') ? 'calendario' : tipos.includes('degraus') ? 'degraus' : tipos.includes('simbolos') ? 'simbolos' : 'lista'
  return (
    <svg viewBox="0 0 168 210" className="mini absolute inset-0 h-full w-full" aria-hidden>
      {forma === 'pote' && <g transform="translate(54 40)"><rect x="6" y="0" width="48" height="10" rx="4" fill="#683c11" /><path d="M8 10 h44 v4 q8 6 8 16 v40 q0 8 -8 8 h-44 q-8 0 -8 -8 v-40 q0 -10 8 -16 z" fill="#fff" /><rect className="mini-sobe" x="0" y="40" width="60" height="38" rx="8" fill={cor} /></g>}
      {forma === 'calendario' && <g transform="translate(34 36)">{Array.from({ length: 20 }, (_, k) => <circle key={k} cx={(k % 5) * 25 + 8} cy={Math.floor(k / 5) * 24 + 8} r="8" fill={[3, 9, 16].includes(k) ? cor : '#fff'} className={[3, 9, 16].includes(k) ? 'mini-pulsa' : ''} style={{ animationDelay: `${k * 0.1}s` }} />)}</g>}
      {forma === 'degraus' && <g transform="translate(34 50)">{[30, 48, 66, 84].map((h, k) => <rect key={k} className="mini-sobe" x={k * 26} y={90 - h} width="20" height={h} rx="5" fill={k === 3 ? cor : '#fff'} style={{ animationDelay: `${k * 0.15}s` }} />)}</g>}
      {forma === 'simbolos' && <g><circle className="mini-pulsa" cx="56" cy="70" r="16" fill="#f5b819" /><g transform="rotate(45 84 66)"><rect className="mini-pulsa" x="72" y="54" width="24" height="24" rx="4" fill="#14a8dc" style={{ animationDelay: '.3s' }} /></g><rect className="mini-pulsa" x="102" y="56" width="28" height="28" rx="5" fill="#c99aea" style={{ animationDelay: '.6s' }} /></g>}
      {forma === 'lista' && <g transform="translate(30 40)">{[0, 1, 2].map((k) => <g key={k} className="mini-entra" style={{ animationDelay: `${k * 0.2}s` }}><rect x="0" y={k * 28} width="108" height="22" rx="11" fill="#fff" /><circle cx="11" cy={k * 28 + 11} r="7" fill={cor} /></g>)}</g>}
    </svg>
  )
}

function Leitura({ guia, lido, onVoltar, onLido, onAcao, mes, autoplay }: { guia: Guia; lido: boolean; onVoltar: () => void; onLido: (v: boolean) => void; onAcao: () => void; mes: number; autoplay?: boolean }) {
  const trilha = TRILHAS.find((t) => t.id === guia.trilha)!
  const cor = trilha.cor; void mes
  return (
    <article className="mx-auto max-w-prose">
      <button className="btn-mini mb-3 -ml-2" onClick={onVoltar}><ArrowLeft size={16} /> Voltar aos guias</button>
      <p className="text-xs font-semibold uppercase tracking-[.18em]" style={{ color: cor }}>{trilha.nome}</p>
      <h2 className="titulo mb-2 mt-1 !text-[28px]">{guia.titulo}</h2>
      <p className="mb-1 inline-flex items-center gap-1 text-xs text-marrom/70"><Clock size={12} /> {minutosDeLeitura(guia)} min de leitura</p>
      <p className="mb-5 mt-2 border-l-4 pl-3 text-lg leading-snug" style={{ borderColor: cor }}>{guia.gancho}</p>
      {VIDEOS[guia.id] && (
        <div className="mb-7">
          <VideoGuia key={guia.id} cenas={VIDEOS[guia.id].map((c) => ({ ...c, fundo: c.fundo ?? FUNDO_TRILHA[guia.trilha] }))} autoplay={autoplay} onAcao={onAcao} rotuloAcao={guia.acao.rotulo} />
          <p className="mono mt-2 text-center text-[10px] text-marrom/60">vídeo de {duracaoVideo(guia.id)} s · com trilha sonora · toque nas laterais pra pular</p>
        </div>
      )}
      <div className="space-y-4 text-[16px] leading-relaxed">
        {guia.corpo.map((b, i) => {
          if (b.t === 'p') return <p key={i}>{b.texto}</p>
          if (b.t === 'h') return <h3 key={i} className="titulo pt-2 !text-[19px]">{b.texto}</h3>
          if (b.t === 'lista') return <ul key={i} className="list-disc space-y-1.5 pl-5">{b.itens.map((it) => <li key={it}>{it}</li>)}</ul>
          return <p key={i} className="cartao bg-[#fff4d6] text-[15px] font-medium">{b.texto}</p>
        })}
      </div>
      <div className="mt-8 space-y-3 border-t-2 border-marrom/20 pt-6">
        <button className="btn btn-largo" onClick={onAcao}>{guia.acao.rotulo} <span className="opacity-70">· {NOMES_AREA[guia.acao.area]}</span> <ArrowRight size={16} /></button>
        <div>
          <button className="btn-claro" aria-pressed={lido} onClick={() => onLido(!lido)}>{lido ? <><Check size={16} /> Lido</> : 'Marcar como lido'}</button>
        </div>
      </div>
    </article>
  )
}
