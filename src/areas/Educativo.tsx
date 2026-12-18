import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock } from 'lucide-react'
import { tintaSobre } from '../lib/catalogo'
import type { Area, Dados, Guia, Painel as PainelId } from '../types'
import { GUIAS, minutosDeLeitura, TRILHAS } from '../content/guias'
import { corNoCiclo } from '../lib/season'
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
  const guia = GUIAS.find((g) => g.id === aberto)
  const { mes } = parseCiclo(ciclo)

  if (guia) {
    return <Leitura guia={guia} lido={dados.lidos.includes(guia.id)} mes={mes}
      onVoltar={() => { setAberto(null); window.scrollTo({ top: 0 }) }}
      onLido={(v) => alterar((d) => ({ ...d, lidos: v ? [...new Set([...d.lidos, guia.id])] : d.lidos.filter((x) => x !== guia.id) }))}
      onAcao={() => irPara(guia.acao.area, guia.acao.painel)} />
  }

  const [trilha, setTrilha] = useState<string>('todas')
  const [aba, setAba] = useState<'guias' | 'lidos'>('guias')
  const corTrilha = (id: string) => corNoCiclo(TRILHAS.findIndex((t) => t.id === id) * 0.9 + 0.2)
  const destaque = GUIAS.find((g) => !dados.lidos.includes(g.id)) ?? GUIAS[0]
  const lista = GUIAS.filter((g) => (trilha === 'todas' || g.trilha === trilha) && (aba === 'lidos' ? dados.lidos.includes(g.id) : true))
  const abrir = (id: string) => { setAberto(id); window.scrollTo({ top: 0 }) }

  return (
    <div className="space-y-6">
      {/* trilhas em pílulas */}
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1" role="radiogroup" aria-label="Trilha">
        {[{ id: 'todas', nome: 'Todas' }, ...TRILHAS].map((t) => (
          <button key={t.id} role="radio" aria-checked={trilha === t.id} onClick={() => setTrilha(t.id)}
            className="filtro shrink-0 whitespace-nowrap">
            {t.nome}
          </button>
        ))}
      </div>

      {/* guia em destaque */}
      <button onClick={() => abrir(destaque.id)} className="mes-cheio block w-full overflow-hidden rounded-[20px] text-left lg:max-w-3xl focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
        <div className="p-5 pb-4">
          <p className="etiqueta mb-2">{dados.lidos.includes(destaque.id) ? 'Vale reler' : 'Comece por aqui'}</p>
          <h2 className="mt-1 text-[28px] font-bold leading-[1.1] tracking-[-0.02em]">{destaque.titulo}</h2>
        </div>
        <p className="px-5 text-[15px] leading-relaxed opacity-85">{destaque.gancho}</p>
        <div className="flex items-center justify-between p-4 text-sm font-bold">
          <span>{TRILHAS.find((t) => t.id === destaque.trilha)!.nome} · {minutosDeLeitura(destaque)} min</span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-lima text-marrom"><ArrowRight size={18} /></span>
        </div>
      </button>

      {/* abas grandes com contagem */}
      <div className="flex items-start gap-5" role="tablist" aria-label="Guias">
        {([['guias', 'Guias', GUIAS.filter((g) => trilha === 'todas' || g.trilha === trilha).length], ['lidos', 'Lidos', dados.lidos.length]] as const).map(([id, nome, n]) => (
          <button key={id} role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={`text-[32px] font-bold leading-none tracking-[-0.03em] transition focus-visible:outline-none focus-visible:underline ${aba === id ? 'text-marrom' : 'text-marrom/30'}`}>
            {nome}<sup className="mono ml-0.5 align-super text-[11px] font-medium">{n}</sup>
          </button>
        ))}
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
              <li key={g.id}>
                <button onClick={() => abrir(g.id)} className="flex w-full items-center gap-4 rounded-full bg-cinza p-2 pr-5 text-left transition hover:brightness-[.98] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
                  <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full" style={{ background: cor, color: tintaSobre(cor) }}>
                    {lido ? <Check size={26} strokeWidth={2.5} /> : <BookOpen size={24} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-semibold leading-snug">{g.titulo}</span>
                    <span className="mono mt-1 block text-[10px] text-marrom/60">{TRILHAS.find((t) => t.id === g.trilha)!.nome} · {minutosDeLeitura(g)} min</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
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
