import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarClock, Check, Coins, Folder, Landmark, Pause, Plane, Plus, Rocket, Trash2, X } from 'lucide-react'
import type { Area, Ciclo, Dados, Forma, Intencao, Marco, Painel as PainelId, TipoMarco } from '../types'
import { Painel, Simbolo, Titulo, Vazio } from '../components/ui'
import { corNoCiclo, linhasDoCiclo, posicaoNoCiclo } from '../lib/season'
import { resumoDoCiclo } from '../lib/finance'
import { brl, dataNoCiclo, DIAS_SEMANA, MESES, diaDe, diasNoMes, FORMAS, formatarData, hoje, novoId, parseCiclo, primeiroDiaSemana, proximaForma } from '../lib/util'

const TIPOS: Record<TipoMarco, { nome: string; Icone: typeof Rocket }> = {
  projeto: { nome: 'Projeto', Icone: Folder },
  lancamento: { nome: 'Lançamento', Icone: Rocket },
  viagem: { nome: 'Viagem', Icone: Plane },
  pausa: { nome: 'Pausa', Icone: Pause },
  imposto: { nome: 'Imposto', Icone: Landmark },
  vencimento: { nome: 'Vencimento', Icone: CalendarClock },
}
// tipos que quase sempre mexem no caixa: sugestão inicial do botão "mexe no caixa"
const MEXE_NO_CAIXA: TipoMarco[] = ['imposto', 'vencimento', 'viagem', 'lancamento']

interface Props {
  dados: Dados
  alterar: (fn: (d: Dados) => Dados) => void
  ciclo: Ciclo
  setCiclo: (c: Ciclo) => void
  intencao: Intencao
  irPara: (a: Area, painel?: PainelId) => void
}

export default function Tempo({ dados, alterar, ciclo, setCiclo, intencao, irPara }: Props) {
  const { mes } = parseCiclo(ciclo)
  const moldura = useMemo(() => linhasDoCiclo(mes, 0.5, 3, 0.45), [mes])
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [formMarco, setFormMarco] = useState(false)
  const refPrior = useRef<HTMLInputElement>(null)
  const refTituloMarco = useRef<HTMLInputElement>(null)

  // se mudar o mês, o dia selecionado deixa de valer
  useEffect(() => setSelecionado(null), [ciclo])

  // botões de ação do Educativo
  useEffect(() => {
    if (intencao.area !== 'tempo') return
    if (intencao.painel === 'nova-prioridade') setTimeout(() => refPrior.current?.focus(), 50)
    if (intencao.painel === 'novo-marco') {
      setFormMarco(true)
      setTimeout(() => refTituloMarco.current?.focus(), 80)
    }
  }, [intencao])

  const marcosDoMes = dados.marcos.filter((m) => m.data.startsWith(ciclo)).sort((a, b) => a.data.localeCompare(b.data))
  const valorPorMarco = (id: string) => dados.lancamentos.filter((l) => l.marcoId === id).reduce((a, l) => a + l.valor, 0)
  const prioridades = dados.prioridades.filter((p) => p.ciclo === ciclo)
  const hojeIso = hoje()
  const vazioTotal = dados.marcos.length === 0 && dados.prioridades.length === 0 && dados.lancamentos.length === 0 && Object.keys(dados.dias).length === 0

  const total = diasNoMes(ciclo)
  const vazios = primeiroDiaSemana(ciclo)
  const celulas: (number | null)[] = [...Array(vazios).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)]

  const ciclarTom = (dia: number) => {
    const k = dataNoCiclo(ciclo, dia)
    alterar((d) => {
      const prox = proximaForma(d.dias[k])
      const dias = { ...d.dias }
      if (prox) dias[k] = prox
      else delete dias[k]
      return { ...d, dias }
    })
  }

  return (
    <div className="space-y-8">
      {vazioTotal && <Comecar irPara={irPara} onMarco={() => { setFormMarco(true); setTimeout(() => refTituloMarco.current?.focus(), 80) }} />}

      {/* calendário do mês */}
      <section aria-labelledby="t-cal">
        <Painel cores={moldura}>
          <div className="mb-3 flex items-end justify-between gap-3">
            <Titulo className="!text-2xl" >
              <span id="t-cal">O mês</span>
            </Titulo>
            <p className="text-right text-[11px] leading-tight text-marrom/70">Toque no símbolo do dia<br />para pintar o tom dele</p>
          </div>
          <div className="grid grid-cols-7 border-l border-t border-marrom/40 text-center">
            {DIAS_SEMANA.map((d) => (
              <div key={d} className="border-b border-r border-marrom/40 py-1.5 font-display text-sm tracking-wide">{d}</div>
            ))}
            {celulas.map((dia, i) => {
              if (dia === null) return <div key={`v${i}`} className="border-b border-r border-marrom/40 bg-marrom/[.04]" />
              const k = dataNoCiclo(ciclo, dia)
              const tom = dados.dias[k]
              const marcos = dados.marcos.filter((m) => m.data === k)
              const sel = selecionado === k
              return (
                <div key={k} className={`relative min-h-[64px] border-b border-r border-marrom/40 text-left ${sel ? 'bg-ouro/25' : ''}`}>
                  <button className="absolute inset-0 w-full focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul" onClick={() => setSelecionado(sel ? null : k)} aria-label={`Dia ${dia}${marcos.length ? `, ${marcos.length} marco(s)` : ''}`} aria-pressed={sel} />
                  <span className={`absolute left-1.5 top-1 font-display text-lg leading-none ${k === hojeIso ? 'rounded-full bg-marrom px-1.5 py-0.5 text-sm text-creme' : ''}`}>{dia}</span>
                  <button className="absolute right-0 top-0 grid h-8 w-8 place-items-center focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul" onClick={() => ciclarTom(dia)} aria-label={`Tom do dia ${dia}: ${tom ? FORMAS.find((f) => f.id === tom)!.nome : 'sem tom'}. Toque para mudar`}>
                    <Simbolo forma={tom ?? 'circulo'} cheio={!!tom} tam={14} />
                  </button>
                  {marcos.length > 0 && (
                    <div className="absolute bottom-1 left-1.5 right-1 flex flex-wrap gap-0.5">
                      {marcos.slice(0, 4).map((m) => (
                        <span key={m.id} className={`h-1.5 w-1.5 rounded-full ${m.impactaCaixa ? 'bg-laranja' : 'bg-marrom'}`} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-marrom/80">
            {FORMAS.map((f) => (
              <span key={f.id} className="inline-flex items-center gap-1"><Simbolo forma={f.id} tam={12} /> {f.nome}</span>
            ))}
            <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-marrom" /> marco</span>
            <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-laranja" /> marco que mexe no caixa</span>
          </div>
          {selecionado && (
            <DiaSelecionado
              dia={selecionado}
              marcos={dados.marcos.filter((m) => m.data === selecionado)}
              tom={dados.dias[selecionado]}
              onTom={(f) => alterar((d) => { const dias = { ...d.dias }; if (f) dias[selecionado] = f; else delete dias[selecionado]; return { ...d, dias } })}
              onNovoMarco={() => { setFormMarco(true); setTimeout(() => refTituloMarco.current?.focus(), 80) }}
            />
          )}
        </Painel>
      </section>

      {/* prioridades do ciclo */}
      <section aria-labelledby="t-prior">
        <div className="mb-3 flex items-end justify-between">
          <Titulo><span id="t-prior">Prioridades do ciclo</span></Titulo>
          <span className="text-sm font-semibold">{prioridades.length}/3</span>
        </div>
        <ul className="space-y-2">
          {prioridades.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-lg bg-white/60 px-3 py-2">
              <button className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${p.feito ? 'border-oliva bg-oliva text-white' : 'border-marrom/40'} focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul`} aria-pressed={p.feito} aria-label={p.feito ? 'Marcar como não feita' : 'Marcar como feita'} onClick={() => alterar((d) => ({ ...d, prioridades: d.prioridades.map((x) => (x.id === p.id ? { ...x, feito: !x.feito } : x)) }))}>
                {p.feito && <Check size={16} />}
              </button>
              <span className={`flex-1 text-[15px] ${p.feito ? 'line-through opacity-60' : ''}`}>{p.texto}</span>
              <button className="shrink-0" aria-label={`Prioridade: ${FORMAS.find((f) => f.id === p.forma)!.nome}. Toque para mudar`} onClick={() => alterar((d) => ({ ...d, prioridades: d.prioridades.map((x) => (x.id === p.id ? { ...x, forma: proximaForma(x.forma) ?? 'circulo' } : x)) }))}>
                <Simbolo forma={p.forma} tam={20} />
              </button>
              <button className="btn-mini !px-2" aria-label="Apagar prioridade" onClick={() => alterar((d) => ({ ...d, prioridades: d.prioridades.filter((x) => x.id !== p.id) }))}>
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
        {prioridades.length < 3 ? (
          <NovaPrioridade inputRef={refPrior} onAdd={(texto, forma) => alterar((d) => ({ ...d, prioridades: [...d.prioridades, { id: novoId(), ciclo, texto, forma, feito: false }] }))} restante={3 - prioridades.length} />
        ) : (
          <p className="mt-2 text-xs text-marrom/70">Três já é o limite do ciclo. Para entrar outra, uma tem que sair ou ser concluída e apagada.</p>
        )}
      </section>

      {/* marcos */}
      <section aria-labelledby="t-marcos">
        <div className="mb-3 flex items-end justify-between gap-3">
          <Titulo><span id="t-marcos">Marcos</span></Titulo>
          <button className="btn-claro" onClick={() => { setFormMarco((v) => !v); setTimeout(() => refTituloMarco.current?.focus(), 80) }} aria-expanded={formMarco}>
            {formMarco ? <X size={16} /> : <Plus size={16} />} {formMarco ? 'Fechar' : 'Novo marco'}
          </button>
        </div>
        {formMarco && <FormMarco inputRef={refTituloMarco} ciclo={ciclo} dataInicial={selecionado} onSalvar={(m) => { alterar((d) => ({ ...d, marcos: [...d.marcos, m] })); setFormMarco(false) }} />}
        {marcosDoMes.length === 0 ? (
          <Vazio>Nada marcado neste ciclo. Projeto, lançamento, viagem, pausa, imposto ou vencimento: o que tem data e pesa no mês entra aqui.</Vazio>
        ) : (
          <ul className="divide-y divide-marrom/15 rounded-lg bg-white/60">
            {marcosDoMes.map((m) => {
              const { Icone, nome } = TIPOS[m.tipo]
              const v = valorPorMarco(m.id)
              return (
                <li key={m.id} className="flex items-center gap-3 px-3 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-creme" style={{ background: linhasDoCiclo(mes, 0.5, 1)[0] }}><Icone size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{m.titulo}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-marrom/70">
                      <span>{formatarData(m.data)} · {nome}</span>
                      {m.impactaCaixa && (
                        <span className="inline-flex items-center gap-1 text-laranja"><Coins size={12} /> mexe no caixa{v > 0 ? ` · ${brl(v)} ligados` : ''}</span>
                      )}
                    </p>
                  </div>
                  <button className="btn-mini !px-2" aria-label={`Apagar marco ${m.titulo}`} onClick={() => alterar((d) => ({ ...d, marcos: d.marcos.filter((x) => x.id !== m.id), lancamentos: d.lancamentos.map((l) => (l.marcoId === m.id ? { ...l, marcoId: undefined } : l)) }))}>
                    <Trash2 size={15} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* o ano em doze linhas */}
      <section aria-labelledby="t-ano">
        <Titulo className="mb-3"><span id="t-ano">O ano</span></Titulo>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 12 }, (_, m) => {
            const c = `${parseCiclo(ciclo).ano}-${String(m + 1).padStart(2, '0')}`
            const nM = dados.marcos.filter((x) => x.data.startsWith(c)).length
            const nC = Object.entries(dados.dias).filter(([k, f]) => k.startsWith(c) && f === 'circulo').length
            const lanc = dados.lancamentos.filter((l) => l.data.startsWith(c))
            const saldo = resumoDoCiclo(lanc).saldoLivre
            const atual = c === ciclo
            return (
              <button key={c} onClick={() => { setCiclo(c); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-current={atual ? 'date' : undefined} className={`overflow-hidden rounded-lg bg-white/70 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul ${atual ? 'ring-2 ring-marrom' : ''}`}>
                <span className="block h-3" style={{ background: corNoCiclo(posicaoNoCiclo(m)) }} />
                <span className="block p-3">
                  <span className="font-display text-xl uppercase leading-none">{MESES[m].slice(0, 3)}</span>
                  <span className="mt-1 block text-[11px] leading-snug text-marrom/75">
                    {nM} {nM === 1 ? 'marco' : 'marcos'} · {nC} {nC === 1 ? 'círculo' : 'círculos'}
                    {lanc.length > 0 && <><br />saldo {brl(saldo)}</>}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function DiaSelecionado({ dia, marcos, tom, onTom, onNovoMarco }: { dia: string; marcos: Marco[]; tom?: Forma; onTom: (f?: Forma) => void; onNovoMarco: () => void }) {
  return (
    <div className="mt-4 rounded-lg border-2 border-marrom/30 bg-white/60 p-3">
      <p className="mb-2 text-sm font-semibold">Dia {diaDe(dia)}</p>
      <div className="flex flex-wrap items-center gap-2">
        {FORMAS.map((f) => (
          <button key={f.id} onClick={() => onTom(tom === f.id ? undefined : f.id)} aria-pressed={tom === f.id} className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border-2 px-3 text-xs font-semibold ${tom === f.id ? 'border-marrom bg-marrom/10' : 'border-marrom/25'} focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-azul`}>
            <Simbolo forma={f.id} tam={14} /> {f.nome}
          </button>
        ))}
        <button className="btn-mini" onClick={onNovoMarco}><Plus size={14} /> marco neste dia</button>
      </div>
      {marcos.length > 0 && <ul className="mt-2 text-sm">{marcos.map((m) => <li key={m.id}>· {m.titulo}</li>)}</ul>}
    </div>
  )
}

function NovaPrioridade({ onAdd, restante, inputRef }: { onAdd: (texto: string, forma: Forma) => void; restante: number; inputRef: React.RefObject<HTMLInputElement> }) {
  const [texto, setTexto] = useState('')
  const [forma, setForma] = useState<Forma>('circulo')
  return (
    <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); const t = texto.trim(); if (!t) return; onAdd(t, forma); setTexto('') }}>
      <label className="sr-only" htmlFor="nova-prior">Nova prioridade</label>
      <input id="nova-prior" ref={inputRef} className="campo min-w-0 flex-1" placeholder={`O que pesa mais neste ciclo? (cabem mais ${restante})`} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={90} />
      <button type="button" className="grid h-11 w-11 place-items-center rounded-full border-2 border-marrom/30" aria-label={`Tom: ${FORMAS.find((f) => f.id === forma)!.nome}. Toque para mudar`} onClick={() => setForma(proximaForma(forma) ?? 'circulo')}>
        <Simbolo forma={forma} tam={20} />
      </button>
      <button className="btn" type="submit"><Plus size={16} /> Adicionar</button>
    </form>
  )
}

function FormMarco({ ciclo, dataInicial, onSalvar, inputRef }: { ciclo: Ciclo; dataInicial: string | null; onSalvar: (m: Marco) => void; inputRef: React.RefObject<HTMLInputElement> }) {
  const [titulo, setTitulo] = useState('')
  const [data, setData] = useState(dataInicial && dataInicial.startsWith(ciclo) ? dataInicial : dataNoCiclo(ciclo, 1))
  const [tipo, setTipo] = useState<TipoMarco>('projeto')
  const [caixa, setCaixa] = useState(false)
  const [msg, setMsg] = useState('')

  return (
    <form className="mb-4 space-y-3 rounded-lg border-2 border-marrom/30 bg-white/60 p-4" onSubmit={(e) => {
      e.preventDefault()
      if (!titulo.trim()) return setMsg('Dê um nome ao marco.')
      if (!data) return setMsg('Escolha a data.')
      onSalvar({ id: novoId(), titulo: titulo.trim(), data, tipo, impactaCaixa: caixa })
    }}>
      <div>
        <label className="rotulo" htmlFor="m-tit">O que é</label>
        <input id="m-tit" ref={inputRef} className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="ex.: entrega do projeto, DAS do MEI, viagem" maxLength={80} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="rotulo" htmlFor="m-data">Data</label>
          <input id="m-data" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="m-tipo">Tipo</label>
          <select id="m-tipo" className="campo" value={tipo} onChange={(e) => { const t = e.target.value as TipoMarco; setTipo(t); setCaixa(MEXE_NO_CAIXA.includes(t)) }}>
            {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-laranja" checked={caixa} onChange={(e) => setCaixa(e.target.checked)} />
        Esse marco mexe no caixa (entra ou sai dinheiro por causa dele)
      </label>
      <p className="min-h-[1.1em] text-sm text-laranja" role="alert">{msg}</p>
      <button className="btn" type="submit">Salvar marco</button>
    </form>
  )
}


function Comecar({ irPara, onMarco }: { irPara: (a: Area, painel?: PainelId) => void; onMarco: () => void }) {
  const passos = [
    { n: '1', t: 'Marque o que já tem data', d: 'Entrega, vencimento, viagem. Só o que tem dia certo.', b: 'Novo marco', f: onMarco },
    { n: '2', t: 'Escolha até três prioridades', d: 'O que mais pesa neste ciclo, com um tom.', b: 'Prioridades', f: () => irPara('tempo', 'nova-prioridade') },
    { n: '3', t: 'Lance o que entrou e saiu', d: 'Sem perfeição: o saldo livre aparece sozinho.', b: 'Ir ao Caixa', f: () => irPara('caixa', 'novo-lancamento') },
  ]
  return (
    <section aria-labelledby="t-comecar" className="rounded-lg bg-ouro/25 p-4">
      <h2 id="t-comecar" className="titulo mb-3 text-2xl">Comece por aqui</h2>
      <ol className="space-y-3">
        {passos.map((p) => (
          <li key={p.n} className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-marrom font-display text-lg text-creme">{p.n}</span>
            <span className="min-w-0 flex-1 text-sm"><b className="block">{p.t}</b>{p.d}</span>
            <button className="btn-claro shrink-0 !px-3" onClick={p.f}>{p.b}</button>
          </li>
        ))}
      </ol>
    </section>
  )
}
