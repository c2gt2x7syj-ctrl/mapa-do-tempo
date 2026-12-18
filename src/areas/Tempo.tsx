import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Coins, Lightbulb, Plus, Target, Trash2, Wallet, X } from 'lucide-react'
import type { Area, Ciclo, Dados, Forma, Intencao, Marco, Painel as PainelId, TipoMarco } from '../types'
import { Painel, Simbolo, Titulo, Vazio } from '../components/ui'
import { corNoCiclo, linhasDoCiclo, posicaoNoCiclo } from '../lib/season'
import { resumoDoCiclo } from '../lib/finance'
import { TIPOS_MARCO, tintaSobre } from '../lib/catalogo'
import { brl, dataNoCiclo, DIAS_SEMANA, diaDe, diasNoMes, FORMAS, hoje, iso, MESES, novoId, parseCiclo, primeiroDiaSemana, proximaForma } from '../lib/util'

const MEXE_NO_CAIXA: TipoMarco[] = ['imposto', 'vencimento', 'viagem', 'lancamento']
const DIA_LONGO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

interface Props {
  dados: Dados
  alterar: (fn: (d: Dados) => Dados) => void
  ciclo: Ciclo
  setCiclo: (c: Ciclo) => void
  intencao: Intencao
  irPara: (a: Area, painel?: PainelId) => void
}

const dataDe = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d) }
const diasAte = (s: string) => Math.round((dataDe(s).getTime() - dataDe(hoje()).getTime()) / 86400000)

export default function Tempo({ dados, alterar, ciclo, setCiclo, intencao, irPara }: Props) {
  const { ano, mes } = parseCiclo(ciclo)
  const moldura = useMemo(() => linhasDoCiclo(mes, 0.5, 3, 0.45), [mes])
  const hojeIso = hoje()
  const [selecionado, setSelecionado] = useState<string>(hojeIso.startsWith(ciclo) ? hojeIso : dataNoCiclo(ciclo, 1))
  const [vista, setVista] = useState<'grade' | 'lista'>('grade')
  const [formMarco, setFormMarco] = useState(false)
  const refPrior = useRef<HTMLInputElement>(null)
  const refTituloMarco = useRef<HTMLInputElement>(null)
  const refIdeia = useRef<HTMLTextAreaElement>(null)

  useEffect(() => setSelecionado(hojeIso.startsWith(ciclo) ? hojeIso : dataNoCiclo(ciclo, 1)), [ciclo, hojeIso])

  const abrirMarco = () => { setFormMarco(true); setTimeout(() => { refTituloMarco.current?.focus(); refTituloMarco.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 80) }
  const focarPrior = () => setTimeout(() => { refPrior.current?.focus(); refPrior.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 60)
  const focarIdeia = () => setTimeout(() => { refIdeia.current?.focus(); refIdeia.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 60)

  useEffect(() => {
    if (intencao.area !== 'tempo') return
    if (intencao.painel === 'nova-prioridade') focarPrior()
    if (intencao.painel === 'novo-marco') abrirMarco()
    if (intencao.painel === 'nova-ideia') focarIdeia()
  }, [intencao])

  const marcosDoMes = dados.marcos.filter((m) => m.data.startsWith(ciclo)).sort((a, b) => a.data.localeCompare(b.data))
  const prioridades = dados.prioridades.filter((p) => p.ciclo === ciclo)
  const vazioTotal = dados.marcos.length === 0 && dados.prioridades.length === 0 && dados.lancamentos.length === 0 && Object.keys(dados.dias).length === 0
  const proximoCaixa = [...dados.marcos].filter((m) => m.impactaCaixa && !m.feito && m.data >= hojeIso).sort((a, b) => a.data.localeCompare(b.data))[0]

  const definirTom = (k: string, f?: Forma) => alterar((d) => { const dias = { ...d.dias }; if (f) dias[k] = f; else delete dias[k]; return { ...d, dias } })
  const alternarFeito = (id: string) => alterar((d) => ({ ...d, marcos: d.marcos.map((m) => (m.id === id ? { ...m, feito: !m.feito } : m)) }))
  const apagarMarco = (id: string) => alterar((d) => ({ ...d, marcos: d.marcos.filter((x) => x.id !== id), lancamentos: d.lancamentos.map((l) => (l.marcoId === id ? { ...l, marcoId: undefined } : l)) }))

  return (
    <div className="space-y-9">
      <Hoje
        ciclo={ciclo} selecionado={selecionado} setSelecionado={setSelecionado} dados={dados}
        proximoCaixa={proximoCaixa}
        atalhos={[
          { nome: 'Novo gasto', Icone: Wallet, f: () => irPara('caixa', 'novo-lancamento') },
          { nome: 'Novo marco', Icone: Plus, f: abrirMarco },
          { nome: 'Prioridade', Icone: Target, f: focarPrior },
          { nome: 'Ideia', Icone: Lightbulb, f: focarIdeia },
        ]}
        onLancar={() => irPara('caixa', 'novo-lancamento')}
      />

      {vazioTotal && <Comecar onMarco={abrirMarco} onPrior={focarPrior} onCaixa={() => irPara('caixa', 'novo-lancamento')} />}

      <section aria-labelledby="t-cal">
        <div className="mb-3 flex items-end justify-between gap-3">
          <Titulo><span id="t-cal">O mês</span></Titulo>
          <div className="abas w-44 grid-cols-2" role="radiogroup" aria-label="Como ver o mês">
            <button role="radio" aria-checked={vista === 'grade'} className="aba" onClick={() => setVista('grade')}>Grade</button>
            <button role="radio" aria-checked={vista === 'lista'} className="aba" onClick={() => setVista('lista')}>Lista</button>
          </div>
        </div>
        {vista === 'grade' ? (
          <Painel cores={moldura}>
            <Grade ciclo={ciclo} dados={dados} selecionado={selecionado} setSelecionado={setSelecionado} onTom={(k) => definirTom(k, proximaForma(dados.dias[k]))} />
            <Legenda />
            <DiaSelecionado dia={selecionado} marcos={dados.marcos.filter((m) => m.data === selecionado)} tom={dados.dias[selecionado]} onTom={(f) => definirTom(selecionado, f)} onNovoMarco={abrirMarco} onFeito={alternarFeito} />
          </Painel>
        ) : (
          <ListaDoMes ciclo={ciclo} dados={dados} onFeito={alternarFeito} onNovo={abrirMarco} />
        )}
      </section>

      <section aria-labelledby="t-prior">
        <div className="mb-3 flex items-end justify-between">
          <Titulo><span id="t-prior">Prioridades do ciclo</span></Titulo>
          <span className="mono rounded-full bg-pessego px-3 py-1 text-xs">{prioridades.length}/3</span>
        </div>
        <ol className="relative space-y-3 pl-9">
          {prioridades.length > 0 && <span className="absolute bottom-6 left-[13px] top-6 border-l-2 border-dotted border-marrom/25" aria-hidden="true" />}
          {prioridades.map((p) => (
            <li key={p.id} className="relative">
              <button className={`absolute -left-9 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border-2 ${p.feito ? 'border-laranja bg-laranja text-white' : 'border-marrom/30 bg-creme'}`} aria-pressed={p.feito} aria-label={p.feito ? `Desmarcar ${p.texto}` : `Concluir ${p.texto}`} onClick={() => alterar((d) => ({ ...d, prioridades: d.prioridades.map((x) => (x.id === p.id ? { ...x, feito: !x.feito } : x)) }))}>
                {p.feito && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="cartao flex items-center gap-3 !px-3 !py-3">
                <button className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style={{ background: FORMAS.find((f) => f.id === p.forma)!.cor + '33' }} aria-label={`Tom: ${FORMAS.find((f) => f.id === p.forma)!.nome}. Toque para mudar`} onClick={() => alterar((d) => ({ ...d, prioridades: d.prioridades.map((x) => (x.id === p.id ? { ...x, forma: proximaForma(x.forma) ?? 'circulo' } : x)) }))}>
                  <Simbolo forma={p.forma} tam={18} />
                </button>
                <span className="min-w-0 flex-1">
                  <span className={`block font-semibold leading-snug ${p.feito ? 'line-through opacity-50' : ''}`}>{p.texto}</span>
                  <span className="mono text-[11px] text-marrom/60">{FORMAS.find((f) => f.id === p.forma)!.nome}</span>
                </span>
                <button className="btn-mini !px-2" aria-label="Apagar prioridade" onClick={() => alterar((d) => ({ ...d, prioridades: d.prioridades.filter((x) => x.id !== p.id) }))}><Trash2 size={15} /></button>
              </div>
            </li>
          ))}
        </ol>
        {prioridades.length < 3 ? (
          <NovaPrioridade inputRef={refPrior} restante={3 - prioridades.length} onAdd={(texto, forma) => alterar((d) => ({ ...d, prioridades: [...d.prioridades, { id: novoId(), ciclo, texto, forma, feito: false }] }))} />
        ) : (
          <p className="mt-2 text-sm text-marrom/70">Três é o limite do ciclo. Para entrar outra, uma precisa sair.</p>
        )}
      </section>

      <section aria-labelledby="t-marcos">
        <div className="mb-3 flex items-end justify-between gap-3">
          <Titulo><span id="t-marcos">Marcos</span></Titulo>
          <button className="btn-claro" onClick={() => (formMarco ? setFormMarco(false) : abrirMarco())} aria-expanded={formMarco}>
            {formMarco ? <X size={16} /> : <Plus size={16} />} {formMarco ? 'Fechar' : 'Novo marco'}
          </button>
        </div>
        {formMarco && <FormMarco inputRef={refTituloMarco} ciclo={ciclo} dataInicial={selecionado} onSalvar={(m) => { alterar((d) => ({ ...d, marcos: [...d.marcos, m] })); setFormMarco(false) }} />}
        {marcosDoMes.length === 0 ? (
          !formMarco && <Vazio>Nada marcado neste ciclo. Projeto, lançamento, viagem, pausa, imposto ou vencimento: o que tem data e pesa no mês entra aqui.</Vazio>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {marcosDoMes.map((m) => {
              const t = TIPOS_MARCO[m.tipo]
              const v = dados.lancamentos.filter((l) => l.marcoId === m.id).reduce((a, l) => a + l.valor, 0)
              return (
                <article key={m.id} className={`relative flex min-h-[150px] flex-col rounded-[22px] p-4 ${m.feito ? 'opacity-55' : ''}`} style={{ background: t.cor, color: t.tinta }}>
                  <span className="mono mb-2 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px]" style={{ background: 'rgb(255 255 255 / .28)' }}><t.Icone size={12} /> {t.nome}</span>
                  <h3 className={`pr-8 text-[19px] font-bold leading-tight ${m.feito ? 'line-through' : ''}`}>{m.titulo}</h3>
                  <p className="mt-1 text-sm opacity-85">{diaDe(m.data)} de {MESES[Number(m.data.slice(5, 7)) - 1]}</p>
                  {m.impactaCaixa && <p className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold"><Coins size={13} /> mexe no caixa{v > 0 ? ` · ${brl(v)}` : ''}</p>}
                  <div className="absolute right-1.5 top-1.5 flex flex-col">
                    <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10" aria-pressed={!!m.feito} aria-label={m.feito ? `Reabrir ${m.titulo}` : `Concluir ${m.titulo}`} onClick={() => alternarFeito(m.id)}><Check size={16} /></button>
                    <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10" aria-label={`Apagar ${m.titulo}`} onClick={() => apagarMarco(m.id)}><Trash2 size={15} /></button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <Ideias dados={dados} alterar={alterar} refIdeia={refIdeia} />

      <section aria-labelledby="t-ano">
        <Titulo className="mb-3"><span id="t-ano">O ano</span></Titulo>
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 12 }, (_, m) => {
            const c = `${ano}-${String(m + 1).padStart(2, '0')}`
            const cor = corNoCiclo(posicaoNoCiclo(m))
            const tinta = tintaSobre(cor)
            const lanc = dados.lancamentos.filter((l) => l.data.startsWith(c))
            const marcados = new Set(dados.marcos.filter((x) => x.data.startsWith(c)).map((x) => diaDe(x.data)))
            return (
              <button key={c} onClick={() => { setCiclo(c); window.scrollTo({ top: 0, behavior: 'smooth' }) }} aria-current={c === ciclo ? 'date' : undefined} aria-label={`${MESES[m]}: ${marcados.size} dias com marco`} className={`rounded-[20px] p-3 text-left transition active:scale-[.98] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${c === ciclo ? 'ring-[3px] ring-marrom ring-offset-2 ring-offset-creme' : ''}`} style={{ background: cor, color: tinta }}>
                <span className="mb-1 block text-center text-[15px] font-bold capitalize">{MESES[m]}</span>
                <MiniMes ciclo={c} marcados={marcados} hojeIso={hojeIso} />
                {lanc.length > 0 && <span className="mono mt-1 block text-center text-[10px] opacity-85">saldo {brl(resumoDoCiclo(lanc).saldoLivre)}</span>}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Hoje({ ciclo, selecionado, setSelecionado, dados, proximoCaixa, atalhos, onLancar }: {
  ciclo: Ciclo; selecionado: string; setSelecionado: (s: string) => void; dados: Dados; proximoCaixa?: Marco
  atalhos: { nome: string; Icone: typeof Wallet; f: () => void }[]; onLancar: () => void
}) {
  const agora = new Date()
  const h = agora.getHours()
  const saudacao = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
  const base = dataDe(selecionado)
  const semana = Array.from({ length: 7 }, (_, i) => { const d = new Date(base); d.setDate(base.getDate() - base.getDay() + i); return iso(d) })
  const dias = proximoCaixa ? diasAte(proximoCaixa.data) : 0
  const T = proximoCaixa ? TIPOS_MARCO[proximoCaixa.tipo] : null
  return (
    <section aria-labelledby="t-hoje" className="space-y-5">
      <div>
        <h2 id="t-hoje" className="text-[30px] font-extrabold leading-tight tracking-tight">{saudacao}.</h2>
        <p className="text-[15px] text-marrom/75">{DIA_LONGO[agora.getDay()]}, {agora.getDate()} de {MESES[agora.getMonth()]}</p>
      </div>

      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Semana">
        {semana.map((k) => {
          const sel = k === selecionado
          const fora = !k.startsWith(ciclo)
          const tem = dados.marcos.some((m) => m.data === k)
          const tom = dados.dias[k]
          return (
            <button key={k} disabled={fora} onClick={() => setSelecionado(k)} aria-pressed={sel} aria-label={`${DIA_LONGO[dataDe(k).getDay()]} ${diaDe(k)}${tem ? ', com marco' : ''}`}
              className={`flex flex-col items-center gap-1 rounded-full py-2.5 transition disabled:opacity-30 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${sel ? 'bg-marrom text-creme' : 'border-[1.5px] border-marrom/15 bg-white'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${tem ? (sel ? 'bg-ouro' : 'bg-laranja') : 'bg-transparent'}`} />
              <span className={`text-[11px] ${sel ? 'text-creme/80' : 'text-marrom/55'}`}>{DIAS_SEMANA[dataDe(k).getDay()].toLowerCase()}</span>
              <span className="text-[17px] font-bold leading-none">{diaDe(k)}</span>
              <span className="grid h-3.5 place-items-center">{tom && <Simbolo forma={tom} tam={11} />}</span>
            </button>
          )
        })}
      </div>

      {proximoCaixa && T && (
        <div className="flex items-center gap-4 rounded-[22px] bg-[#fbd3b8] p-4">
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-bold leading-snug">{dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : `Em ${dias} dias`}: {proximoCaixa.titulo}</p>
            <p className="mt-0.5 text-sm text-marrom/75">É um marco que mexe no caixa. Já está lançado?</p>
            <button className="btn mt-3 !min-h-[42px] !rounded-full !px-5 text-sm" onClick={onLancar}>Lançar no caixa</button>
          </div>
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-white" style={{ background: T.cor }}><T.Icone size={28} /></span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {atalhos.map(({ nome, Icone, f }) => (
          <button key={nome} onClick={f} className="group flex flex-col items-center gap-1.5 focus-visible:outline-none">
            <span className="grid h-14 w-full place-items-center rounded-[18px] bg-white shadow-[0_6px_18px_-12px_rgb(104_60_17/.5)] group-focus-visible:shadow-[var(--ocp-foco)]"><Icone size={22} /></span>
            <span className="text-[12px] font-semibold">{nome}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Grade({ ciclo, dados, selecionado, setSelecionado, onTom }: { ciclo: Ciclo; dados: Dados; selecionado: string; setSelecionado: (s: string) => void; onTom: (k: string) => void }) {
  const hojeIso = hoje()
  const celulas: (number | null)[] = [...Array(primeiroDiaSemana(ciclo)).fill(null), ...Array.from({ length: diasNoMes(ciclo) }, (_, i) => i + 1)]
  return (
    <div className="grid grid-cols-7 gap-y-1 text-center">
      {DIAS_SEMANA.map((d) => <div key={d} className="mono pb-1 text-[10px] text-marrom/55">{d}</div>)}
      {celulas.map((dia, i) => {
        if (dia === null) return <div key={`v${i}`} />
        const k = dataNoCiclo(ciclo, dia)
        const tom = dados.dias[k]
        const marcos = dados.marcos.filter((m) => m.data === k)
        const sel = selecionado === k
        const M = marcos[0] ? TIPOS_MARCO[marcos[0].tipo] : null
        return (
          <div key={k} className="relative flex h-[58px] flex-col items-center">
            <button onClick={() => setSelecionado(k)} aria-pressed={sel} aria-label={`Dia ${dia}${marcos.length ? `, ${marcos.length} marco(s)` : ''}`}
              className={`grid h-9 w-9 place-items-center rounded-full text-[15px] font-semibold transition focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${sel ? 'bg-marrom text-creme' : k === hojeIso ? 'ring-2 ring-marrom' : ''}`}
              style={M && !sel ? { background: M.cor + '40' } : undefined}>
              {dia}
            </button>
            <span className="mt-0.5 flex h-[18px] items-center gap-0.5">
              {M && <M.Icone size={11} style={{ color: M.cor }} aria-hidden="true" />}
              <button onClick={() => onTom(k)} className="grid h-[18px] w-[18px] place-items-center" aria-label={`Tom do dia ${dia}: ${tom ? FORMAS.find((f) => f.id === tom)!.nome : 'sem tom'}. Toque para mudar`}>
                <Simbolo forma={tom ?? 'circulo'} cheio={!!tom} tam={10} />
              </button>
            </span>
          </div>
        )
      })}
    </div>
  )
}

function Legenda() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-marrom/10 pt-3 text-[11px] text-marrom/75">
      {FORMAS.map((f) => <span key={f.id} className="inline-flex items-center gap-1"><Simbolo forma={f.id} tam={11} /> {f.nome}</span>)}
      <span className="text-marrom/50">· toque no símbolo para pintar o dia</span>
    </div>
  )
}

function ListaDoMes({ ciclo, dados, onFeito, onNovo }: { ciclo: Ciclo; dados: Dados; onFeito: (id: string) => void; onNovo: () => void }) {
  const { mes } = parseCiclo(ciclo)
  const hojeIso = hoje()
  const dias = Array.from({ length: diasNoMes(ciclo) }, (_, i) => dataNoCiclo(ciclo, i + 1)).filter((k) => dados.marcos.some((m) => m.data === k) || dados.dias[k])
  if (dias.length === 0) return <Vazio>Nenhum dia com marco ou tom neste mês. <button className="link" onClick={onNovo}>Marcar o primeiro</button></Vazio>
  return (
    <div className="cartao space-y-6">
      {dias.map((k) => {
        const cor = k === hojeIso ? '#e84e1b' : corNoCiclo(posicaoNoCiclo(mes, diaDe(k) / diasNoMes(ciclo)))
        const tom = dados.dias[k]
        return (
          <div key={k}>
            <div className="flex items-baseline justify-between border-b-2 pb-1.5" style={{ borderColor: cor }}>
              <span className="text-[19px] font-extrabold" style={{ color: k === hojeIso ? cor : undefined }}>{diaDe(k)} {MESES[mes].slice(0, 3)}</span>
              <span className="inline-flex items-center gap-1.5 text-sm text-marrom/55">{tom && <Simbolo forma={tom} tam={12} />}{DIA_LONGO[dataDe(k).getDay()]}</span>
            </div>
            <ul>
              {dados.marcos.filter((m) => m.data === k).map((m) => {
                const t = TIPOS_MARCO[m.tipo]
                return (
                  <li key={m.id} className="flex items-center justify-between gap-3 border-b border-marrom/10 py-2.5">
                    <span className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[14px] font-semibold ${m.feito ? 'line-through opacity-50' : ''}`} style={{ background: t.cor, color: t.tinta }}>
                      <t.Icone size={14} className="shrink-0" /> <span className="truncate">{m.titulo}</span>
                    </span>
                    <button onClick={() => onFeito(m.id)} aria-pressed={!!m.feito} aria-label={m.feito ? `Reabrir ${m.titulo}` : `Concluir ${m.titulo}`} className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${m.feito ? 'border-marrom/40 bg-marrom/40 text-white' : 'border-marrom'}`}>
                      <Check size={14} strokeWidth={3} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

function MiniMes({ ciclo, marcados, hojeIso }: { ciclo: Ciclo; marcados: Set<number>; hojeIso: string }) {
  const cel: (number | null)[] = [...Array(primeiroDiaSemana(ciclo)).fill(null), ...Array.from({ length: diasNoMes(ciclo) }, (_, i) => i + 1)]
  return (
    <span className="grid grid-cols-7 gap-y-0.5 text-center text-[9px] font-semibold leading-[15px]" aria-hidden="true">
      {DIAS_SEMANA.map((d) => <span key={d} className="opacity-60">{d[0]}</span>)}
      {cel.map((d, i) => d === null ? <span key={i} /> : (
        <span key={i} className={`mx-auto grid h-[15px] w-[15px] place-items-center rounded-full ${dataNoCiclo(ciclo, d) === hojeIso ? 'bg-[#fff8ea] text-marrom' : marcados.has(d) ? 'ring-1 ring-current' : ''}`}>{d}</span>
      ))}
    </span>
  )
}

function Ideias({ dados, alterar, refIdeia }: { dados: Dados; alterar: (fn: (d: Dados) => Dados) => void; refIdeia: React.RefObject<HTMLTextAreaElement> }) {
  const [texto, setTexto] = useState('')
  const ideias = [...dados.ideias].sort((a, b) => b.criado.localeCompare(a.criado))
  const salvar = () => { const t = texto.trim(); if (!t) return; alterar((d) => ({ ...d, ideias: [...d.ideias, { id: novoId(), texto: t, criado: new Date().toISOString() }] })); setTexto('') }
  const p2 = (n: number) => String(n).padStart(2, '0')
  const quando = (s: string) => { const d = new Date(s); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)} · ${p2(d.getHours())}:${p2(d.getMinutes())}` }
  return (
    <section aria-labelledby="t-ideias">
      <Titulo className="mb-3"><span id="t-ideias">Espaço de ideias</span></Titulo>
      <div className="cartao">
        <form className="flex items-end gap-2 rounded-[18px] bg-pessego/60 p-2" onSubmit={(e) => { e.preventDefault(); salvar() }}>
          <label htmlFor="nova-ideia" className="sr-only">Nova ideia</label>
          <textarea id="nova-ideia" ref={refIdeia} rows={1} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); salvar() } }} placeholder="Anotar uma ideia…" maxLength={400} className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[16px] outline-none placeholder:text-marrom/40" />
          <button type="submit" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-marrom text-creme disabled:opacity-30" disabled={!texto.trim()} aria-label="Salvar ideia"><ArrowRight size={18} /></button>
        </form>
        {ideias.length === 0 ? (
          <p className="px-1 pt-4 text-sm text-marrom/65">Tire da cabeça sem decidir nada agora. Depois, o que tiver data vira marco.</p>
        ) : (
          <ol className="relative mt-4 space-y-4 pl-2">
            <span className="absolute bottom-2 left-[30px] top-2 border-l border-dashed border-marrom/25" aria-hidden="true" />
            {ideias.map((i) => (
              <li key={i.id} className="relative">
                <span className="mono relative z-10 inline-block rounded-full border border-dashed border-marrom/30 bg-white px-2 py-0.5 text-[10px] text-marrom/60">{quando(i.criado)}</span>
                <div className="flex items-start gap-2 pl-10 pt-1.5">
                  <p className="flex-1 whitespace-pre-wrap text-[15px] leading-relaxed">{i.texto}</p>
                  <button className="btn-mini !min-h-[32px] !px-2" aria-label="Apagar ideia" onClick={() => alterar((d) => ({ ...d, ideias: d.ideias.filter((x) => x.id !== i.id) }))}><Trash2 size={14} /></button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

function DiaSelecionado({ dia, marcos, tom, onTom, onNovoMarco, onFeito }: { dia: string; marcos: Marco[]; tom?: Forma; onTom: (f?: Forma) => void; onNovoMarco: () => void; onFeito: (id: string) => void }) {
  return (
    <div className="mt-4 rounded-[18px] bg-pessego/60 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[15px] font-bold">{diaDe(dia)} de {MESES[Number(dia.slice(5, 7)) - 1]} · {DIA_LONGO[dataDe(dia).getDay()]}</p>
        <button className="btn-mini" onClick={onNovoMarco}><Plus size={14} /> marco</button>
      </div>
      <div className="abas grid-cols-3 !bg-white/70" role="radiogroup" aria-label="Tom do dia">
        {FORMAS.map((f) => (
          <button key={f.id} role="radio" aria-checked={tom === f.id} onClick={() => onTom(tom === f.id ? undefined : f.id)} className="aba flex flex-col items-center justify-center gap-1 !py-1.5 !text-[11px] leading-tight">
            <Simbolo forma={f.id} tam={13} /> <span className="whitespace-nowrap">{f.nome}</span>
          </button>
        ))}
      </div>
      {marcos.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {marcos.map((m) => { const t = TIPOS_MARCO[m.tipo]; return (
            <li key={m.id} className="flex items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold ${m.feito ? 'line-through opacity-50' : ''}`} style={{ background: t.cor, color: t.tinta }}><t.Icone size={13} /> {m.titulo}</span>
              <button onClick={() => onFeito(m.id)} className="grid h-8 w-8 place-items-center rounded-full border-2 border-marrom" aria-label={m.feito ? 'Reabrir' : 'Concluir'} aria-pressed={!!m.feito}><Check size={14} strokeWidth={3} /></button>
            </li>
          ) })}
        </ul>
      )}
    </div>
  )
}

function NovaPrioridade({ onAdd, restante, inputRef }: { onAdd: (texto: string, forma: Forma) => void; restante: number; inputRef: React.RefObject<HTMLInputElement> }) {
  const [texto, setTexto] = useState('')
  const [forma, setForma] = useState<Forma>('circulo')
  return (
    <form className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const t = texto.trim(); if (!t) return; onAdd(t, forma); setTexto('') }}>
      <label className="sr-only" htmlFor="nova-prior">Nova prioridade</label>
      <input id="nova-prior" ref={inputRef} className="campo min-w-0 flex-1" placeholder={`O que pesa neste ciclo? (mais ${restante})`} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={90} />
      <button type="button" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[14px] bg-pessego/60" aria-label={`Tom: ${FORMAS.find((f) => f.id === forma)!.nome}. Toque para mudar`} onClick={() => setForma(proximaForma(forma) ?? 'circulo')}>
        <Simbolo forma={forma} tam={20} />
      </button>
      <button className="btn !px-4" type="submit" aria-label="Adicionar prioridade"><Plus size={18} /></button>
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
    <form className="cartao mb-4 space-y-4" onSubmit={(e) => {
      e.preventDefault()
      if (!titulo.trim()) return setMsg('Dê um nome ao marco.')
      if (!data) return setMsg('Escolha a data.')
      onSalvar({ id: novoId(), titulo: titulo.trim(), data, tipo, impactaCaixa: caixa })
    }}>
      <div>
        <label className="rotulo" htmlFor="m-tit">O que é</label>
        <input id="m-tit" ref={inputRef} className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="ex.: entrega do projeto, DAS do MEI, viagem" maxLength={80} />
      </div>
      <div>
        <span className="rotulo">Tipo</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo do marco">
          {(Object.keys(TIPOS_MARCO) as TipoMarco[]).map((k) => { const t = TIPOS_MARCO[k]; const on = tipo === k; return (
            <button type="button" key={k} role="radio" aria-checked={on} onClick={() => { setTipo(k); setCaixa(MEXE_NO_CAIXA.includes(k)) }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none"
              style={on ? { background: t.cor, color: t.tinta } : { background: '#fde3cc99' }}>
              <t.Icone size={15} /> {t.nome}
            </button>
          ) })}
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor="m-data">Data</label>
        <input id="m-data" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} />
      </div>
      <label className="flex items-center gap-3 rounded-[14px] bg-pessego/60 p-3 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-laranja" checked={caixa} onChange={(e) => setCaixa(e.target.checked)} />
        Esse marco mexe no caixa (entra ou sai dinheiro por causa dele)
      </label>
      {msg && <p className="text-sm text-laranja" role="alert">{msg}</p>}
      <button className="btn btn-largo" type="submit">Salvar marco</button>
    </form>
  )
}

function Comecar({ onMarco, onPrior, onCaixa }: { onMarco: () => void; onPrior: () => void; onCaixa: () => void }) {
  const passos = [
    { n: '1', t: 'Marque o que já tem data', d: 'Entrega, vencimento, viagem.', b: 'Marco', f: onMarco },
    { n: '2', t: 'Escolha até três prioridades', d: 'O que mais pesa neste ciclo.', b: 'Escolher', f: onPrior },
    { n: '3', t: 'Lance o que entrou e saiu', d: 'O saldo livre aparece sozinho.', b: 'Caixa', f: onCaixa },
  ]
  return (
    <section aria-labelledby="t-comecar">
      <h2 id="t-comecar" className="titulo mb-3 text-2xl">Comece por aqui</h2>
      <ol className="space-y-2">
        {passos.map((p) => (
          <li key={p.n}>
            <button onClick={p.f} className="flex w-full items-center gap-3 rounded-[22px] bg-marrom p-3.5 text-left text-creme transition active:scale-[.99] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-lima text-lg font-black text-marrom">{p.n}</span>
              <span className="min-w-0 flex-1 text-sm"><b className="block text-[16px]">{p.t}</b><span className="text-creme/75">{p.d}</span></span>
              <ArrowRight size={18} className="shrink-0 text-lima" />
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
