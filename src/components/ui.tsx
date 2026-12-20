import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Forma } from '../types'
import { corDaForma } from '../lib/util'

/** Linhas concêntricas: cada cor envolve a próxima, como nas bordas do material impresso */
export function Linhas({ cores, w = 6, children, className = '' }: { cores: string[]; w?: number; children: ReactNode; className?: string }) {
  if (cores.length === 0) return <div className={className}>{children}</div>
  const [c, ...resto] = cores
  return (
    <div style={{ background: c, padding: w }} className={className}>
      {resto.length ? <Linhas cores={resto} w={w}>{children}</Linhas> : children}
    </div>
  )
}

/** Painel com moldura em degradê sazonal e miolo creme */
export function Painel({ children, className = '' }: { cores?: string[]; children: ReactNode; className?: string }) {
  return <div className={`cartao ${className}`}>{children}</div>
}

export function Simbolo({ forma, cheio = true, tam = 16 }: { forma: Forma; cheio?: boolean; tam?: number }) {
  const cor = corDaForma(forma)
  const fill = cheio ? cor : 'transparent'
  const p = { fill, stroke: cheio ? cor : '#683c11', strokeWidth: 2 }
  return (
    <svg width={tam} height={tam} viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
      {forma === 'circulo' && <circle cx="10" cy="10" r="7.5" {...p} />}
      {forma === 'losango' && <path d="M10 1.5 18.5 10 10 18.5 1.5 10Z" {...p} />}
      {forma === 'quadrado' && <rect x="3" y="3" width="14" height="14" {...p} />}
    </svg>
  )
}

export function Titulo({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h2 className={`titulo text-3xl ${className}`}>{children}</h2>
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="rounded-[20px] border-[1.5px] border-dashed border-marrom/20 p-4 text-sm text-marrom/70">{children}</p>
}

/** folha que sobe de baixo (no computador, janela no centro) */
export function Folha({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[rgb(40_20_5/.5)] sm:items-center" onClick={(e) => { if (e.target === e.currentTarget) onFechar() }} onKeyDown={(e) => { if (e.key === 'Escape') onFechar() }}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-creme p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[28px]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="truncate text-xl font-extrabold">{titulo}</h2>
          <button className="btn-mini !px-2" aria-label="Fechar" onClick={onFechar} autoFocus><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** passos em pílulas compactas (círculo com número + título + legenda mono), rolam pro lado */
export function Passos({ titulo, passos }: { titulo: string; passos: { n: string; t: string; d: string; f?: () => void }[] }) {
  return (
    <section aria-label={titulo}>
      <p className="mb-2.5 text-[15px] font-bold">{titulo}</p>
      <ol className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        {passos.map((p) => {
          const corpo = (
            <>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full mes-cheio text-[18px] font-black">{p.n}</span>
              <span className="min-w-0">
                <span className="block whitespace-nowrap text-[15px] font-semibold leading-tight">{p.t}</span>
                <span className="mono mt-0.5 block whitespace-nowrap text-[10px] uppercase tracking-[.06em] text-marrom/55">{p.d}</span>
              </span>
            </>
          )
          return (
            <li key={p.n} className="shrink-0 snap-start">
              {p.f ? (
                <button onClick={p.f} className="flex items-center gap-3 rounded-full bg-cinza py-1.5 pl-1.5 pr-5 text-left transition active:scale-[.98] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">{corpo}</button>
              ) : (
                <div className="flex items-center gap-3 rounded-full bg-cinza py-1.5 pl-1.5 pr-5">{corpo}</div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
