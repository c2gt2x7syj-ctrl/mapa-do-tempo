import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import type { Cena } from '../content/videos'
import { Trilha } from '../lib/trilha'

/**
 * "Vídeo" animado de um guia: cenas em SVG/CSS (leves, nítidas em qualquer tela),
 * com barrinhas tipo stories, legenda e trilha sonora lo-fi gerada na hora (sem narração).
 */
export function VideoGuia({ cenas, autoplay = false, onAcao, rotuloAcao }: { cenas: Cena[]; autoplay?: boolean; onAcao?: () => void; rotuloAcao?: string }) {
  const [i, setI] = useState(0)
  const [tocando, setTocando] = useState(autoplay)
  const [fim, setFim] = useState(false)
  const [som, setSom] = useState(true)
  const [t, setT] = useState(0) // ms dentro da cena
  const ref = useRef({ ultimo: 0, raf: 0 })
  const cena = cenas[i]
  const dur = (cena.dur ?? 5.5) * 1000
  const reduzido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // trilha sonora (lo-fi OCP), ligada por padrão; sempre começa num toque da pessoa
  const trilha = useRef<Trilha | null>(null)
  const somLigado = useRef(som)
  somLigado.current = som
  useEffect(() => {
    if (tocando && som) {
      // abriu já tocando (veio de um toque no carrossel): cria aqui mesmo
      if (!trilha.current && ('AudioContext' in window || 'webkitAudioContext' in window)) trilha.current = new Trilha()
      trilha.current?.tocar().catch(() => null)
    } else trilha.current?.pausar()
  }, [tocando, som])
  useEffect(() => { if (i > 0) trilha.current?.pling() }, [i])
  useEffect(() => () => trilha.current?.fechar(), [])
  const garantirTrilha = () => {
    if (!trilha.current && typeof window !== 'undefined' && ('AudioContext' in window || 'webkitAudioContext' in window)) trilha.current = new Trilha()
    if (somLigado.current) trilha.current?.tocar().catch(() => null)
  }

  useEffect(() => {
    if (!tocando) return
    ref.current.ultimo = performance.now()
    const passo = (agora: number) => {
      const dt = agora - ref.current.ultimo
      ref.current.ultimo = agora
      setT((x) => {
        const n = x + dt
        if (n >= dur) {
          if (i < cenas.length - 1) { setI(i + 1); return 0 }
          setTocando(false); setFim(true); return dur
        }
        return n
      })
      ref.current.raf = requestAnimationFrame(passo)
    }
    ref.current.raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(ref.current.raf)
  }, [tocando, i, dur, cenas.length])

  const ir = (n: number) => { garantirTrilha(); setI(Math.max(0, Math.min(cenas.length - 1, n))); setT(0); setFim(false); if (!tocando) setTocando(true) }
  const alternar = () => {
    if (fim) { garantirTrilha(); setI(0); setT(0); setFim(false); setTocando(true); return }
    if (!tocando) garantirTrilha()
    setTocando((v) => !v)
  }

  return (
    <figure className="video-guia relative mx-auto w-full max-w-[460px] select-none overflow-hidden rounded-[24px] text-marrom" style={{ aspectRatio: '4 / 5', background: cena.fundo ?? 'var(--mes-suave, #fde3cc)' }}>
      {/* barrinhas de progresso */}
      <div className="absolute inset-x-3 top-3 z-20 flex gap-1" aria-hidden>
        {cenas.map((_, k) => (
          <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-marrom/15">
            <span className="block h-full rounded-full bg-marrom/70" style={{ width: k < i ? '100%' : k > i ? '0%' : `${Math.min(100, (t / dur) * 100)}%` }} />
          </span>
        ))}
      </div>

      {/* palco: a cena reinicia a animação a cada troca */}
      <div key={i} className={`palco absolute inset-0 ${tocando || reduzido ? '' : 'pausado'} ${reduzido ? 'sem-movimento' : ''}`}>
        <CenaView cena={cena} />
      </div>

      {/* toques: metade esquerda volta, direita avança */}
      <button aria-label="Cena anterior" className="absolute inset-y-0 left-0 z-10 w-1/3" onClick={() => ir(i - 1)} />
      <button aria-label="Próxima cena" className="absolute inset-y-0 right-0 z-10 w-1/3" onClick={() => ir(i + 1)} />

      {/* legenda */}
      <figcaption className="absolute inset-x-3 bottom-[60px] z-20 rounded-[14px] bg-white/85 px-3 py-2 text-[14px] font-medium leading-snug backdrop-blur" aria-live="polite">{cena.legenda}</figcaption>

      {/* controles */}
      <div className="absolute inset-x-3 bottom-3 z-20 flex items-center gap-2">
        <button onClick={alternar} className="grid h-11 w-11 place-items-center rounded-full bg-marrom text-creme shadow-[0_6px_14px_-8px_rgb(0_0_0/.6)]" aria-label={fim ? 'Ver de novo' : tocando ? 'Pausar' : 'Assistir'}>
          {fim ? <RotateCcw size={18} /> : tocando ? <Pause size={18} /> : <Play size={18} className="translate-x-[1px]" />}
        </button>
        <button onClick={() => { setSom((v) => { const n = !v; somLigado.current = n; if (n && tocando) garantirTrilha(); return n }) }} className="grid h-11 w-11 place-items-center rounded-full bg-white/85 backdrop-blur" aria-label={som ? 'Tirar o som' : 'Ligar o som'} aria-pressed={som}>
          {som ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <span className="mono ml-auto rounded-full bg-white/80 px-2 py-1 text-[10px]">{i + 1}/{cenas.length}</span>
        {fim && onAcao && <button onClick={onAcao} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-lima px-4 text-sm font-bold">{rotuloAcao ?? 'Fazer agora'} <ArrowRight size={16} /></button>}
      </div>

      {/* capa antes de dar play */}
      {!tocando && !fim && i === 0 && t === 0 && (
        <button onClick={alternar} className="absolute inset-0 z-30 grid place-items-center bg-marrom/10" aria-label="Assistir o vídeo">
          <span className="grid h-20 w-20 place-items-center rounded-full bg-white shadow-[0_14px_30px_-12px_rgb(84_20_44/.6)]"><Play size={32} className="translate-x-[2px]" /></span>
        </button>
      )}
    </figure>
  )
}

const atraso = (k: number, base = 0.35, passo = 0.55) => ({ animationDelay: `${base + k * passo}s` })

function CenaView({ cena }: { cena: Cena }) {
  const topo = 'absolute inset-x-5 top-10'
  switch (cena.t) {
    case 'abre':
      return (
        <div className="absolute inset-0 flex flex-col justify-center px-6 pb-24">
          {cena.etiqueta && <span className="anima sobe mb-3 self-start rounded-[8px] bg-lima px-2 py-1 text-[12px] font-bold" style={atraso(0, 0.1)}>{cena.etiqueta}</span>}
          <h3 className="text-[34px] font-bold leading-[1.05] tracking-[-0.03em]">
            {cena.titulo.split(' ').map((p, k) => <span key={k} className="anima sobe inline-block" style={atraso(k, 0.3, 0.12)}>{p}&nbsp;</span>)}
          </h3>
          {cena.sub && <p className="anima aparece mt-4 text-[16px] opacity-80" style={atraso(0, 0.3 + cena.titulo.split(' ').length * 0.12 + 0.3)}>{cena.sub}</p>}
          <Bolhas />
        </div>
      )
    case 'lista':
      return (
        <div className={topo}>
          <h3 className="anima sobe text-[24px] font-bold leading-tight tracking-[-0.02em]" style={atraso(0, 0.1)}>{cena.titulo}</h3>
          <ul className="mt-5 space-y-2.5">
            {cena.itens.map((x, k) => (
              <li key={k} className="anima entra flex items-center gap-3 rounded-[16px] bg-white/90 p-3 text-[15px] font-semibold" style={atraso(k, 0.7, cena.passo ?? 0.7)}>
                <span className="anima marca grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-black" style={{ ...atraso(k, 1.0, cena.passo ?? 0.7), background: cena.cor ?? 'var(--mes-forte)', color: '#fff' }}>{cena.numerada ? k + 1 : '✓'}</span>
                {x}
              </li>
            ))}
          </ul>
        </div>
      )
    case 'calendario': {
      const dias = Array.from({ length: 35 }, (_, k) => k - 1)
      return (
        <div className={topo}>
          <h3 className="anima sobe text-[24px] font-bold leading-tight tracking-[-0.02em]" style={atraso(0, 0.1)}>{cena.titulo}</h3>
          <div className="anima aparece mt-4 grid grid-cols-7 gap-1.5 rounded-[18px] bg-white/90 p-3" style={atraso(0, 0.4)}>
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, k) => <span key={k} className="mono text-center text-[9px] opacity-60">{d}</span>)}
            {dias.map((d) => {
              const idx = cena.marcados.indexOf(d)
              const on = idx >= 0
              return (
                <span key={d} className="relative grid aspect-square place-items-center rounded-full text-[11px] font-semibold" style={{ opacity: d < 1 || d > 31 ? 0 : 1 }}>
                  {on && <span className="anima pinga absolute inset-0 rounded-full" style={{ ...atraso(idx, 1.0, 0.45), background: cena.cores?.[idx] ?? 'var(--mes-forte)' }} />}
                  <span className="relative" style={on ? { color: '#fff' } : undefined}>{d}</span>
                </span>
              )
            })}
          </div>
          {cena.rotulos && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {cena.rotulos.map((r, k) => <span key={k} className="anima entra rounded-full bg-white/90 px-2.5 py-1 text-[12px] font-semibold" style={atraso(k, 1.2, 0.45)}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: cena.cores?.[k] ?? 'var(--mes-forte)' }} />{r}</span>)}
            </div>
          )}
        </div>
      )
    }
    case 'barras': {
      const max = Math.max(...cena.itens.map((x) => x.max ?? x.valor))
      return (
        <div className={topo}>
          <h3 className="anima sobe text-[24px] font-bold leading-tight tracking-[-0.02em]" style={atraso(0, 0.1)}>{cena.titulo}</h3>
          <div className="mt-5 space-y-3">
            {cena.itens.map((x, k) => (
              <div key={k} className="anima entra" style={atraso(k, 0.5, 0.5)}>
                <div className="mb-1 flex justify-between text-[13px] font-semibold"><span>{x.nome}</span><span className="mono">{x.rotulo ?? ''}</span></div>
                <div className="h-4 overflow-hidden rounded-full bg-white/80">
                  <div className="anima enche h-full rounded-full" style={{ ...atraso(k, 0.8, 0.5), width: `${(x.valor / max) * 100}%`, background: x.cor ?? 'var(--mes-forte)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }
    case 'pote':
      return (
        <div className={topo}>
          <h3 className="anima sobe text-[24px] font-bold leading-tight tracking-[-0.02em]" style={atraso(0, 0.1)}>{cena.titulo}</h3>
          <div className="mt-4 grid items-end gap-2" style={{ gridTemplateColumns: `repeat(${cena.potes.length}, minmax(0, 1fr))` }}>
            {cena.potes.map((p, k) => (
              <div key={k} className="anima entra flex flex-col items-center" style={atraso(k, 0.4, 0.4)}>
                <svg viewBox="0 0 80 110" width="78" height="108" aria-hidden>
                  <defs><clipPath id={`pote-${k}`}><path d="M14 22 h52 v6 q8 6 8 18 v50 q0 10 -10 10 h-48 q-10 0 -10 -10 v-50 q0 -12 8 -18 z" /></clipPath></defs>
                  <g clipPath={`url(#pote-${k})`}>
                    <rect x="0" y="0" width="80" height="110" fill="#fff" opacity=".85" />
                    <rect className="anima sobe-liquido" x="0" width="80" height="110" y={110 - p.cheio * 88} fill={p.cor ?? 'var(--mes-forte)'} style={{ ...atraso(k, 0.9, 0.5), transformOrigin: 'bottom', transformBox: 'fill-box' }} />
                  </g>
                  <rect x="10" y="12" width="60" height="12" rx="4" fill="#683c11" />
                  <path d="M14 22 h52 v6 q8 6 8 18 v50 q0 10 -10 10 h-48 q-10 0 -10 -10 v-50 q0 -12 8 -18 z" fill="none" stroke="#683c11" strokeWidth="3" />
                </svg>
                <span className="mt-1 text-[13px] font-bold">{p.nome}</span>
                {p.rotulo && <span className="mono whitespace-nowrap text-[9.5px] opacity-70">{p.rotulo}</span>}
              </div>
            ))}
          </div>
          {cena.seta && <p className="anima aparece mt-4 text-center text-[14px] font-semibold" style={atraso(0, 2.2)}>{cena.seta}</p>}
        </div>
      )
    case 'simbolos':
      return (
        <div className={topo}>
          <h3 className="anima sobe text-[24px] font-bold leading-tight tracking-[-0.02em]" style={atraso(0, 0.1)}>{cena.titulo}</h3>
          <div className="mt-5 space-y-3">
            {([['circulo', '#f5b819'], ['losango', '#14a8dc'], ['quadrado', '#c99aea']] as const).map(([forma, cor], k) => (
              <div key={forma} className="anima entra flex items-center gap-3 rounded-[16px] bg-white/90 p-3" style={atraso(k, 0.6, 0.8)}>
                <span className="anima gira grid h-10 w-10 shrink-0 place-items-center" style={atraso(k, 0.8, 0.8)}>
                  <span style={{ width: 26, height: 26, background: cor, borderRadius: forma === 'circulo' ? 999 : 5, transform: forma === 'losango' ? 'rotate(45deg) scale(.85)' : undefined }} />
                </span>
                <span><b className="block text-[15px]">{cena.nomes[k]}</b><span className="text-[13px] opacity-75">{cena.textos[k]}</span></span>
              </div>
            ))}
          </div>
        </div>
      )
    case 'degraus':
      return (
        <div className={topo}>
          <h3 className="anima sobe text-[24px] font-bold leading-tight tracking-[-0.02em]" style={atraso(0, 0.1)}>{cena.titulo}</h3>
          <div className="mt-6 flex h-[210px] items-end gap-2.5">
            {cena.degraus.map((d, k) => (
              <div key={k} className="flex flex-1 flex-col items-center justify-end" style={{ height: '100%' }}>
                <span className="anima aparece mb-1 text-[13px] font-bold" style={atraso(k, 0.9, 0.55)}>{d}</span>
                <div className="anima cresce w-full rounded-t-[12px]" style={{ ...atraso(k, 0.6, 0.55), height: `${30 + (k / Math.max(1, cena.degraus.length - 1)) * 70}%`, background: k === (cena.destaque ?? 0) ? 'var(--mes-forte)' : 'rgb(255 255 255 / .9)', transformOrigin: 'bottom' }} />
              </div>
            ))}
          </div>
          {cena.nota && <p className="anima aparece mt-3 text-[14px] font-semibold" style={atraso(0, 0.6 + cena.degraus.length * 0.55)}>{cena.nota}</p>}
        </div>
      )
    case 'criterio':
      return (
        <div className="absolute inset-0 flex flex-col justify-center px-6 pb-24">
          <span className="anima sobe mb-3 self-start rounded-[8px] bg-lima px-2 py-1 text-[12px] font-bold" style={atraso(0, 0.1)}>Critério</span>
          <p className="text-[23px] font-bold leading-[1.2] tracking-[-0.02em]">
            {cena.texto.split(' ').map((p, k) => <span key={k} className="anima aparece inline" style={atraso(k, 0.4, 0.07)}>{p} </span>)}
          </p>
        </div>
      )
    case 'fim':
      return (
        <div className="absolute inset-0 flex flex-col items-start justify-center px-6 pb-24">
          <p className="anima sobe text-[30px] font-bold leading-[1.1] tracking-[-0.03em]" style={atraso(0, 0.1)}>{cena.texto}</p>
          <span className="anima pinga mt-6 grid h-16 w-16 place-items-center rounded-full bg-lima" style={atraso(0, 0.8)}><ArrowRight size={28} /></span>
          <Bolhas />
        </div>
      )
  }
}

/** formas do calendário flutuando ao fundo */
function Bolhas() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <span className="anima flutua absolute right-[-20px] top-[18%] h-28 w-28 rounded-full bg-white/40" />
      <span className="anima flutua absolute bottom-[26%] right-[22%] h-12 w-12 rotate-45 rounded-[6px] bg-white/35" style={{ animationDelay: '.6s' }} />
      <span className="anima flutua absolute left-[-14px] top-[12%] h-16 w-16 rounded-[10px] bg-white/30" style={{ animationDelay: '1.1s' }} />
    </div>
  )
}
