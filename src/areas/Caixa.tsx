import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Lock, LockOpen, Minus, PiggyBank, Plus, Trash2, Unlock } from 'lucide-react'
import { COR_TIPO_LANC, iconeCategoria, TIPOS_MARCO } from '../lib/catalogo'
import { AnoEmNumeros, Caixinhas, Metas } from './Poupanca'
import type { Ciclo, Dados, Intencao, Lancamento, TipoLanc } from '../types'
import { Folha, Titulo, Vazio } from '../components/ui'
import { brl, dataNoCiclo, formatarData, hoje, iso, lerValor, moverCiclo, novoId, nomeCiclo, statusFinal } from '../lib/util'
import { comparativo, fixosParaCopiar, resumoDoCiclo, usoDoTeto } from '../lib/finance'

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
  // folha de lançamento: novo (com tipo sugerido) ou edição
  const [folha, setFolha] = useState<{ tipo?: TipoLanc; editar?: Lancamento } | null>(null)
  const [filtro, setFiltro] = useState<'tudo' | 'saidas' | 'entradas' | 'previstos'>('tudo')
  const [destaqueCopiar, setDestaqueCopiar] = useState(false)

  useEffect(() => {
    if (intencao.area !== 'caixa') return
    const p = intencao.painel
    if (p === 'novo-lancamento') setFolha({ tipo: 'saida_variavel' })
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
      <div className="min-w-0 space-y-9">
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
        <div className="mb-3 flex items-end justify-between gap-3">
          <Titulo><span id="c-lanc">Lançamentos</span></Titulo>
          <button ref={refCopiar} className={`btn-mini ${destaqueCopiar ? '!border-laranja' : ''}`} onClick={() => { const n = copiarFixos(); setMsgCopia(n ? `${n} conta(s) fixa(s) copiada(s) de ${nomeCiclo(moverCiclo(ciclo, -1))}.` : `Nada novo pra copiar de ${nomeCiclo(moverCiclo(ciclo, -1))}.`) }}>
            <Copy size={14} /> Copiar fixas
          </button>
        </div>
        {msgCopia && <p className="-mt-1 mb-3 text-xs text-marrom/70" role="status">{msgCopia}</p>}

        {/* três gestos que resolvem quase tudo */}
        <div className="grid grid-cols-3 gap-2">
          {([['saida_variavel', 'Saiu', Minus], ['entrada', 'Entrou', Plus], ['reserva', 'Guardar', PiggyBank]] as const).map(([t, nome, I]) => (
            <button key={t} onClick={() => setFolha({ tipo: t })} className="flex flex-col items-center gap-1.5 rounded-[18px] py-3 text-[14px] font-bold transition active:scale-[.97]" style={{ background: COR_TIPO_LANC[t] + '24' }}>
              <span className="grid h-10 w-10 place-items-center rounded-full text-white" style={{ background: COR_TIPO_LANC[t] }}><I size={20} strokeWidth={2.5} /></span>
              {nome}
            </button>
          ))}
        </div>

        {/* filtros */}
        {ordenados.length > 0 && (
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Mostrar">
            {([['tudo', 'Tudo'], ['saidas', 'Saídas'], ['entradas', 'Entradas'], ['previstos', `Previstos (${doMes.filter((l) => l.status === 'previsto').length})`]] as const).map(([id, nome]) => (
              <button key={id} role="radio" aria-checked={filtro === id} onClick={() => setFiltro(id)} className="filtro shrink-0">{nome}</button>
            ))}
          </div>
        )}

        <div className="mt-3">
          {ordenados.length === 0 ? (
            <Vazio>Nada lançado neste mês ainda. Toque em Saiu, Entrou ou Guardar: leva dez segundos.</Vazio>
          ) : (
            <ListaLancamentos lista={ordenados.filter((l) => filtro === 'tudo' || (filtro === 'entradas' ? l.tipo === 'entrada' : filtro === 'saidas' ? l.tipo === 'saida_fixa' || l.tipo === 'saida_variavel' : l.status === 'previsto'))}
              dados={dados}
              onAbrir={(l) => setFolha({ editar: l })}
              onStatus={(l) => alterar((d) => ({ ...d, lancamentos: d.lancamentos.map((x) => (x.id === l.id ? { ...x, status: x.status === 'previsto' ? statusFinal(x.tipo) : 'previsto' } : x)) }))} />
          )}
        </div>
      </section>

      {folha && (
        <FolhaLancamento ciclo={ciclo} inicial={folha.editar} tipoInicial={folha.tipo} marcos={marcosDoMes.map((m) => ({ id: m.id, titulo: m.titulo }))}
          onFechar={() => setFolha(null)}
          onSalvar={(l) => { alterar((d) => ({ ...d, lancamentos: folha.editar ? d.lancamentos.map((x) => (x.id === l.id ? l : x)) : [...d.lancamentos, l] })); setFolha(null) }}
          onApagar={folha.editar ? () => { const id = folha.editar!.id; alterar((d) => ({ ...d, lancamentos: d.lancamentos.filter((x) => x.id !== id) })); setFolha(null) } : undefined} />
      )}

      </div>
      <div className="min-w-0 space-y-9">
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
      {/* fechamento */}
      <section ref={refFech} aria-labelledby="c-fech">
        <Titulo className="mb-3"><span id="c-fech">Fechamento do ciclo</span></Titulo>
        <Fechamento ciclo={ciclo} doMes={doMes} fechamento={fechamento} onFechar={(nota) => alterar((d) => ({ ...d, fechamentos: { ...d.fechamentos, [ciclo]: { fechadoEm: hoje(), nota } } }))} onReabrir={() => alterar((d) => { const f = { ...d.fechamentos }; delete f[ciclo]; return { ...d, fechamentos: f } })} />
      </section>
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

const NOME_TIPO: Record<TipoLanc, string> = { saida_variavel: 'Saiu', saida_fixa: 'Conta fixa', entrada: 'Entrou', reserva: 'Guardar' }

/** valor digitado → exibição bonita enquanto digita */
const prever = (t: string) => { const v = lerValor(t); return v > 0 ? brl(v) : '' }

function FolhaLancamento({ ciclo, inicial, tipoInicial, marcos, onSalvar, onFechar, onApagar }: {
  ciclo: Ciclo; inicial?: Lancamento; tipoInicial?: TipoLanc; marcos: { id: string; titulo: string }[]
  onSalvar: (l: Lancamento) => void; onFechar: () => void; onApagar?: () => void
}) {
  const h = hoje()
  const ontem = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return iso(d) })()
  const [tipo, setTipo] = useState<TipoLanc>(inicial?.tipo ?? tipoInicial ?? 'saida_variavel')
  const [categoria, setCategoria] = useState(inicial?.categoria ?? CATEGORIAS[inicial?.tipo ?? tipoInicial ?? 'saida_variavel'][0])
  const [valor, setValor] = useState(inicial ? String(inicial.valor).replace('.', ',') : '')
  const [data, setData] = useState(inicial?.data ?? (h.startsWith(ciclo) ? h : dataNoCiclo(ciclo, 1)))
  const [feito, setFeito] = useState(inicial ? inicial.status !== 'previsto' : true)
  const [marcoId, setMarcoId] = useState(inicial?.marcoId ?? '')
  const [outra, setOutra] = useState(inicial ? !CATEGORIAS[inicial.tipo].includes(inicial.categoria) : false)
  const [msg, setMsg] = useState('')
  const refValor = useRef<HTMLInputElement>(null)
  useEffect(() => { if (!inicial) setTimeout(() => refValor.current?.focus(), 320) }, [inicial])

  const trocarTipo = (t: TipoLanc) => { setTipo(t); setCategoria(CATEGORIAS[t][0]); setOutra(false) }
  // data no futuro: por padrão fica como previsto
  const mudarData = (d: string) => { setData(d); if (!inicial) setFeito(d <= h) }
  const cor = COR_TIPO_LANC[tipo]
  const v = lerValor(valor)
  const verboFeito = tipo === 'entrada' ? 'Já recebi' : tipo === 'reserva' ? 'Já separei' : 'Já paguei'

  const salvar = () => {
    if (!(v > 0)) { setMsg('Digite o valor, como 45 ou 1.250,50.'); refValor.current?.focus(); return }
    if (!categoria.trim()) return setMsg('Escolha ou escreva a categoria.')
    onSalvar({ id: inicial?.id ?? novoId(), tipo, categoria: categoria.trim(), valor: v, data, status: feito ? statusFinal(tipo) : 'previsto', marcoId: marcoId || undefined })
  }

  return (
    <Folha titulo={inicial ? 'Editar lançamento' : 'Novo lançamento'} onFechar={onFechar}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); salvar() }}>
        {/* tipo */}
        <div className="grid grid-cols-4 gap-1.5 rounded-full bg-cinza p-1" role="radiogroup" aria-label="Tipo">
          {(['saida_variavel', 'saida_fixa', 'entrada', 'reserva'] as TipoLanc[]).map((t) => {
            const on = tipo === t
            return <button type="button" key={t} role="radio" aria-checked={on} onClick={() => trocarTipo(t)} className="h-10 rounded-full text-[13px] font-bold transition" style={on ? { background: COR_TIPO_LANC[t], color: COR_TIPO_LANC[t] === '#f5b819' ? '#683c11' : '#fff' } : undefined}>{NOME_TIPO[t]}</button>
          })}
        </div>

        {/* valor grande */}
        <label className="block rounded-[22px] p-4 text-center" style={{ background: cor + '1f' }}>
          <span className="mono block text-[10px] uppercase tracking-[.1em] text-marrom/60">{tipo === 'entrada' ? 'Quanto entrou' : tipo === 'reserva' ? 'Quanto separar' : 'Quanto saiu'}</span>
          <span className="mt-1 flex items-baseline justify-center gap-2">
            <span className="text-[24px] font-bold text-marrom/60">R$</span>
            <input ref={refValor} inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => setValor(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="0,00" aria-label="Valor em reais"
              className="w-[7ch] min-w-0 bg-transparent text-center text-[44px] font-black tracking-[-0.03em] text-marrom outline-none placeholder:text-marrom/25" />
          </span>
        </label>

        {/* categoria */}
        <div>
          <span className="rotulo">Categoria</span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Categoria">
            {CATEGORIAS[tipo].map((c) => { const I = iconeCategoria(c); const on = !outra && categoria === c; return (
              <button type="button" key={c} role="radio" aria-checked={on} onClick={() => { setCategoria(c); setOutra(false) }} className="filtro"><I size={15} /> {c}</button>
            ) })}
            <button type="button" role="radio" aria-checked={outra} onClick={() => { setOutra(true); setCategoria('') }} className="filtro"><Plus size={15} /> Outra</button>
          </div>
          {outra && <input aria-label="Nome da categoria" autoFocus className="campo mt-2" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Ex.: Presente, Farmácia, Freela" maxLength={40} />}
        </div>

        {/* quando */}
        <div>
          <span className="rotulo">Quando</span>
          <div className="flex flex-wrap items-center gap-2">
            {h.startsWith(ciclo) && <button type="button" className="filtro" aria-pressed={data === h} onClick={() => mudarData(h)}>Hoje</button>}
            {ontem.startsWith(ciclo) && <button type="button" className="filtro" aria-pressed={data === ontem} onClick={() => mudarData(ontem)}>Ontem</button>}
            <label className="filtro relative" aria-pressed={data !== h && data !== ontem}>
              {data !== h && data !== ontem ? formatarData(data) : 'Outro dia'}
              <input type="date" aria-label="Escolher a data" className="absolute inset-0 opacity-0" value={data} onChange={(e) => e.target.value && mudarData(e.target.value)} />
            </label>
          </div>
        </div>

        {/* já aconteceu? */}
        <button type="button" role="switch" aria-checked={feito} onClick={() => setFeito((x) => !x)} className="flex w-full items-center gap-3 rounded-[18px] bg-cinza p-3 text-left">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold">{verboFeito}</span>
            <span className="block text-[12px] text-marrom/65">{feito ? 'Entra no saldo livre agora.' : 'Fica como previsto: conta no saldo quando você marcar.'}</span>
          </span>
          <span className={`relative h-8 w-14 shrink-0 rounded-full transition ${feito ? '' : 'bg-marrom/20'}`} style={feito ? { background: cor } : undefined}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${feito ? 'left-7' : 'left-1'}`} />
          </span>
        </button>

        {marcos.length > 0 && (
          <div>
            <label className="rotulo" htmlFor="l-marco">Ligado a um evento (opcional)</label>
            <select id="l-marco" className="campo" value={marcoId} onChange={(e) => setMarcoId(e.target.value)}>
              <option value="">Nenhum</option>
              {marcos.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
            </select>
          </div>
        )}

        {msg && <p className="text-sm font-semibold text-laranja" role="alert">{msg}</p>}
        <button className="btn btn-largo" type="submit">{inicial ? 'Salvar mudanças' : v > 0 ? `Lançar ${prever(valor)}` : 'Lançar'}</button>
        {onApagar && <button type="button" className="mx-auto flex items-center gap-1.5 text-[13px] font-semibold text-marrom/60" onClick={() => { if (window.confirm('Apagar este lançamento?')) onApagar() }}><Trash2 size={14} /> Apagar lançamento</button>}
      </form>
    </Folha>
  )
}

/** lista agrupada por dia: toque na linha edita; o círculo marca pago/recebido */
function ListaLancamentos({ lista, dados, onAbrir, onStatus }: { lista: Lancamento[]; dados: Dados; onAbrir: (l: Lancamento) => void; onStatus: (l: Lancamento) => void }) {
  const h = hoje()
  const ontem = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return iso(d) })()
  const dias = [...new Set(lista.map((l) => l.data))]
  if (!lista.length) return <p className="py-4 text-sm text-marrom/60">Nada nesse filtro.</p>
  return (
    <div className="space-y-4">
      {dias.map((dia) => {
        const doDia = lista.filter((l) => l.data === dia)
        const total = doDia.reduce((s, l) => s + (l.tipo === 'entrada' ? l.valor : -l.valor), 0)
        return (
          <div key={dia}>
            <div className="mb-1.5 flex items-baseline justify-between px-1">
              <span className="text-[13px] font-bold">{dia === h ? 'Hoje' : dia === ontem ? 'Ontem' : formatarData(dia)}</span>
              <span className="mono text-[10px] text-marrom/55">{total >= 0 ? '+' : '−'} {brl(Math.abs(total))}</span>
            </div>
            <ul className="overflow-hidden rounded-[18px] bg-cinza">
              {doDia.map((l, k) => {
                const marco = dados.marcos.find((m) => m.id === l.marcoId)
                const entrada = l.tipo === 'entrada'
                const c = COR_TIPO_LANC[l.tipo]
                const I = iconeCategoria(l.categoria)
                const previsto = l.status === 'previsto'
                return (
                  <li key={l.id} className={`flex items-center gap-3 px-3 py-2.5 ${k ? 'border-t border-marrom/10' : ''}`}>
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onAbrir(l)}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: c + '2e', color: c === '#f5b819' ? '#683c11' : c }}><I size={18} /></span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[15px] font-semibold ${previsto ? 'text-marrom/60' : ''}`}>{l.categoria}</span>
                        <span className="block truncate text-[12px] text-marrom/60">{NOME_TIPO[l.tipo]}{previsto ? ' · previsto' : ''}{marco ? ` · ${marco.titulo}` : ''}</span>
                      </span>
                      <span className={`shrink-0 whitespace-nowrap text-[16px] font-bold ${entrada ? 'text-[#5d7d0d]' : ''} ${previsto ? 'opacity-55' : ''}`}>{entrada ? '+' : '−'} {brl(l.valor)}</span>
                    </button>
                    <button onClick={() => onStatus(l)} aria-pressed={!previsto} aria-label={previsto ? `Marcar ${l.categoria} como ${entrada ? 'recebido' : 'pago'}` : `Voltar ${l.categoria} pra previsto`}
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition ${previsto ? 'border-dashed border-marrom/40 text-transparent' : 'border-transparent text-white'}`} style={previsto ? undefined : { background: c }}>
                      <Check size={15} strokeWidth={3} />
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
        <ul className="divide-y divide-marrom/10" aria-label="Planejado e realizado">
          {[...linhas.map((l) => ({ ...l, total: false })), { nome: 'Saldo livre', plan: saldoPlan, real: saldoReal, entrada: true, total: true }].map((l) => (
            <li key={l.nome} className={`flex items-center gap-3 py-2.5 ${l.total ? 'border-t-2 border-marrom/30' : ''}`}>
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] ${l.total ? 'font-bold' : 'font-semibold'}`}>{l.nome}</span>
                <span className="mono block text-[10px] text-marrom/55">planejado {brl(l.plan)}</span>
              </span>
              <span className="text-right">
                <span className="block text-[15px] font-bold tabular-nums">{brl(l.real)}</span>
                <span className="block text-[11px]">{dif(l.plan, l.real, l.entrada)}</span>
              </span>
            </li>
          ))}
        </ul>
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

