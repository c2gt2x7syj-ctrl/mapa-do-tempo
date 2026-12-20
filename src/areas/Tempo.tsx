import { useEffect, useMemo, useRef, useState } from 'react'
import { avisosLigados } from '../lib/useAvisos'
import { BellRing, CalendarPlus, ChevronLeft, ChevronRight, MapPin, Pencil, Video } from 'lucide-react'
import { baixarIcs, googleAgendaUrl, URL_NOVO_MEET } from '../lib/agenda'
import { NOME_ORIGEM } from '../lib/fontes'
import { Bell, Check, Coins, Lightbulb, Plus, Target, Trash2, Wallet } from 'lucide-react'
import type { Area, Ciclo, Dados, Forma, Intencao, Marco, Painel as PainelId, TipoMarco } from '../types'
import { Folha, Painel, Passos, Simbolo, Titulo, Vazio } from '../components/ui'
import { linhasDoCiclo } from '../lib/season'
import { TIPOS_MARCO } from '../lib/catalogo'
import { brl, dataNoCiclo, DIAS_SEMANA, diaDe, diasNoMes, FORMAS, hoje, iso, MESES, novoId, parseCiclo, primeiroDiaSemana, proximaForma } from '../lib/util'

const MEXE_NO_CAIXA: TipoMarco[] = ['imposto', 'vencimento', 'viagem', 'lancamento']
const DIA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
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

export default function Tempo({ dados, alterar, ciclo, intencao, irPara }: Props) {
  const { mes } = parseCiclo(ciclo)
  const moldura = useMemo(() => linhasDoCiclo(mes, 0.5, 3, 0.45), [mes])
  const hojeIso = hoje()
  const [selecionado, setSelecionado] = useState<string>(hojeIso.startsWith(ciclo) ? hojeIso : dataNoCiclo(ciclo, 1))
  const [vista, setVista] = useState<'grade' | 'lista'>('grade')
  const [formMarco, setFormMarco] = useState(false)
  const [aberto, setAberto] = useState<string | null>(null)
  const refPrior = useRef<HTMLInputElement>(null)
  const refTituloMarco = useRef<HTMLInputElement>(null)

  useEffect(() => setSelecionado(hojeIso.startsWith(ciclo) ? hojeIso : dataNoCiclo(ciclo, 1)), [ciclo, hojeIso])

  const abrirMarco = () => { setFormMarco(true); setTimeout(() => refTituloMarco.current?.focus({ preventScroll: true }), 320) }
  const focarPrior = () => setTimeout(() => { refPrior.current?.focus(); refPrior.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 60)
  const focarIdeia = () => irPara('tempo', 'nova-ideia')

  useEffect(() => {
    if (intencao.area !== 'tempo') return
    if (intencao.painel === 'nova-prioridade') focarPrior()
    if (intencao.painel === 'novo-marco') abrirMarco()
    if (intencao.painel === 'hoje') { setSelecionado(hoje()); setVista('grade') }
  }, [intencao])

  const marcosDoMes = dados.marcos.filter((m) => m.data.startsWith(ciclo)).sort((a, b) => a.data.localeCompare(b.data))
  const prioridades = dados.prioridades.filter((p) => p.ciclo === ciclo)
  const vazioTotal = dados.marcos.length === 0 && dados.prioridades.length === 0 && dados.lancamentos.length === 0 && Object.keys(dados.dias).length === 0
  const proximoCaixa = [...dados.marcos].filter((m) => m.impactaCaixa && !m.feito && m.data >= hojeIso).sort((a, b) => a.data.localeCompare(b.data))[0]

  const definirTom = (k: string, f?: Forma) => alterar((d) => { const dias = { ...d.dias }; if (f) dias[k] = f; else delete dias[k]; return { ...d, dias } })
  const alternarFeito = (id: string) => alterar((d) => ({ ...d, marcos: d.marcos.map((m) => (m.id === id ? { ...m, feito: !m.feito } : m)) }))
  const apagarMarco = (id: string) => alterar((d) => ({ ...d, marcos: d.marcos.filter((x) => x.id !== id), lancamentos: d.lancamentos.map((l) => (l.marcoId === id ? { ...l, marcoId: undefined } : l)) }))

  return (
    <div className="grid gap-9 lg:grid-cols-2 lg:items-start lg:gap-10">
      <div className="min-w-0 space-y-9">
      <Hoje
        ciclo={ciclo} selecionado={selecionado} setSelecionado={setSelecionado} dados={dados}
        proximoCaixa={proximoCaixa}
        atalhos={[
          { nome: 'Novo gasto', Icone: Wallet, f: () => irPara('caixa', 'novo-lancamento') },
          { nome: 'Novo evento', Icone: Plus, f: abrirMarco },
          { nome: 'Prioridade', Icone: Target, f: focarPrior },
          { nome: 'Ideia', Icone: Lightbulb, f: focarIdeia },
        ]}
        onLancar={() => irPara('caixa', 'novo-lancamento')}
      />

      <Agenda dados={dados} hoje={hojeIso} onAbrir={setAberto} onFeito={alternarFeito} onNovo={abrirMarco} />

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

      </div>
      <div className="min-w-0 space-y-9">
      <section aria-labelledby="t-prior">
        <div className="mb-3 flex items-end justify-between">
          <Titulo><span id="t-prior">Prioridades do ciclo</span></Titulo>
          <span className="mono rounded-full bg-cinza px-3 py-1 text-xs">{prioridades.length}/3</span>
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
          <p className="mt-2 text-sm text-marrom/70">Três é o teto. Pra entrar uma, outra sai.</p>
        )}
      </section>

      <section aria-labelledby="t-marcos">
        <div className="mb-3 flex items-end justify-between gap-3">
          <Titulo><span id="t-marcos">Eventos</span></Titulo>
          <button className="btn-claro" onClick={abrirMarco}>
            <Plus size={16} /> Novo evento
          </button>
        </div>
        {formMarco && (
          <Folha titulo="Novo evento" onFechar={() => setFormMarco(false)}>
            <FormMarco inputRef={refTituloMarco} ciclo={ciclo} dataInicial={selecionado} onSalvar={(m) => { alterar((d) => ({ ...d, marcos: [...d.marcos, m] })); setFormMarco(false); setSelecionado(m.data) }} />
          </Folha>
        )}
        {marcosDoMes.length === 0 ? (
          <Vazio>Nada marcado ainda. Se tem data e pesa no mês, entra aqui: entrega, boleto, viagem, folga.</Vazio>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {marcosDoMes.map((m) => {
              const t = TIPOS_MARCO[m.tipo]
              const v = dados.lancamentos.filter((l) => l.marcoId === m.id).reduce((a, l) => a + l.valor, 0)
              return (
                <article key={m.id} className={`relative flex min-h-[150px] flex-col rounded-[20px] p-4 ${m.feito ? 'opacity-55' : ''}`} style={{ background: t.cor, color: t.tinta }}>
                  <span className="mono mb-2 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px]" style={{ background: 'rgb(255 255 255 / .28)' }}><t.Icone size={12} /> {t.nome}</span>
                  <h3 className={`pr-8 text-[19px] font-bold leading-tight ${m.feito ? 'line-through' : ''}`}>
                    <button className="text-left after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none focus-visible:after:shadow-[var(--ocp-foco)]" onClick={() => setAberto(m.id)}>{m.titulo}</button>
                  </h3>
                  <p className="mt-1 text-sm opacity-85">{diaDe(m.data)} de {MESES[Number(m.data.slice(5, 7)) - 1]}{m.hora ? ` · ${m.hora}` : ''}</p>
                  {(m.link || m.origem) && <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold opacity-90">{m.link && <><Video size={13} /> reunião online</>}{m.link && m.origem ? ' · ' : ''}{m.origem && (dados.fontes.find((f) => f.id === m.origem!.fonteId)?.tipo === 'notion' ? 'do Notion' : 'da agenda')}</p>}
                  {m.impactaCaixa && <p className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold"><Coins size={13} /> mexe no bolso{v > 0 ? ` · ${brl(v)}` : ''}</p>}
                  <div className="absolute right-1.5 top-1.5 z-10 flex flex-col">
                    <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10" aria-pressed={!!m.feito} aria-label={m.feito ? `Reabrir ${m.titulo}` : `Concluir ${m.titulo}`} onClick={() => alternarFeito(m.id)}><Check size={16} /></button>
                    <button className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/10" aria-label={`Apagar ${m.titulo}`} onClick={() => apagarMarco(m.id)}><Trash2 size={15} /></button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
        {aberto && (() => { const m = dados.marcos.find((x) => x.id === aberto); return m ? (
          <FolhaEvento m={m} dados={dados} onFechar={() => setAberto(null)} onSalvar={(x) => alterar((d) => ({ ...d, marcos: d.marcos.map((y) => (y.id === x.id ? x : y)) }))} onFeito={() => alternarFeito(m.id)} onApagar={() => apagarMarco(m.id)} />
        ) : null })()}
        {marcosDoMes.some((m) => !m.feito && m.data >= hojeIso) && !avisosLigados() && (
          <button className="btn-mini mt-3" onClick={() => { location.hash = '#/conta/avisos'; setTimeout(() => document.getElementById('avisos')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 200) }}>
            <Bell size={14} /> Me avisar quando estiver chegando
          </button>
        )}
      </section>
      </div>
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
            <button key={k} disabled={fora} onClick={() => setSelecionado(k)} aria-pressed={sel} aria-label={`${DIA_LONGO[dataDe(k).getDay()]} ${diaDe(k)}${tem ? ', com evento' : ''}`}
              className={`flex flex-col items-center gap-1 rounded-full py-2.5 transition disabled:opacity-30 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${sel ? 'mes-cheio' : 'bg-cinza'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${tem ? (sel ? 'bg-ouro' : 'bg-laranja') : 'bg-transparent'}`} />
              <span className={`text-[11px] ${sel ? 'opacity-80' : 'text-marrom/55'}`}>{DIAS_SEMANA[dataDe(k).getDay()].toLowerCase()}</span>
              <span className="text-[17px] font-bold leading-none">{diaDe(k)}</span>
              <span className="grid h-3.5 place-items-center">{tom && <Simbolo forma={tom} tam={11} />}</span>
            </button>
          )
        })}
      </div>

      {proximoCaixa && T && (
        <div className="flex items-center gap-4 rounded-[20px] bg-cinza p-4">
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-bold leading-snug">{proximoCaixa.titulo} {dias === 0 ? 'vence hoje' : dias === 1 ? 'vence amanhã' : `chega em ${dias} dias`}</p>
            <p className="mt-0.5 text-sm text-marrom/75">Esse mexe no bolso. Já entrou no caixa?</p>
            <button className="btn mt-3 !min-h-[42px] !rounded-full !px-5 text-sm" onClick={onLancar}>Lançar agora</button>
          </div>
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-white" style={{ background: T.cor }}><T.Icone size={28} /></span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2">
        {atalhos.map(({ nome, Icone, f }) => (
          <button key={nome} onClick={f} className="group flex flex-col items-center gap-1.5 focus-visible:outline-none">
            <span className="grid h-14 w-full place-items-center rounded-[18px] bg-cinza group-focus-visible:shadow-[var(--ocp-foco)]"><Icone size={22} /></span>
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
            <button onClick={() => setSelecionado(k)} aria-pressed={sel} aria-label={`Dia ${dia}${marcos.length ? `, ${marcos.length} evento(s)` : ''}`}
              className={`grid h-9 w-9 place-items-center rounded-full text-[15px] font-semibold transition focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${sel ? 'mes-cheio' : k === hojeIso ? 'ring-2 ring-[var(--mes-forte)]' : ''}`}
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
      <span className="text-marrom/50">· toque no símbolo pra dar o tom do dia</span>
    </div>
  )
}

function ListaDoMes({ ciclo, dados, onFeito, onNovo }: { ciclo: Ciclo; dados: Dados; onFeito: (id: string) => void; onNovo: () => void }) {
  const { mes } = parseCiclo(ciclo)
  const hojeIso = hoje()
  const dias = Array.from({ length: diasNoMes(ciclo) }, (_, i) => dataNoCiclo(ciclo, i + 1)).filter((k) => dados.marcos.some((m) => m.data === k) || dados.dias[k])
  if (dias.length === 0) return <Vazio>Mês sem marcas por enquanto. <button className="link" onClick={onNovo}>Marcar a primeira</button></Vazio>
  return (
    <div className="cartao space-y-6">
      {dias.map((k) => {
        const cor = k === hojeIso ? '#e84e1b' : 'var(--mes-forte)'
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

function DiaSelecionado({ dia, marcos, tom, onTom, onNovoMarco, onFeito }: { dia: string; marcos: Marco[]; tom?: Forma; onTom: (f?: Forma) => void; onNovoMarco: () => void; onFeito: (id: string) => void }) {
  return (
    <div className="mt-4 border-t border-marrom/10 pt-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[15px] font-bold">{diaDe(dia)} de {MESES[Number(dia.slice(5, 7)) - 1]} · {DIA_LONGO[dataDe(dia).getDay()]}</p>
        <button className="btn-mini" onClick={onNovoMarco}><Plus size={14} /> evento</button>
      </div>
      <div className="abas grid-cols-3 !bg-white" role="radiogroup" aria-label="Tom do dia">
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
      <input id="nova-prior" ref={inputRef} className="campo min-w-0 flex-1" placeholder={restante === 3 ? 'O que mais pesa este mês?' : `E o que mais? (cabem ${restante})`} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={90} />
      <button type="button" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[14px] bg-white" aria-label={`Tom: ${FORMAS.find((f) => f.id === forma)!.nome}. Toque para mudar`} onClick={() => setForma(proximaForma(forma) ?? 'circulo')}>
        <Simbolo forma={forma} tam={20} />
      </button>
      <button className="btn !px-4" type="submit" aria-label="Adicionar prioridade"><Plus size={18} /></button>
    </form>
  )
}

function FormMarco({ ciclo, dataInicial, onSalvar, inputRef, inicial }: { ciclo: Ciclo; dataInicial: string | null; onSalvar: (m: Marco) => void; inputRef?: React.RefObject<HTMLInputElement>; inicial?: Marco }) {
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '')
  const [data, setData] = useState(inicial?.data ?? (dataInicial && dataInicial.startsWith(ciclo) ? dataInicial : dataNoCiclo(ciclo, 1)))
  const [tipo, setTipo] = useState<TipoMarco>(inicial?.tipo ?? 'projeto')
  const [caixa, setCaixa] = useState(inicial?.impactaCaixa ?? false)
  const [alarme, setAlarme] = useState<number | undefined>(inicial ? inicial.alarme : undefined)
  const [hora, setHora] = useState(inicial?.hora ?? '')
  const [horaFim, setHoraFim] = useState(inicial?.horaFim ?? '')
  const [link, setLink] = useState(inicial?.link ?? '')
  const [local, setLocal] = useState(inicial?.local ?? '')
  const [notas, setNotas] = useState(inicial?.notas ?? '')
  const [mais, setMais] = useState(!!(inicial?.link || inicial?.local || inicial?.notas))
  const [msg, setMsg] = useState('')
  return (
    <form className="space-y-5" onSubmit={(e) => {
      e.preventDefault()
      if (!titulo.trim()) return setMsg('Dê um nome ao evento.')
      if (!data) return setMsg('Escolha a data.')
      if (link.trim() && !/^https:\/\//.test(link.trim())) return setMsg('O link da reunião precisa começar com https://')
      if (horaFim && !hora) return setMsg('Coloque a hora de início também.')
      onSalvar({ ...(inicial ?? {}), id: inicial?.id ?? novoId(), titulo: titulo.trim(), data, tipo, impactaCaixa: caixa,
        hora: hora || undefined, horaFim: hora && horaFim && horaFim > hora ? horaFim : undefined, alarme,
        link: link.trim() || undefined, local: local.trim() || undefined, notas: notas.trim() || undefined })
    }}>
      <div>
        <label className="rotulo" htmlFor="m-tit">Nome</label>
        <input id="m-tit" ref={inputRef} className="campo !text-[18px] font-semibold" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Entrega, reunião com cliente, DAS do MEI…" maxLength={80} />
      </div>
      <div>
        <span className="rotulo">Tipo</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo do evento">
          {(Object.keys(TIPOS_MARCO) as TipoMarco[]).map((k) => { const t = TIPOS_MARCO[k]; const on = tipo === k; return (
            <button type="button" key={k} role="radio" aria-checked={on} onClick={() => { setTipo(k); setCaixa(MEXE_NO_CAIXA.includes(k)); if (k === 'reuniao') setMais(true) }}
              className="filtro" style={on ? { background: t.cor, color: t.tinta, borderColor: t.cor } : undefined}>
              <t.Icone size={15} /> {t.nome}
            </button>
          ) })}
        </div>
      </div>
      <FaixaDias data={data} setData={setData} />
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0"><label className="rotulo" htmlFor="m-hora">Começa (opcional)</label><input id="m-hora" type="time" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        <div className="min-w-0"><label className="rotulo" htmlFor="m-fim">Termina</label><input id="m-fim" type="time" className="campo" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} disabled={!hora} /></div>
      </div>
      <Lembrete alarme={alarme} setAlarme={setAlarme} comHora={!!hora} />
      {!mais ? (
        <button type="button" className="btn-mini" onClick={() => setMais(true)}><Plus size={14} /> Link da reunião, local, notas</button>
      ) : (
        <>
          <div>
            <label className="rotulo" htmlFor="m-link">Link da reunião (online)</label>
            <input id="m-link" type="url" inputMode="url" className="campo" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meet.google.com/… ou https://zoom.us/…" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <a href={URL_NOVO_MEET} target="_blank" rel="noreferrer" className="btn-mini"><Video size={14} /> Criar sala no Google Meet</a>
              <span className="text-xs text-marrom/65">Abre o Meet numa aba nova: copie o link de lá e cole aqui.</span>
            </div>
          </div>
          <div>
            <label className="rotulo" htmlFor="m-local">Local (presencial)</label>
            <input id="m-local" className="campo" value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Endereço ou nome do lugar" maxLength={160} />
          </div>
          <div>
            <label className="rotulo" htmlFor="m-notas">Notas</label>
            <textarea id="m-notas" className="campo min-h-[72px] py-3" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Pauta, materiais, o que levar…" maxLength={600} />
          </div>
        </>
      )}
      <label className="flex items-center gap-3 rounded-[14px] bg-white p-3 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-laranja" checked={caixa} onChange={(e) => setCaixa(e.target.checked)} />
        Mexe no bolso (entra ou sai dinheiro por causa dele)
      </label>
      {msg && <p className="text-sm text-laranja" role="alert">{msg}</p>}
      <button className="btn btn-largo" type="submit">{inicial ? 'Salvar mudanças' : 'Salvar evento'}</button>
    </form>
  )
}

/** detalhes do evento: entrar na reunião, levar pra agenda, editar */
function FolhaEvento({ m, dados, onFechar, onSalvar, onFeito, onApagar }: { m: Marco; dados: Dados; onFechar: () => void; onSalvar: (m: Marco) => void; onFeito: () => void; onApagar: () => void }) {
  const [editando, setEditando] = useState(false)
  const t = TIPOS_MARCO[m.tipo]
  const fonte = m.origem ? dados.fontes.find((f) => f.id === m.origem!.fonteId) : undefined
  const quando = `${DIA_LONGO[dataDe(m.data).getDay()]}, ${diaDe(m.data)} de ${MESES[Number(m.data.slice(5, 7)) - 1]}${m.hora ? ` · ${m.hora}${m.horaFim ? `–${m.horaFim}` : ''}` : ''}`
  return (
    <Folha titulo={editando ? 'Editar evento' : m.titulo} onFechar={onFechar}>
      {editando ? (
        <FormMarco ciclo={m.data.slice(0, 7)} dataInicial={m.data} inicial={m} onSalvar={(x) => { onSalvar(x); setEditando(false) }} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px]" style={{ background: t.cor, color: t.tinta }}><t.Icone size={12} /> {t.nome}</span>
            {m.feito && <span className="etiqueta">feito</span>}
          </div>
          <p className="text-[17px] font-semibold first-letter:uppercase">{quando}</p>
          {m.alarme !== undefined && <p className="inline-flex items-center gap-2 rounded-full bg-[#fde3cc] px-3 py-1.5 text-sm font-semibold"><BellRing size={15} /> Lembrete: {nomeAlarme(m).toLowerCase()}</p>}
          {m.link && <a className="btn btn-largo" href={m.link} target="_blank" rel="noreferrer"><Video size={18} /> Entrar na reunião</a>}
          {m.local && <a className="link block text-sm" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.local)}`} target="_blank" rel="noreferrer"><MapPin size={14} className="mr-1 inline" />{m.local}</a>}
          {m.notas && <p className="whitespace-pre-wrap text-sm text-marrom/80">{m.notas}</p>}
          {m.origem && (
            <p className="rounded-[14px] bg-cinza p-3 text-sm">Vem {NOME_ORIGEM(fonte)}. Mudou lá, muda aqui sozinho.{m.origem.url && <> <a className="link" href={m.origem.url} target="_blank" rel="noreferrer">Abrir lá</a></>}</p>
          )}
          <div>
            <span className="rotulo">Levar pra minha agenda</span>
            <div className="flex flex-wrap gap-2">
              <a className="btn-claro" href={googleAgendaUrl(m)} target="_blank" rel="noreferrer"><CalendarPlus size={16} /> Google Agenda</a>
              <button className="btn-claro" onClick={() => baixarIcs(m)}><CalendarPlus size={16} /> Apple / Outlook (.ics)</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-marrom/10 pt-4">
            <button className="btn-mini" onClick={onFeito}><Check size={14} /> {m.feito ? 'Reabrir' : 'Concluir'}</button>
            {!m.origem && <button className="btn-mini" onClick={() => setEditando(true)}><Pencil size={14} /> Editar</button>}
            <button className="btn-mini" onClick={() => { onApagar(); onFechar() }}><Trash2 size={14} /> Apagar</button>
          </div>
        </div>
      )}
    </Folha>
  )
}

function Comecar({ onMarco, onPrior, onCaixa }: { onMarco: () => void; onPrior: () => void; onCaixa: () => void }) {
  return <Passos titulo="Três passos e o mês ganha forma" passos={[
    { n: '1', t: 'Marque o que tem data', d: 'entrega, boleto, viagem', f: onMarco },
    { n: '2', t: 'Até três prioridades', d: 'o resto pode esperar', f: onPrior },
    { n: '3', t: 'O que entra e o que sai', d: 'o saldo se faz sozinho', f: onCaixa },
  ]} />
}


/** faixa de dias em bolinhas (a escolhida fica cheia), como na referência; troca de semana nas setas */
function FaixaDias({ data, setData }: { data: string; setData: (d: string) => void }) {
  const base = dataDe(data)
  const domingo = new Date(base); domingo.setDate(base.getDate() - base.getDay())
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const dias = Array.from({ length: 7 }, (_, k) => { const d = new Date(domingo); d.setDate(domingo.getDate() + k); return d })
  const mover = (n: number) => { const d = new Date(base); d.setDate(base.getDate() + n); setData(iso(d)) }
  const hojeIso = hoje()
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="rotulo !mb-0 first-letter:uppercase">{MESES[base.getMonth()]} {base.getFullYear()}</span>
        <div className="flex items-center gap-1">
          <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-cinza" aria-label="Semana anterior" onClick={() => mover(-7)}><ChevronLeft size={16} /></button>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-cinza" aria-label="Próxima semana" onClick={() => mover(7)}><ChevronRight size={16} /></button>
          <label className="relative ml-1 grid h-9 place-items-center rounded-full bg-cinza px-3 text-[12px] font-semibold">
            Outra data
            <input type="date" aria-label="Escolher outra data" className="absolute inset-0 opacity-0" value={data} onChange={(e) => e.target.value && setData(e.target.value)} />
          </label>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Dia do evento">
        {dias.map((d) => {
          const k = iso(d), on = k === data
          return (
            <button type="button" key={k} role="radio" aria-checked={on} onClick={() => setData(k)} className="flex flex-col items-center gap-1 focus-visible:outline-none">
              <span className={`mono text-[10px] uppercase ${on ? 'text-marrom' : 'text-marrom/55'}`}>{DIA_CURTO[d.getDay()]}</span>
              <span className={`grid aspect-square w-full max-w-[46px] place-items-center rounded-full text-[16px] font-semibold transition ${on ? 'bg-marrom text-creme' : k === hojeIso ? 'bg-white ring-2 ring-[var(--mes-forte)]' : 'bg-white'}`}>{d.getDate()}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const OPCOES_ALARME_HORA: [number | undefined, string][] = [[undefined, 'Sem'], [0, 'Na hora'], [10, '10 min antes'], [30, '30 min antes'], [60, '1 h antes'], [1440, '1 dia antes']]
const OPCOES_ALARME_DIA: [number | undefined, string][] = [[undefined, 'Sem'], [0, 'No dia, 9h'], [1440, 'Na véspera, 9h']]
export const nomeAlarme = (m: Pick<Marco, 'alarme' | 'hora'>) => (m.alarme === undefined ? '' : (m.hora ? OPCOES_ALARME_HORA : OPCOES_ALARME_DIA).find(([v]) => v === m.alarme)?.[1] ?? `${m.alarme} min antes`)

/** cartão de lembrete (referência 3): o alarme chega como aviso no celular */
function Lembrete({ alarme, setAlarme, comHora }: { alarme: number | undefined; setAlarme: (v: number | undefined) => void; comHora: boolean }) {
  const opcoes = comHora ? OPCOES_ALARME_HORA : OPCOES_ALARME_DIA
  useEffect(() => { if (alarme !== undefined && !opcoes.some(([v]) => v === alarme)) setAlarme(comHora ? 30 : 0) }, [comHora]) // eslint-disable-line react-hooks/exhaustive-deps
  const ligados = avisosLigados()
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-[#fde3cc] p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold">Lembrete</p>
          <p className="text-[13px] text-marrom/75">{comHora ? 'Um alarme no celular antes de começar.' : 'Sem hora marcada: o alarme toca às 9h.'}</p>
        </div>
        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white ${alarme !== undefined ? 'sino' : ''}`} style={{ color: 'var(--mes-forte)' }}><BellRing size={24} /></span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Lembrete">
        {opcoes.map(([v, nome]) => (
          <button type="button" key={nome} role="radio" aria-checked={alarme === v} onClick={() => setAlarme(v)}
            className={`h-10 rounded-full px-4 text-[13px] font-semibold transition ${alarme === v ? 'bg-marrom text-creme' : 'bg-white/80'}`}>{nome}</button>
        ))}
      </div>
      {alarme !== undefined && !ligados && <p className="mt-3 text-[12px] font-semibold">Pra tocar no celular, ligue os avisos em Conta e ajustes › Avisos.</p>}
    </div>
  )
}

/** resumo das atividades (referência 4): hoje e os próximos dias, com horário, lembrete e check */
function Agenda({ dados, hoje: hojeIso, onAbrir, onFeito, onNovo }: { dados: Dados; hoje: string; onAbrir: (id: string) => void; onFeito: (id: string) => void; onNovo: () => void }) {
  const fim = (() => { const d = dataDe(hojeIso); d.setDate(d.getDate() + 6); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })()
  type Linha = { id: string; dia: string; hora?: string; titulo: string; cor: string; tinta: string; alarme: boolean; feito: boolean; evento: boolean; link?: string }
  const linhas: Linha[] = ([
    ...dados.marcos.filter((m) => m.data >= hojeIso && m.data <= fim).map((m) => ({ id: m.id, dia: m.data, hora: m.hora, titulo: m.titulo, cor: TIPOS_MARCO[m.tipo].cor, tinta: TIPOS_MARCO[m.tipo].tinta, alarme: m.alarme !== undefined, feito: !!m.feito, evento: true, link: m.link })),
    ...dados.lancamentos.filter((l) => l.status === 'previsto' && l.tipo !== 'entrada' && !l.marcoId && l.data >= hojeIso && l.data <= fim).map((l) => ({ id: l.id, dia: l.data, titulo: `${l.categoria} · ${brl(l.valor)}`, cor: '#f5b819', tinta: '#683c11', alarme: false, feito: false, evento: false })),
  ] as Linha[]).sort((a, b) => (a.dia + (a.hora ?? '99')).localeCompare(b.dia + (b.hora ?? '99')))
  const dias = [...new Set([hojeIso, ...linhas.map((l) => l.dia)])].sort()
  return (
    <section aria-labelledby="t-agenda">
      <div className="mb-1 flex items-end justify-between">
        <Titulo><span id="t-agenda">Agenda</span></Titulo>
        <button className="btn-mini" onClick={onNovo}><Plus size={14} /> Evento</button>
      </div>
      {dias.map((dia) => {
        const ehHoje = dia === hojeIso
        const doDia = linhas.filter((l) => l.dia === dia)
        const d = dataDe(dia)
        return (
          <div key={dia} className="pt-4">
            <div className="flex items-baseline justify-between border-b-2 pb-1.5" style={{ borderColor: ehHoje ? 'var(--mes-forte)' : 'rgb(104 60 17 / .8)' }}>
              <span className="text-[19px] font-bold tracking-[-0.01em]" style={ehHoje ? { color: 'var(--mes-forte)' } : undefined}>{ehHoje ? 'Hoje' : `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`}</span>
              <span className="text-[15px] font-medium first-letter:uppercase" style={{ color: ehHoje ? 'var(--mes-forte)' : 'rgb(104 60 17 / .45)' }}>{ehHoje ? `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} · ` : ''}{DIA_LONGO[d.getDay()]}</span>
            </div>
            {doDia.length === 0 ? (
              <p className="border-b border-marrom/10 py-3 text-[14px] text-marrom/55">Dia livre por enquanto.</p>
            ) : (
              <ul>
                {doDia.map((l) => {
                  const destaque = !!(l.hora || l.alarme)
                  return (
                    <li key={l.id} className="flex items-center gap-3 border-b border-marrom/10 py-2.5">
                      <button className={`min-w-0 flex-1 text-left text-[15px] ${l.feito ? 'text-marrom/40 line-through' : ''}`} onClick={() => (l.evento ? onAbrir(l.id) : undefined)} disabled={!l.evento}>
                        {destaque && !l.feito ? (
                          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold" style={{ background: l.cor, color: l.tinta }}>
                            {l.alarme && <Bell size={14} />}{l.link && !l.alarme && <Video size={14} />}
                            <span className="truncate">{l.hora ? `${l.hora} ` : ''}{l.titulo}</span>
                          </span>
                        ) : (
                          <span className="block truncate">{l.hora ? `${l.hora} ` : ''}{l.titulo}</span>
                        )}
                      </button>
                      {l.evento ? (
                        <button className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition ${l.feito ? 'border-marrom/40 bg-marrom/40 text-white' : 'border-marrom'}`} aria-pressed={l.feito} aria-label={l.feito ? `Reabrir ${l.titulo}` : `Concluir ${l.titulo}`} onClick={() => onFeito(l.id)}>
                          <Check size={15} strokeWidth={3} className={l.feito ? '' : 'opacity-80'} />
                        </button>
                      ) : <span className="mono shrink-0 text-[10px] text-marrom/55">conta</span>}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </section>
  )
}
