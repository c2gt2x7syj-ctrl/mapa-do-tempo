import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Copy, Lock, LockOpen, Plus, Trash2, Unlock } from 'lucide-react'
import { COR_TIPO_LANC, iconeCategoria, TIPOS_MARCO } from '../lib/catalogo'
import { AnoEmNumeros, Caixinhas, Metas } from './Poupanca'
import type { Ciclo, Dados, Intencao, Lancamento, StatusLanc, TipoLanc } from '../types'
import { Titulo, Vazio } from '../components/ui'
import { brl, dataNoCiclo, formatarData, hoje, lerValor, moverCiclo, novoId, nomeCiclo, statusFinal, TIPOS_LANC } from '../lib/util'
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
  setCiclo: (c: Ciclo) => void
  intencao: Intencao
}

export default function Caixa({ dados, alterar, ciclo, setCiclo, intencao }: Props) {
  const refValor = useRef<HTMLInputElement>(null)
  const refTeto = useRef<HTMLInputElement>(null)
  const refFech = useRef<HTMLElement>(null)
  const refCopiar = useRef<HTMLButtonElement>(null)

  const doMes = dados.lancamentos.filter((l) => l.data.startsWith(ciclo))
  const resumo = resumoDoCiclo(doMes)
  const teto = dados.tetos[ciclo]
  const uso = usoDoTeto(resumo.variaveis.total, teto ?? 0)
  const gastoVar = resumo.variaveis.total
  const fechamento = dados.fechamentos[ciclo]

  const [editandoTeto, setEditandoTeto] = useState(false)
  const [destaqueCopiar, setDestaqueCopiar] = useState(false)

  useEffect(() => {
    if (intencao.area !== 'caixa') return
    const p = intencao.painel
    if (p === 'novo-lancamento') setTimeout(() => refValor.current?.focus(), 80)
    if (p === 'teto') { setEditandoTeto(true); setTimeout(() => refTeto.current?.focus(), 80) }
    if (p === 'metas' || p === 'nova-caixinha') setTimeout(() => document.getElementById(p === 'metas' ? 'c-metas' : 'c-cx')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    if (p === 'nova-caixinha') setTimeout(() => (document.querySelector('[data-nova-caixinha]') as HTMLButtonElement | null)?.click(), 400)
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
    <div className="grid gap-9 lg:grid-cols-2 lg:items-start lg:gap-10">
      <div className="space-y-9">
      {/* resumo em blocos */}
      <section aria-labelledby="c-res">
        <Titulo className="mb-3 capitalize"><span id="c-res">{nomeCiclo(ciclo)}</span></Titulo>
        <div className="grid grid-cols-2 gap-3">
          <div className="mes-cheio col-span-2 rounded-[20px] p-5">
            <p className="mono text-[11px] opacity-70">Saldo livre</p>
            <p className={`font-display text-[52px] leading-none `}>{brl(resumo.saldoLivre)}</p>
            <p className="mt-2 text-sm opacity-80">se tudo correr como previsto: <b>{brl(resumo.saldoPrevisto)}</b></p>
          </div>
          <Bloco rotulo="Entradas" valor={resumo.entradasRec} sub={`de ${brl(resumo.entradasPrev)} previstas`} cor={COR_TIPO_LANC.entrada} />
          <Bloco rotulo="Reserva / imposto" valor={resumo.reservas.total} sub={`${brl(resumo.reservas.pago)} guardados`} cor={COR_TIPO_LANC.reserva} />
          <Bloco rotulo="Saídas fixas" valor={resumo.fixas.total} sub={`${brl(resumo.fixas.pago)} pagas`} cor={COR_TIPO_LANC.saida_fixa} />
          <Bloco rotulo="Saídas variáveis" valor={gastoVar} sub={`${brl(resumo.variaveis.pago)} pagas`} cor={COR_TIPO_LANC.saida_variavel} />
          <Contador dados={dados} />
        </div>
        <p className="mt-3 text-[12px] leading-snug text-marrom/65">Saldo livre é o que já entrou menos o que já saiu. Só conta o que aconteceu.</p>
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
            <ul className="cartao !p-0 divide-y divide-marrom/10 overflow-hidden">
              {ordenados.map((l) => {
                const marco = dados.marcos.find((m) => m.id === l.marcoId)
                const entrada = l.tipo === 'entrada'
                return (
                  <li key={l.id} className="flex items-center gap-3 px-3 py-3">
                    {(() => { const I = iconeCategoria(l.categoria); const c = COR_TIPO_LANC[l.tipo]; return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px]" style={{ background: c + '2e', color: c === '#f5b819' ? '#683c11' : c }}><I size={19} /></span> })()}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{l.categoria}</p>
                      <p className="truncate text-xs text-marrom/70">{formatarData(l.data)} · {TIPOS_LANC[l.tipo]}{marco ? ` · ${marco.titulo}` : ''}</p>
                    </div>
                    <span className="flex shrink-0 flex-col items-end gap-1"><span className={`whitespace-nowrap text-[16px] font-bold ${entrada ? 'text-[#5d7d0d]' : ''}`}>{entrada ? '+' : '−'} {brl(l.valor)}</span>
                    <button className={`min-h-[30px] rounded-lg px-2.5 text-xs font-bold ${realizado(l) ? 'bg-oliva/25 text-marrom' : 'bg-cinza text-marrom/70'}`} aria-label={`Status: ${l.status}. Toque para alternar`} onClick={() => alterar((d) => ({ ...d, lancamentos: d.lancamentos.map((x) => (x.id === l.id ? { ...x, status: x.status === 'previsto' ? statusFinal(x.tipo) : 'previsto' } : x)) }))}>
                      <span className="mono text-[10px]">{l.status}</span>
                    </button></span>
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
      <div className="space-y-9">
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
          <div className="cartao flex items-center gap-5">
            <Anel teto={teto} variaveis={doMes.filter((l) => l.tipo === 'saida_variavel')} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">{uso.nivel === 'estourou' ? `Passou ${brl(-uso.folga)} do teto. Acontece, anota o porquê.` : `Ainda cabem ${brl(uso.folga)}.`}</p>
              <p className="mt-1 text-sm text-marrom/65">Vale pro que varia: mercado, rolê, transporte. {uso.nivel === 'atencao' ? 'Já passou de 80%, vai com calma.' : ''}</p>
            </div>
          </div>
        ) : (
          !editandoTeto && <Vazio>Sem teto definido neste ciclo. O teto vale para as saídas variáveis (mercado, lazer, transporte…), não para as fixas.</Vazio>
        )}
      </section>

      <Metas dados={dados} alterar={alterar} ciclo={ciclo} />
      <Caixinhas dados={dados} alterar={alterar} />
      <AnoEmNumeros dados={dados} ciclo={ciclo} setCiclo={setCiclo} />
      </div>
    </div>
  )
}

function Bloco({ rotulo, valor, sub, cor }: { rotulo: string; valor: number; sub: string; cor: string }) {
  return (
    <div className="rounded-[20px] bg-cinza p-4">
      <span className="mb-2 block h-1.5 w-8 rounded-full" style={{ background: cor }} />
      <p className="mono text-[10px] text-marrom/60">{rotulo}</p>
      <p className="font-display text-[26px] leading-tight">{brl(valor)}</p>
      <p className="text-[12px] text-marrom/60">{sub}</p>
    </div>
  )
}

/** contador em pontinhos até o próximo marco que mexe no caixa */
function Contador({ dados }: { dados: Dados }) {
  const h = hoje()
  const prox = dados.marcos.filter((m) => m.impactaCaixa && !m.feito && m.data >= h).sort((a, b) => a.data.localeCompare(b.data))[0]
  const dias = prox ? Math.round((new Date(prox.data + 'T00:00').getTime() - new Date(h + 'T00:00').getTime()) / 86400000) : null
  return (
    <div className="col-span-2 rounded-[20px] bg-[#2a1806] p-4 text-creme">
      <p className="mono text-[11px] text-creme/60">Próximo vencimento</p>
      {prox ? (
        <div className="mt-1 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[17px] font-bold">{prox.titulo}</p>
            <p className="text-sm text-creme/65">{TIPOS_MARCO[prox.tipo].nome} · {formatarData(prox.data)}</p>
          </div>
          <p className="pontos shrink-0 text-right text-[44px] leading-[.85] text-ouro" aria-label={dias === 0 ? 'hoje' : `em ${dias} dias`}>
            {dias === 0 ? 'HOJE' : String(dias).padStart(2, '0')}<span className="block text-[18px] text-creme/70">{dias === 0 ? '' : dias === 1 ? 'DIA' : 'DIAS'}</span>
          </p>
        </div>
      ) : (
        <p className="mt-1 text-sm text-creme/70">Nenhum boleto à vista. Marque impostos e vencimentos no Tempo e eles aparecem aqui.</p>
      )}
    </div>
  )
}

/** anel do teto: cada categoria de saída variável é um trecho de cor */
function Anel({ teto, variaveis }: { teto: number; variaveis: Lancamento[] }) {
  const CORES = ['#e84e1b', '#f5b819', '#14a8dc', '#ef5da0', '#95c11f', '#c99aea', '#683c11']
  const porCat = new Map<string, number>()
  for (const l of variaveis) porCat.set(l.categoria, (porCat.get(l.categoria) ?? 0) + l.valor)
  const fatias = [...porCat.entries()].sort((a, b) => b[1] - a[1])
  const total = fatias.reduce((a, [, v]) => a + v, 0)
  const R = 46, C = 2 * Math.PI * R, base = Math.max(teto, total)
  let acc = 0
  return (
    <figure className="relative shrink-0">
      <svg width="132" height="132" viewBox="0 0 120 120" role="img" aria-label={`${brl(total)} de ${brl(teto)} usados`}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="#efe8d8" strokeWidth="14" />
        {fatias.map(([cat, v], i) => {
          const len = (v / base) * C
          const el = <circle key={cat} cx="60" cy="60" r={R} fill="none" stroke={CORES[i % CORES.length]} strokeWidth="14" strokeLinecap="butt" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 60 60)" />
          acc += len
          return el
        })}
      </svg>
      <figcaption className="absolute inset-0 grid place-items-center text-center">
        <span><b className="font-display block text-[22px] leading-none">{Math.round((total / teto) * 100)}%</b><span className="text-[11px] text-marrom/60">de {brl(teto)}</span></span>
      </figcaption>
      {fatias.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-[11px]">
          {fatias.slice(0, 4).map(([cat], i) => <li key={cat} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: CORES[i % CORES.length] }} />{cat}</li>)}
        </ul>
      )}
    </figure>
  )
}

function FormTeto({ atual, onSalvar, inputRef }: { atual?: number; onSalvar: (v: number) => void; inputRef: React.RefObject<HTMLInputElement> }) {
  const [v, setV] = useState(atual ? String(atual).replace('.', ',') : '')
  const [msg, setMsg] = useState('')
  return (
    <form className="mb-3 flex flex-wrap items-end gap-3 cartao" onSubmit={(e) => { e.preventDefault(); const n = v.trim() === '' ? 0 : lerValor(v); if (Number.isNaN(n) || n < 0) return setMsg('Valor inválido. Use algo como 1500 ou 1.500,00.'); onSalvar(n) }}>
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
  const [expandido, setExpandido] = useState(false)

  // ao trocar de mês, a data sugerida acompanha
  useEffect(() => { setData(hoje().startsWith(ciclo) ? hoje() : dataNoCiclo(ciclo, 1)); setMarcoId('') }, [ciclo])

  const trocarTipo = (t: TipoLanc) => {
    setTipo(t)
    setCategoria(CATEGORIAS[t][0])
    setStatus(statusFinal(t))
  }
  const finais: StatusLanc[] = ['previsto', statusFinal(tipo)]

  const aberto = valor.trim() !== '' || expandido
  const CorT = COR_TIPO_LANC[tipo]
  return (
    <form className="cartao space-y-4" onSubmit={(e) => {
      e.preventDefault()
      const v = lerValor(valor)
      if (!(v > 0)) return setMsg('Digite o valor, como 45 ou 1.250,50.')
      if (!data) return setMsg('Escolha a data.')
      if (!categoria.trim()) return setMsg('Escolha ou escreva a categoria.')
      onSalvar({ id: novoId(), tipo, categoria: categoria.trim(), valor: v, data, status, marcoId: marcoId || undefined })
      setValor(''); setMsg(''); setExpandido(false)
      inputRef.current?.focus()
    }}>
      {/* campo rápido: tipo + valor numa linha só */}
      <div className="flex items-stretch gap-2">
        <label className="relative flex shrink-0 items-center rounded-[14px] pl-3 pr-8 text-sm font-bold" style={{ background: CorT + '2e' }}>
          <span className="sr-only">Tipo</span>
          <span className="mr-1 h-2.5 w-2.5 rounded-full" style={{ background: CorT }} aria-hidden="true" />
          <select value={tipo} onChange={(e) => trocarTipo(e.target.value as TipoLanc)} className="appearance-none bg-transparent py-3 pl-1 outline-none">
            {(Object.keys(TIPOS_LANC) as TipoLanc[]).map((t) => <option key={t} value={t}>{TIPOS_LANC[t]}</option>)}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-2.5" aria-hidden="true" />
        </label>
        <label htmlFor="l-val" className="sr-only">Valor em reais</label>
        <input id="l-val" ref={inputRef} className="campo min-w-0 flex-1 !text-[17px]" inputMode="decimal" autoComplete="off" value={valor} onFocus={() => setExpandido(true)} onChange={(e) => setValor(e.target.value)} placeholder={tipo === 'entrada' ? 'Quanto entrou?' : 'Quanto saiu?'} />
      </div>

      {aberto && (<>
      <div>
        <span className="rotulo">Categoria</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Categoria">
          {CATEGORIAS[tipo].map((c) => { const I = iconeCategoria(c); const on = categoria === c; return (
            <button type="button" key={c} role="radio" aria-checked={on} onClick={() => setCategoria(c)} className="filtro">
              <I size={15} /> {c}
            </button>
          ) })}
        </div>
        {!CATEGORIAS[tipo].includes(categoria) || categoria === 'Outros' ? (
          <input aria-label="Outra categoria" className="campo mt-2" value={categoria === 'Outros' ? '' : categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Escreva a categoria" maxLength={40} />
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor="l-data">Data</label>
          <input id="l-data" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <span className="rotulo">Status</span>
          <div className="abas grid-cols-2" role="radiogroup" aria-label="Status">
            {finais.map((st) => <button type="button" key={st} role="radio" aria-checked={status === st} onClick={() => setStatus(st)} className="aba !min-h-[44px] !text-[13px]">{st}</button>)}
          </div>
        </div>
      </div>
      {marcos.length > 0 && (
        <div>
          <label className="rotulo" htmlFor="l-marco">Ligado a um evento do Tempo (opcional)</label>
          <select id="l-marco" className="campo" value={marcoId} onChange={(e) => setMarcoId(e.target.value)}>
            <option value="">Nenhum</option>
            {marcos.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
          </select>
        </div>
      )}
      </>)}
      {msg && <p className="text-sm text-laranja" role="alert">{msg}</p>}
      {aberto && <button className="btn btn-largo" type="submit"><Plus size={16} /> Lançar</button>}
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
    <div className="cartao">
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

