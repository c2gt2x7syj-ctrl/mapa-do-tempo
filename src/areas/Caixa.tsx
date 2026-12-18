import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Lock, LockOpen, Plus, Trash2, Unlock } from 'lucide-react'
import type { Ciclo, Dados, Intencao, Lancamento, StatusLanc, TipoLanc } from '../types'
import { Painel, Titulo, Vazio } from '../components/ui'
import { linhasDoCiclo } from '../lib/season'
import { brl, dataNoCiclo, formatarData, hoje, lerValor, moverCiclo, novoId, nomeCiclo, parseCiclo, statusFinal, TIPOS_LANC } from '../lib/util'
import { comparativo, fixosParaCopiar, realizado, resumoDoCiclo, usoDoTeto } from '../lib/finance'

const CATEGORIAS: Record<TipoLanc, string[]> = {
  entrada: ['Projeto', 'Salário / pró-labore', 'Venda', 'Outros'],
  saida_fixa: ['Aluguel', 'Luz', 'Internet', 'Programas de trabalho', 'Pró-labore', 'Outros fixos'],
  saida_variavel: ['Mercado', 'Alimentação fora', 'Transporte', 'Saúde', 'Lazer', 'Compras', 'Educação', 'Outros'],
  reserva: ['Imposto (DAS, IR)', 'Reserva de emergência', 'Reserva de projeto'],
}

interface Props {
  dados: Dados
  alterar: (fn: (d: Dados) => Dados) => void
  ciclo: Ciclo
  intencao: Intencao
}

export default function Caixa({ dados, alterar, ciclo, intencao }: Props) {
  const { mes } = parseCiclo(ciclo)
  const moldura = useMemo(() => linhasDoCiclo(mes, 0.5, 3, 0.45), [mes])
  const refValor = useRef<HTMLInputElement>(null)
  const refTeto = useRef<HTMLInputElement>(null)
  const refFech = useRef<HTMLElement>(null)
  const refCopiar = useRef<HTMLButtonElement>(null)

  const doMes = dados.lancamentos.filter((l) => l.data.startsWith(ciclo))
  const resumo = resumoDoCiclo(doMes)
  const teto = dados.tetos[ciclo]
  const uso = usoDoTeto(resumo.variaveis.total, teto ?? 0)
  const gastoVar = resumo.variaveis.total
  const pct = uso.pct
  const fechamento = dados.fechamentos[ciclo]

  const [editandoTeto, setEditandoTeto] = useState(false)
  const [destaqueCopiar, setDestaqueCopiar] = useState(false)

  useEffect(() => {
    if (intencao.area !== 'caixa') return
    const p = intencao.painel
    if (p === 'novo-lancamento') setTimeout(() => refValor.current?.focus(), 80)
    if (p === 'teto') { setEditandoTeto(true); setTimeout(() => refTeto.current?.focus(), 80) }
    if (p === 'fechamento') setTimeout(() => refFech.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    if (p === 'copiar-fixos') {
      setDestaqueCopiar(true)
      setTimeout(() => { refCopiar.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); refCopiar.current?.focus() }, 80)
    }
  }, [intencao])

  const copiarFixos = () => {
    const base = dados.lancamentos.filter((l) => l.data.startsWith(moverCiclo(ciclo, -1)))
    const novos = fixosParaCopiar(base, doMes, ciclo)
    if (novos.length) alterar((d) => ({ ...d, lancamentos: [...d.lancamentos, ...novos] }))
    return novos.length
  }
  const [msgCopia, setMsgCopia] = useState('')

  const marcosDoMes = dados.marcos.filter((m) => m.data.startsWith(ciclo))
  const ordenados = [...doMes].sort((a, b) => b.data.localeCompare(a.data))

  return (
    <div className="space-y-8">
      {/* resumo */}
      <section aria-labelledby="c-res">
        <Painel cores={moldura}>
          <Titulo className="!text-2xl mb-3"><span id="c-res">Resumo de {nomeCiclo(ciclo)}</span></Titulo>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Cartao rotulo="Entradas previstas" valor={resumo.entradasPrev} />
            <Cartao rotulo="Entradas recebidas" valor={resumo.entradasRec} bom />
            <Cartao rotulo="Saídas fixas" valor={resumo.fixas.total} sub={`${brl(resumo.fixas.pago)} pagas`} />
            <Cartao rotulo="Saídas variáveis" valor={gastoVar} sub={`${brl(resumo.variaveis.pago)} pagas`} />
            <Cartao rotulo="Reserva / imposto" valor={resumo.reservas.total} sub={`${brl(resumo.reservas.pago)} guardados`} />
            <Cartao rotulo="Saldo livre" valor={resumo.saldoLivre} forte sub={`previsto ${brl(resumo.saldoPrevisto)}`} />
          </dl>
          <p className="mt-3 text-[11px] leading-snug text-marrom/70">Saldo livre = o que já entrou menos o que já saiu (saídas e reservas pagas). O “previsto” conta tudo, inclusive o que ainda não aconteceu.</p>
        </Painel>
      </section>

      {/* teto */}
      <section aria-labelledby="c-teto">
        <div className="mb-3 flex items-end justify-between gap-3">
          <Titulo><span id="c-teto">Teto do mês</span></Titulo>
          <button className="btn-claro" onClick={() => { setEditandoTeto((v) => !v); setTimeout(() => refTeto.current?.focus(), 60) }}>{teto ? 'Mudar teto' : 'Definir teto'}</button>
        </div>
        {editandoTeto && (
          <FormTeto inputRef={refTeto} atual={teto} onSalvar={(v) => { alterar((d) => { const tetos = { ...d.tetos }; if (v > 0) tetos[ciclo] = v; else delete tetos[ciclo]; return { ...d, tetos } }); setEditandoTeto(false) }} />
        )}
        {teto ? (
          <div className="rounded-lg bg-white/60 p-4">
            <div className="mb-2 flex items-baseline justify-between text-sm">
              <span><b className="font-display text-2xl">{brl(gastoVar)}</b> de {brl(teto)} em saídas variáveis</span>
              <span className="font-semibold">{Math.round(pct * 100)}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-marrom/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(pct * 100))} aria-label="Uso do teto mensal">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, pct * 100)}%`, background: uso.nivel === 'estourou' ? '#e84e1b' : uso.nivel === 'atencao' ? '#f5b819' : '#95c11f' }} />
            </div>
            <p className="mt-2 text-sm">{uso.nivel === 'estourou' ? `Passou ${brl(-uso.folga)} do teto.` : `Ainda cabem ${brl(uso.folga)}.`}</p>
          </div>
        ) : (
          !editandoTeto && <Vazio>Sem teto definido neste ciclo. O teto vale para as saídas variáveis (mercado, lazer, transporte…), não para as fixas.</Vazio>
        )}
      </section>

      {/* lançamentos */}
      <section aria-labelledby="c-lanc">
        <Titulo className="mb-3"><span id="c-lanc">Lançamentos</span></Titulo>
        <FormLancamento inputRef={refValor} ciclo={ciclo} marcos={marcosDoMes.map((m) => ({ id: m.id, titulo: m.titulo }))} onSalvar={(l) => alterar((d) => ({ ...d, lancamentos: [...d.lancamentos, l] }))} />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button ref={refCopiar} className={`btn-claro ${destaqueCopiar ? '!border-laranja' : ''}`} onClick={() => { const n = copiarFixos(); setMsgCopia(n ? `${n} saída(s) fixa(s) copiada(s) de ${nomeCiclo(moverCiclo(ciclo, -1))}.` : `Nada novo para copiar de ${nomeCiclo(moverCiclo(ciclo, -1))}.`) }}>
            <Copy size={16} /> Copiar fixos do mês anterior
          </button>
          <span className="text-xs text-marrom/70" role="status">{msgCopia}</span>
        </div>

        <div className="mt-4">
          {ordenados.length === 0 ? (
            <Vazio>Nenhum lançamento neste ciclo.</Vazio>
          ) : (
            <ul className="divide-y divide-marrom/15 rounded-lg bg-white/60">
              {ordenados.map((l) => {
                const marco = dados.marcos.find((m) => m.id === l.marcoId)
                const entrada = l.tipo === 'entrada'
                return (
                  <li key={l.id} className="flex items-center gap-3 px-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{l.categoria}</p>
                      <p className="truncate text-xs text-marrom/70">{formatarData(l.data)} · {TIPOS_LANC[l.tipo]}{marco ? ` · ${marco.titulo}` : ''}</p>
                    </div>
                    <span className={`font-display text-xl ${entrada ? 'text-oliva' : ''}`}>{entrada ? '+' : '−'} {brl(l.valor)}</span>
                    <button className={`min-h-[36px] rounded-full border-2 px-3 text-xs font-semibold ${realizado(l) ? 'border-oliva bg-oliva/20' : 'border-marrom/30'} focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul`} aria-label={`Status: ${l.status}. Toque para alternar`} onClick={() => alterar((d) => ({ ...d, lancamentos: d.lancamentos.map((x) => (x.id === l.id ? { ...x, status: x.status === 'previsto' ? statusFinal(x.tipo) : 'previsto' } : x)) }))}>
                      {l.status}
                    </button>
                    <button className="btn-mini !px-2" aria-label="Apagar lançamento" onClick={() => alterar((d) => ({ ...d, lancamentos: d.lancamentos.filter((x) => x.id !== l.id) }))}><Trash2 size={15} /></button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {/* fechamento */}
      <section ref={refFech} aria-labelledby="c-fech">
        <Titulo className="mb-3"><span id="c-fech">Fechamento do ciclo</span></Titulo>
        <Fechamento ciclo={ciclo} doMes={doMes} fechamento={fechamento} onFechar={(nota) => alterar((d) => ({ ...d, fechamentos: { ...d.fechamentos, [ciclo]: { fechadoEm: hoje(), nota } } }))} onReabrir={() => alterar((d) => { const f = { ...d.fechamentos }; delete f[ciclo]; return { ...d, fechamentos: f } })} />
      </section>
    </div>
  )
}

function Cartao({ rotulo, valor, sub, bom, forte }: { rotulo: string; valor: number; sub?: string; bom?: boolean; forte?: boolean }) {
  return (
    <div className={`rounded-lg p-3 ${forte ? 'bg-marrom text-creme' : 'bg-white/70'}`}>
      <dt className={`text-[11px] font-semibold uppercase tracking-wider ${forte ? 'text-creme/80' : 'text-marrom/70'}`}>{rotulo}</dt>
      <dd className={`font-display text-2xl leading-tight ${bom && !forte ? 'text-oliva' : ''} ${forte && valor < 0 ? 'text-ouro' : ''}`}>{brl(valor)}</dd>
      {sub && <p className={`text-[11px] ${forte ? 'text-creme/75' : 'text-marrom/60'}`}>{sub}</p>}
    </div>
  )
}

function FormTeto({ atual, onSalvar, inputRef }: { atual?: number; onSalvar: (v: number) => void; inputRef: React.RefObject<HTMLInputElement> }) {
  const [v, setV] = useState(atual ? String(atual).replace('.', ',') : '')
  const [msg, setMsg] = useState('')
  return (
    <form className="mb-3 flex flex-wrap items-end gap-3 rounded-lg border-2 border-marrom/30 bg-white/60 p-4" onSubmit={(e) => { e.preventDefault(); const n = v.trim() === '' ? 0 : lerValor(v); if (Number.isNaN(n) || n < 0) return setMsg('Valor inválido. Use algo como 1500 ou 1.500,00.'); onSalvar(n) }}>
      <div className="min-w-[10rem] flex-1">
        <label className="rotulo" htmlFor="teto-v">Teto para saídas variáveis (R$)</label>
        <input id="teto-v" ref={inputRef} className="campo" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="ex.: 1500" />
      </div>
      <button className="btn" type="submit">Salvar</button>
      <p className="w-full min-h-[1.1em] text-sm text-laranja" role="alert">{msg}</p>
    </form>
  )
}

function FormLancamento({ ciclo, marcos, onSalvar, inputRef }: { ciclo: Ciclo; marcos: { id: string; titulo: string }[]; onSalvar: (l: Lancamento) => void; inputRef: React.RefObject<HTMLInputElement> }) {
  const [tipo, setTipo] = useState<TipoLanc>('saida_variavel')
  const [categoria, setCategoria] = useState(CATEGORIAS.saida_variavel[0])
  const [valor, setValor] = useState('')
  const [data, setData] = useState(hoje().startsWith(ciclo) ? hoje() : dataNoCiclo(ciclo, 1))
  const [status, setStatus] = useState<StatusLanc>('pago')
  const [marcoId, setMarcoId] = useState('')
  const [msg, setMsg] = useState('')

  // ao trocar de mês, a data sugerida acompanha
  useEffect(() => { setData(hoje().startsWith(ciclo) ? hoje() : dataNoCiclo(ciclo, 1)); setMarcoId('') }, [ciclo])

  const trocarTipo = (t: TipoLanc) => {
    setTipo(t)
    setCategoria(CATEGORIAS[t][0])
    setStatus(statusFinal(t))
  }
  const finais: StatusLanc[] = ['previsto', statusFinal(tipo)]

  return (
    <form className="space-y-3 rounded-lg border-2 border-marrom/30 bg-white/60 p-4" onSubmit={(e) => {
      e.preventDefault()
      const v = lerValor(valor)
      if (!(v > 0)) return setMsg('Digite o valor, como 45 ou 1.250,50.')
      if (!data) return setMsg('Escolha a data.')
      if (!categoria.trim()) return setMsg('Escolha ou escreva a categoria.')
      onSalvar({ id: novoId(), tipo, categoria: categoria.trim(), valor: v, data, status, marcoId: marcoId || undefined })
      setValor(''); setMsg('')
      inputRef.current?.focus()
    }}>
      <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(Object.keys(TIPOS_LANC) as TipoLanc[]).map((t) => (
          <button type="button" key={t} role="radio" aria-checked={tipo === t} onClick={() => trocarTipo(t)} className={`min-h-[44px] rounded-lg border-2 px-2 text-xs font-semibold ${tipo === t ? 'border-marrom bg-marrom text-creme' : 'border-marrom/25'} focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul`}>
            {TIPOS_LANC[t]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor="l-val">Valor (R$)</label>
          <input id="l-val" ref={inputRef} className="campo" inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
        </div>
        <div>
          <label className="rotulo" htmlFor="l-data">Data</label>
          <input id="l-data" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor="l-cat">Categoria</label>
          <input id="l-cat" className="campo" list="cats" value={categoria} onChange={(e) => setCategoria(e.target.value)} maxLength={40} />
          <datalist id="cats">{CATEGORIAS[tipo].map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div>
          <label className="rotulo" htmlFor="l-st">Status</label>
          <select id="l-st" className="campo" value={status} onChange={(e) => setStatus(e.target.value as StatusLanc)}>
            {finais.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {marcos.length > 0 && (
        <div>
          <label className="rotulo" htmlFor="l-marco">Ligado a um marco do Tempo (opcional)</label>
          <select id="l-marco" className="campo" value={marcoId} onChange={(e) => setMarcoId(e.target.value)}>
            <option value="">Nenhum</option>
            {marcos.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
          </select>
        </div>
      )}
      <p className="min-h-[1.1em] text-sm text-laranja" role="alert">{msg}</p>
      <button className="btn" type="submit"><Plus size={16} /> Lançar</button>
    </form>
  )
}

function Fechamento({ ciclo, doMes, fechamento, onFechar, onReabrir }: { ciclo: Ciclo; doMes: Lancamento[]; fechamento?: { fechadoEm: string; nota: string }; onFechar: (nota: string) => void; onReabrir: () => void }) {
  const [nota, setNota] = useState(fechamento?.nota ?? '')
  useEffect(() => setNota(fechamento?.nota ?? ''), [ciclo, fechamento])
  const { linhas, saldoPlan, saldoReal } = comparativo(doMes)
  const dif = (a: number, b: number, entrada?: boolean) => {
    const d = Math.round((b - a) * 100) / 100
    if (d === 0) return <span className="text-marrom/60">igual</span>
    const bom = entrada ? d > 0 : d < 0
    return <span className={bom ? 'text-oliva' : 'text-laranja'}>{d > 0 ? '+' : '−'} {brl(Math.abs(d))}</span>
  }
  const vazio = doMes.length === 0
  return (
    <div className="rounded-lg bg-white/60 p-4">
      {vazio ? (
        <Vazio>Sem lançamentos neste ciclo para comparar ainda.</Vazio>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[340px] text-sm">
            <caption className="sr-only">Planejado versus realizado</caption>
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-marrom/70">
                <th className="pb-2 font-semibold">&nbsp;</th><th className="pb-2 text-right font-semibold">Planejado</th><th className="pb-2 text-right font-semibold">Realizado</th><th className="pb-2 text-right font-semibold">Dif.</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.nome} className="border-t border-marrom/15">
                  <th scope="row" className="py-2 text-left font-semibold">{l.nome}</th>
                  <td className="py-2 text-right">{brl(l.plan)}</td><td className="py-2 text-right">{brl(l.real)}</td><td className="py-2 text-right">{dif(l.plan, l.real, l.entrada)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-marrom/40 font-semibold">
                <th scope="row" className="py-2 text-left">Saldo livre</th>
                <td className="py-2 text-right">{brl(saldoPlan)}</td><td className="py-2 text-right">{brl(saldoReal)}</td><td className="py-2 text-right">{dif(saldoPlan, saldoReal, true)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-marrom/70">Planejado = tudo que foi lançado no mês. Realizado = só o que já foi pago ou recebido.</p>
        </div>
      )}
      <div className="mt-4">
        <label className="rotulo" htmlFor="f-nota">O que esse ciclo ensinou (uma ou duas linhas)</label>
        <textarea id="f-nota" className="campo min-h-[72px]" value={nota} disabled={!!fechamento} onChange={(e) => setNota(e.target.value)} maxLength={300} placeholder="ex.: lazer estourou por causa da viagem; no próximo, teto menor e reserva antes." />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {fechamento ? (
          <>
            <span className="inline-flex items-center gap-2 text-sm font-semibold"><Lock size={16} /> Ciclo fechado em {formatarData(fechamento.fechadoEm)}</span>
            <button className="btn-claro" onClick={onReabrir}><Unlock size={16} /> Reabrir</button>
          </>
        ) : (
          <button className="btn" disabled={vazio} onClick={() => onFechar(nota.trim())}><LockOpen size={16} /> Fechar {nomeCiclo(ciclo)}</button>
        )}
      </div>
    </div>
  )
}

