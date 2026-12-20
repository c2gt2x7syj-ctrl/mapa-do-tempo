import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Ciclo } from '../types'
import { estacaoDoMes } from '../lib/season'
import { PALETAS, paletaDoMes } from '../lib/meses'
import { MESES, moverCiclo, nomeCiclo, parseCiclo } from '../lib/util'

/** frase de abertura de cada mês: movimento sem pressão (verbo pra frente, nada de prazo, cobrança ou conta) */
export const FRASES = [
  'Só abre a página. Não precisa resolver o ano agora.',
  'Se o embalo vier, vai. Se não vier, tudo bem.',
  'O dia fica mais cheio. Guarda um canto só seu.',
  'Repara no que ficou de pé sem precisar de força.',
  'Um dia calmo por vez já basta.',
  'Casa, chá, silêncio. Nada precisa ser urgente.',
  'Pausa no meio do caminho. Só senta e olha.',
  'Passa devagar. Você não precisa apressar o relógio.',
  'O ar muda aos poucos. Vai junto sem forçar.',
  'Cada coisa no seu tempo, inclusive você.',
  'Deixa o resto pra depois. O que importa já tá aí.',
  'Encosta, respira e guarda o que valeu.',
]

export function Cabecalho({ ciclo, setCiclo, conta, onHoje }: { ciclo: Ciclo; setCiclo: (c: Ciclo) => void; conta?: ReactNode; onHoje: () => void }) {
  const { ano, mes } = parseCiclo(ciclo)
  const est = estacaoDoMes(mes)
  const pal = paletaDoMes(mes)
  const botaoMes = 'grid h-11 w-11 place-items-center rounded-full bg-white/80 text-marrom backdrop-blur transition hover:bg-white focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none'

  return (
    <header>
      <div className="relative overflow-hidden rounded-[32px] p-5 pb-6"
        style={{ background: `radial-gradient(70% 55% at 100% 100%, ${pal.forte} 0%, transparent 70%), linear-gradient(165deg, var(--mes-a) 0%, var(--mes-b) 52%, var(--mes-c) 100%)`, transition: 'background .6s' }}>
        <div className="flex items-center justify-between">
          <BolinhaHoje onClick={onHoje} />
          <span className="flex items-center gap-2"><span className="etiqueta whitespace-nowrap">{est.nome} · {pal.nome}</span>{conta}</span>
        </div>

        <h1 className="mt-14 max-w-3xl text-[clamp(2.3rem,10vw,3.4rem)] lg:mt-10 lg:text-[4rem] font-extrabold leading-[1.02] tracking-[-0.035em] text-marrom">
          {FRASES[mes]}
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
              style={{ background: PALETAS[m].forte }} />
          )
        })}
      </div>
    </header>
  )
}

/** bolinha-calendário com o dia de hoje: volta pro mês e dia atuais */
function BolinhaHoje({ onClick }: { onClick: () => void }) {
  const agora = new Date()
  const mes = MESES[agora.getMonth()]
  return (
    <button onClick={onClick} aria-label={`Voltar pra hoje, ${agora.getDate()} de ${mes}`} title="Voltar pra hoje"
      className="grid h-[52px] w-[52px] shrink-0 place-items-center overflow-hidden rounded-full bg-white text-marrom shadow-[0_6px_16px_-8px_rgb(84_20_44/.5)] transition active:scale-95 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
      <span className="flex flex-col items-center leading-none">
        <span className="mono text-[9px] font-medium" style={{ color: 'var(--mes-forte)' }}>{mes.slice(0, 3)}</span>
        <span className="text-[20px] font-extrabold tracking-tight">{agora.getDate()}</span>
      </span>
    </button>
  )
}
