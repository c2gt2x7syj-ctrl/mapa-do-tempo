import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Ciclo } from '../types'
import { linhasDoAno, linhasDoCiclo, corNoCiclo, posicaoNoCiclo, estacaoDoMes } from '../lib/season'
import { cicloAtual, diasNoMes, moverCiclo, nomeCiclo, parseCiclo } from '../lib/util'
import { Linhas } from './ui'

const N_LINHAS = 8

export function Cabecalho({ ciclo, setCiclo }: { ciclo: Ciclo; setCiclo: (c: Ciclo) => void }) {
  const { ano, mes } = parseCiclo(ciclo)
  const hojeEhCiclo = ciclo === cicloAtual()
  // se for o mês atual, usa o dia de hoje como fração; senão, meio do mês
  const fracao = hojeEhCiclo ? Math.min(1, new Date().getDate() / diasNoMes(ciclo)) : 0.5
  const cores = linhasDoCiclo(mes, fracao, N_LINHAS)
  const miolo = corNoCiclo(posicaoNoCiclo(mes, fracao) + N_LINHAS * 0.3)
  const est = estacaoDoMes(mes)
  const ano12 = linhasDoAno()

  return (
    <header>
      <Linhas cores={cores} w={7} className="rounded-sm">
        <div style={{ background: miolo }} className="px-4 pb-4 pt-5 text-center">
          <div className="mx-auto inline-flex items-center gap-1 rounded-[18px] bg-white px-1.5 py-1.5 shadow-[0_8px_24px_-12px_rgb(0_0_0/.5)]">
            <button className="grid h-11 w-11 place-items-center rounded-xl bg-[#f3efe6] text-marrom hover:bg-[#e8dfca] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none" aria-label="Mês anterior" onClick={() => setCiclo(moverCiclo(ciclo, -1))}>
              <ChevronLeft size={20} />
            </button>
            <div className="min-w-[10.5rem] px-2 text-sm font-semibold capitalize text-marrom" aria-live="polite">
              {nomeCiclo(ciclo)} {ano}
            </div>
            <button className="grid h-11 w-11 place-items-center rounded-xl bg-[#f3efe6] text-marrom hover:bg-[#e8dfca] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none" aria-label="Próximo mês" onClick={() => setCiclo(moverCiclo(ciclo, 1))}>
              <ChevronRight size={20} />
            </button>
          </div>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[.18em] text-creme/95">{est.nome} · {est.sentido}</p>
        </div>
      </Linhas>
      <div className="-mt-px bg-ceu px-3 py-2">
        <h1 className="titulo text-[clamp(2.4rem,11vw,5rem)]">
          <span className="block">Mapa do tempo {ano}</span>
          <span className="block" aria-hidden="true">{ano} mapa do tempo</span>
        </h1>
      </div>
      <div className="mt-2 flex gap-[3px]" role="img" aria-label="O ano em 12 linhas de cor, uma por mês">
        {ano12.map((c, m) => (
          <button key={m} onClick={() => setCiclo(`${ano}-${String(m + 1).padStart(2, '0')}`)} aria-label={nomeCiclo(`${ano}-${String(m + 1).padStart(2, '0')}`)} className="h-3 flex-1 rounded-[1px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul" style={{ background: c, outline: m === mes ? '3px solid #683c11' : undefined, outlineOffset: 1 }} />
        ))}
      </div>
    </header>
  )
}
