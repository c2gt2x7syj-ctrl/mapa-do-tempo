import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Lightbulb, Trash2, X } from 'lucide-react'
import type { Dados } from '../types'
import { novoId } from '../lib/util'

type Props = {
  dados: Dados
  alterar: (fn: (d: Dados) => Dados) => void
  aberta: boolean
  setAberta: (v: boolean) => void
}

const LARGURA_LINGUA = 44

/**
 * Espaço de ideias como uma "língua" presa na borda direita da tela.
 * Arrasta pro lado (ou toca) e a folha pontilhada sai junto, pronta pra anotar.
 */
export function LinguaIdeias({ dados, alterar, aberta, setAberta }: Props) {
  const refFolha = useRef<HTMLDivElement>(null)
  const refTexto = useRef<HTMLTextAreaElement>(null)
  const arraste = useRef<{ x0: number; base: number; largura: number; moveu: boolean } | null>(null)
  const [deslocamento, setDeslocamento] = useState<number | null>(null) // px abertos durante o arraste
  const [texto, setTexto] = useState('')

  const ideias = [...dados.ideias].sort((a, b) => b.criado.localeCompare(a.criado))
  const salvar = () => { const t = texto.trim(); if (!t) return; alterar((d) => ({ ...d, ideias: [...d.ideias, { id: novoId(), texto: t, criado: new Date().toISOString() }] })); setTexto('') }
  const p2 = (n: number) => String(n).padStart(2, '0')
  const quando = (s: string) => { const d = new Date(s); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)} · ${p2(d.getHours())}:${p2(d.getMinutes())}` }

  useEffect(() => {
    if (!aberta) return
    const t = setTimeout(() => refTexto.current?.focus({ preventScroll: true }), 320)
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberta(false) }
    window.addEventListener('keydown', esc)
    return () => { clearTimeout(t); window.removeEventListener('keydown', esc) }
  }, [aberta, setAberta])

  const largura = () => refFolha.current?.offsetWidth ?? 400

  const inicio = (e: React.PointerEvent) => {
    const w = largura()
    arraste.current = { x0: e.clientX, base: aberta ? w : 0, largura: w, moveu: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const mover = (e: React.PointerEvent) => {
    const a = arraste.current
    if (!a) return
    const dx = a.x0 - e.clientX // pra esquerda abre
    if (Math.abs(dx) > 6) a.moveu = true
    if (a.moveu) setDeslocamento(Math.max(0, Math.min(a.largura, a.base + dx)))
  }
  const fim = () => {
    const a = arraste.current
    arraste.current = null
    if (!a) return
    if (!a.moveu) { setAberta(!aberta); setDeslocamento(null); return }
    const aberto = deslocamento ?? a.base
    // passou de um terço: completa o gesto
    setAberta(aberta ? aberto > a.largura * 0.66 : aberto > a.largura * 0.33)
    setDeslocamento(null)
  }

  const w = refFolha.current?.offsetWidth ?? 400
  const aberto = deslocamento ?? (aberta ? w : 0)
  const arrastando = deslocamento !== null

  return (
    <>
      {/* fundo: toca fora pra recolher */}
      <div
        aria-hidden
        onClick={() => setAberta(false)}
        className="fixed inset-0 z-40 bg-marrom/25 backdrop-blur-[2px] transition-opacity duration-300"
        style={{ opacity: aberto / w, pointerEvents: aberta ? 'auto' : 'none' }}
      />

      <aside
        ref={refFolha}
        aria-label="Espaço de ideias"
        className="fixed bottom-0 right-0 top-0 z-50 w-[min(440px,88vw)]"
        style={{
          transform: `translateX(calc(100% - ${aberto}px))`,
          transition: arrastando ? 'none' : 'transform .38s cubic-bezier(.2,.9,.25,1.15)',
        }}
      >
        {/* a língua: presa na borda da folha, sai junto quando arrasta */}
        <button
          type="button"
          onPointerDown={inicio}
          onPointerMove={mover}
          onPointerUp={fim}
          onPointerCancel={fim}
          aria-expanded={aberta}
          aria-label={aberta ? 'Recolher espaço de ideias' : `Abrir espaço de ideias${ideias.length ? ` (${ideias.length})` : ''}`}
          className="folha absolute top-[38%] flex touch-none select-none flex-col items-center gap-2 rounded-l-[22px] py-4 text-marrom shadow-[-8px_8px_22px_-12px_rgb(84_20_44/.45)] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none"
          style={{ left: -LARGURA_LINGUA, width: LARGURA_LINGUA, cursor: arrastando ? 'grabbing' : 'grab' }}
        >
          <span className="grid h-7 w-7 place-items-center rounded-full mes-cheio"><Lightbulb size={15} /></span>
          <span className="manuscrito text-[21px] leading-none" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>ideias</span>
          {ideias.length > 0 && <span className="mono rounded-full bg-white px-1.5 text-[10px] font-semibold">{ideias.length}</span>}
          {/* risquinho de puxar */}
          <span aria-hidden className="mt-1 h-6 w-[3px] rounded-full bg-marrom/25" />
        </button>

        <div className="folha flex h-full flex-col overflow-hidden rounded-l-[28px] shadow-[-24px_0_48px_-24px_rgb(84_20_44/.45)]">
          <header className="flex items-center justify-between gap-3 px-5 pb-2 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <h2 className="manuscrito text-[34px] leading-none text-marrom">Espaço de ideias</h2>
            <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-marrom transition hover:bg-cinza focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none" aria-label="Fechar" onClick={() => setAberta(false)}><X size={18} /></button>
          </header>

          <form className="flex items-end gap-2 px-5" onSubmit={(e) => { e.preventDefault(); salvar() }}>
            <label htmlFor="nova-ideia" className="sr-only">Nova ideia</label>
            <textarea id="nova-ideia" ref={refTexto} rows={2} value={texto} onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); salvar() } }}
              placeholder="Solta a ideia…" maxLength={400} tabIndex={aberta ? 0 : -1}
              className="manuscrito max-h-48 min-h-[64px] flex-1 resize-none border-b-2 border-dashed border-marrom/25 bg-transparent text-[25px] leading-[32px] text-marrom outline-none placeholder:text-marrom/35 focus:border-[var(--mes-forte)]" />
            <button type="submit" tabIndex={aberta ? 0 : -1} className="mb-1 grid h-11 w-11 shrink-0 place-items-center rounded-full mes-cheio transition disabled:opacity-25" disabled={!texto.trim()} aria-label="Guardar ideia"><ArrowRight size={18} /></button>
          </form>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-28 pt-5">
            {ideias.length === 0 ? (
              <p className="manuscrito text-[23px] leading-[32px] text-marrom/55">Joga aqui o que tá rodando na cabeça. Decidir fica pra depois.</p>
            ) : (
              <ol>
                {ideias.map((i) => (
                  <li key={i.id} className="group relative pb-4">
                    <span className="manuscrito block text-[17px] leading-[32px] text-marrom/45">{quando(i.criado)}</span>
                    <p className="manuscrito whitespace-pre-wrap pr-9 text-[25px] leading-[32px] text-marrom">{i.texto}</p>
                    <button tabIndex={aberta ? 0 : -1} className="absolute right-0 top-7 grid h-9 w-9 place-items-center rounded-full text-marrom/40 transition hover:bg-white hover:text-marrom focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none" aria-label="Apagar ideia" onClick={() => alterar((d) => ({ ...d, ideias: d.ideias.filter((x) => x.id !== i.id) }))}><Trash2 size={15} /></button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
