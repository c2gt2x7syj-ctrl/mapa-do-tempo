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
export function Painel({ cores, children, className = '' }: { cores: string[]; children: ReactNode; className?: string }) {
  return (
    <Linhas cores={cores} w={5} className={`rounded-[28px] [&>div]:rounded-[23px] [&>div>div]:rounded-[18px] ${className}`}>
      <div className="rounded-[13px] bg-white p-4 sm:p-5">{children}</div>
    </Linhas>
  )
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
  return <p className="rounded-[var(--ocp-raio-campo)] bg-[#f3efe6] p-4 text-sm text-marrom/75">{children}</p>
}
