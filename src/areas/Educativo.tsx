import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock } from 'lucide-react'
import type { Area, Dados, Guia, Painel as PainelId } from '../types'
import { Linhas, Titulo } from '../components/ui'
import { GUIAS, minutosDeLeitura, TRILHAS } from '../content/guias'
import { corNoCiclo, linhasDoCiclo } from '../lib/season'
import { parseCiclo } from '../lib/util'
import type { Ciclo } from '../types'

interface Props {
  dados: Dados
  alterar: (fn: (d: Dados) => Dados) => void
  ciclo: Ciclo
  irPara: (area: Area, painel?: PainelId) => void
}

const NOMES_AREA: Record<Area, string> = { tempo: 'Tempo', caixa: 'Caixa', educativo: 'Educativo' }

export default function Educativo({ dados, alterar, ciclo, irPara }: Props) {
  const [aberto, setAberto] = useState<string | null>(null)
  const guia = GUIAS.find((g) => g.id === aberto)
  const { mes } = parseCiclo(ciclo)

  if (guia) {
    return <Leitura guia={guia} lido={dados.lidos.includes(guia.id)} mes={mes}
      onVoltar={() => { setAberto(null); window.scrollTo({ top: 0 }) }}
      onLido={(v) => alterar((d) => ({ ...d, lidos: v ? [...new Set([...d.lidos, guia.id])] : d.lidos.filter((x) => x !== guia.id) }))}
      onAcao={() => irPara(guia.acao.area, guia.acao.painel)} />
  }

  return (
    <div className="space-y-8">
      <div>
        <Titulo className="mb-2">Educativo</Titulo>
        <p className="max-w-prose text-[15px] leading-relaxed">Guias curtos e critérios práticos para decidir sobre tempo, rotina criativa e dinheiro. Escolha pelo momento em que você está.</p>
      </div>
      {TRILHAS.map((t, i) => {
        const guias = GUIAS.filter((g) => g.trilha === t.id)
        const lidos = guias.filter((g) => dados.lidos.includes(g.id)).length
        return (
          <section key={t.id} aria-labelledby={`tr-${t.id}`}>
            <Linhas cores={linhasDoCiclo(mes, 0.5, 3, 0.35).map((_, k) => corNoCiclo(((mes + i) / 3) + k * 0.35))} w={4} className="rounded-sm">
              <div className="bg-creme p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h3 id={`tr-${t.id}`} className="titulo text-2xl">{t.nome}</h3>
                    <p className="mt-1 text-sm text-marrom/80">{t.frase}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-marrom/70">{lidos}/{guias.length} lidos</span>
                </div>
                <ul className="space-y-2">
                  {guias.map((g) => (
                    <li key={g.id}>
                      <button onClick={() => { setAberto(g.id); window.scrollTo({ top: 0 }) }} className="flex w-full items-center gap-3 rounded-lg bg-white/70 px-3 py-3 text-left hover:bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul">
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${dados.lidos.includes(g.id) ? 'bg-oliva text-white' : 'bg-marrom/10'}`}>{dados.lidos.includes(g.id) ? <Check size={16} /> : <BookOpen size={16} />}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-snug">{g.titulo}</span>
                          <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-marrom/70"><Clock size={12} /> {minutosDeLeitura(g)} min de leitura</span>
                        </span>
                        <ArrowRight size={18} className="shrink-0 text-marrom/60" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </Linhas>
          </section>
        )
      })}
    </div>
  )
}

function Leitura({ guia, lido, onVoltar, onLido, onAcao, mes }: { guia: Guia; lido: boolean; onVoltar: () => void; onLido: (v: boolean) => void; onAcao: () => void; mes: number }) {
  const trilha = TRILHAS.find((t) => t.id === guia.trilha)!
  const cor = useMemo(() => corNoCiclo(((mes + 1) / 3)), [mes])
  return (
    <article className="mx-auto max-w-prose">
      <button className="btn-mini mb-3 -ml-2" onClick={onVoltar}><ArrowLeft size={16} /> Voltar aos guias</button>
      <p className="text-xs font-semibold uppercase tracking-[.18em]" style={{ color: cor }}>{trilha.nome}</p>
      <h2 className="titulo mb-2 mt-1 text-4xl">{guia.titulo}</h2>
      <p className="mb-1 inline-flex items-center gap-1 text-xs text-marrom/70"><Clock size={12} /> {minutosDeLeitura(guia)} min de leitura</p>
      <p className="mb-5 mt-2 border-l-4 pl-3 text-lg leading-snug" style={{ borderColor: cor }}>{guia.gancho}</p>
      <div className="space-y-4 text-[16px] leading-relaxed">
        {guia.corpo.map((b, i) => {
          if (b.t === 'p') return <p key={i}>{b.texto}</p>
          if (b.t === 'h') return <h3 key={i} className="titulo pt-2 text-2xl">{b.texto}</h3>
          if (b.t === 'lista') return <ul key={i} className="list-disc space-y-1.5 pl-5">{b.itens.map((it) => <li key={it}>{it}</li>)}</ul>
          return <p key={i} className="rounded-lg bg-ouro/25 p-4 text-[15px] font-medium">{b.texto}</p>
        })}
      </div>
      <div className="mt-8 space-y-3 border-t-2 border-marrom/20 pt-6">
        <button className="btn w-full sm:w-auto" onClick={onAcao}>{guia.acao.rotulo} <span className="opacity-70">· {NOMES_AREA[guia.acao.area]}</span> <ArrowRight size={16} /></button>
        <div>
          <button className="btn-claro" aria-pressed={lido} onClick={() => onLido(!lido)}>{lido ? <><Check size={16} /> Lido</> : 'Marcar como lido'}</button>
        </div>
      </div>
    </article>
  )
}
