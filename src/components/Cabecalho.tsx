import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Ciclo } from '../types'
import { corNoCiclo, estacaoDoMes, posicaoNoCiclo } from '../lib/season'
import { moverCiclo, nomeCiclo, parseCiclo } from '../lib/util'

/** frase de abertura por estação, no tom editorial da Ocupretar */
const FRASES: Record<string, string> = {
  Verão: 'Muita energia. Escolha onde gastar.',
  Outono: 'Hora de colher e deixar ir.',
  Inverno: 'Menos ruído, mais raiz.',
  Primavera: 'O que começa agora pode ser leve.',
}

export function Cabecalho({ ciclo, setCiclo }: { ciclo: Ciclo; setCiclo: (c: Ciclo) => void }) {
  const { ano, mes } = parseCiclo(ciclo)
  const est = estacaoDoMes(mes)
  const corEstacao = corNoCiclo(posicaoNoCiclo(mes))
  const botaoMes = 'grid h-11 w-11 place-items-center rounded-full bg-white/80 text-marrom backdrop-blur transition hover:bg-white focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none'

  return (
    <header>
      <div className="relative overflow-hidden rounded-[32px] p-5 pb-6 shadow-[0_24px_50px_-28px_rgb(104_60_17/.6)]"
        style={{ background: `radial-gradient(90% 70% at 100% 100%, ${corEstacao.replace(')', ' / .8)')} 0%, transparent 60%), linear-gradient(160deg, #9fd9ee 0%, #f7a6cd 48%, #f5d94a 100%)` }}>
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white px-3 py-1.5 text-[13px] font-extrabold text-marrom shadow-sm">OCP Mapa do Tempo</span>
          <span className="rounded-full bg-marrom px-3 py-1.5 text-[12px] font-bold text-creme">{est.nome}</span>
        </div>

        <h1 className="mt-14 text-[clamp(2.3rem,10vw,3.4rem)] font-black leading-[0.98] tracking-[-0.045em] text-marrom">
          {FRASES[est.nome]}
        </h1>

        <div className="mt-6 flex items-center gap-2">
          <button className={botaoMes} aria-label="Mês anterior" onClick={() => setCiclo(moverCiclo(ciclo, -1))}><ChevronLeft size={20} /></button>
          <p className="flex-1 text-center text-[17px] font-extrabold capitalize text-marrom" aria-live="polite">{nomeCiclo(ciclo)} {ano}</p>
          <button className={botaoMes} aria-label="Próximo mês" onClick={() => setCiclo(moverCiclo(ciclo, 1))}><ChevronRight size={20} /></button>
        </div>
      </div>

      <div className="mt-3 flex gap-1" role="group" aria-label="Meses do ano">
        {Array.from({ length: 12 }, (_, m) => {
          const c = `${ano}-${String(m + 1).padStart(2, '0')}`
          return (
            <button key={m} onClick={() => setCiclo(c)} aria-label={nomeCiclo(c)} aria-current={m === mes ? 'date' : undefined}
              className={`h-2.5 rounded-full transition-all focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${m === mes ? 'flex-[3]' : 'flex-1 opacity-70 hover:opacity-100'}`}
              style={{ background: corNoCiclo(posicaoNoCiclo(m)) }} />
          )
        })}
      </div>
    </header>
  )
}
