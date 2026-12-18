import { useState } from 'react'
import { ArrowRightLeft, PiggyBank, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import type { Caixinha, Ciclo, Dados, Movimento } from '../types'
import { Titulo, Vazio } from '../components/ui'
import { progressoMetas, resumoDoAno, saldosCaixinhas } from '../lib/finance'
import { PALETAS } from '../lib/meses'
import { brl, formatarData, hoje, lerValor, MESES, novoId, parseCiclo } from '../lib/util'

type Alterar = (fn: (d: Dados) => Dados) => void
const nomeMes = (c: Ciclo) => MESES[parseCiclo(c).mes]
const k = (v: number) => (v >= 1000 && v % 1000 === 0 ? `${v / 1000} mil` : brl(v))

/* ================= METAS ================= */
export function Metas({ dados, alterar, ciclo }: { dados: Dados; alterar: Alterar; ciclo: Ciclo }) {
  const { ano, mes } = parseCiclo(ciclo)
  const meses = resumoDoAno(ano, dados.lancamentos, dados.metas.jaGuardado)
  const agora = parseCiclo(hoje().slice(0, 7))
  const mesRef = agora.ano === ano ? agora.mes : agora.ano < ano ? 0 : 11
  const metas = progressoMetas(dados.metas.valores, meses, mesRef)
  const acumulado = meses.filter((m) => m.temLancamento).slice(-1)[0]?.acumulado ?? dados.metas.jaGuardado
  const [editando, setEditando] = useState(false)
  void mes

  return (
    <section aria-labelledby="c-metas">
      <div className="mb-3 flex items-end justify-between gap-3">
        <Titulo><span id="c-metas">Metas de {ano}</span></Titulo>
        <button className="btn-claro" onClick={() => setEditando((v) => !v)} aria-expanded={editando}>{editando ? 'Pronto' : 'Ajustar'}</button>
      </div>
      <div className="cartao space-y-5">
        <div>
          <p className="mono text-[11px] text-marrom/60">Guardado até agora</p>
          <p className="font-display text-[34px] leading-tight">{brl(acumulado)}</p>
          <p className="text-[13px] text-marrom/65">o que já estava guardado + a sobra dos meses + reservas de poupança</p>
        </div>
        {editando && <EditarMetas dados={dados} alterar={alterar} />}
        {metas.length === 0 ? (
          <Vazio>Nenhuma meta ainda. Toque em Ajustar e crie a primeira.</Vazio>
        ) : (
          <ul className="space-y-4">
            {metas.map((m) => (
              <li key={m.valor}>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <span className="text-[18px] font-bold">{k(m.valor)}</span>
                  <span className="mono text-[11px] text-marrom/60">{Math.round(m.pct * 100)}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={Math.round(m.pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`Meta de ${k(m.valor)}`}>
                  <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${m.pct * 100}%`, background: m.falta === 0 ? '#95c11f' : 'var(--mes-forte)' }} />
                </div>
                <p className="mt-1.5 text-[13px] text-marrom/75">
                  {m.falta === 0
                    ? <>Batida{m.bateEm ? ` em ${nomeMes(m.bateEm)}` : ''}.</>
                    : <>Faltam {brl(m.falta)} · {brl(m.porMes)} por mês até dezembro{m.noRitmo ? (m.noRitmo === 'depois' ? ' · no ritmo atual, passa pro ano que vem' : ` · no ritmo atual, chega em ${nomeMes(m.noRitmo)}`) : ''}</>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function EditarMetas({ dados, alterar }: { dados: Dados; alterar: Alterar }) {
  const [ja, setJa] = useState(dados.metas.jaGuardado ? String(dados.metas.jaGuardado).replace('.', ',') : '')
  const [nova, setNova] = useState('')
  const [msg, setMsg] = useState('')
  return (
    <div className="space-y-4 border-t border-marrom/10 pt-4">
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const v = ja.trim() ? lerValor(ja) : 0; if (Number.isNaN(v) || v < 0) return setMsg('Valor inválido.'); alterar((d) => ({ ...d, metas: { ...d.metas, jaGuardado: v } })); setMsg('Salvo.') }}>
        <div className="flex-1">
          <label className="rotulo" htmlFor="m-ja">Já guardado antes deste ano</label>
          <input id="m-ja" className="campo" inputMode="decimal" value={ja} onChange={(e) => setJa(e.target.value)} placeholder="0,00" />
        </div>
        <button className="btn !px-5" type="submit">Salvar</button>
      </form>
      <div>
        <span className="rotulo">Metas</span>
        <div className="flex flex-wrap gap-2">
          {dados.metas.valores.map((v) => (
            <span key={v} className="filtro !pr-1.5">
              {k(v)}
              <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-cinza" aria-label={`Remover meta de ${k(v)}`} onClick={() => alterar((d) => ({ ...d, metas: { ...d.metas, valores: d.metas.valores.filter((x) => x !== v) } }))}><X size={14} /></button>
            </span>
          ))}
        </div>
      </div>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const v = lerValor(nova); if (!(v > 0)) return setMsg('Digite o valor da meta.'); alterar((d) => ({ ...d, metas: { ...d.metas, valores: [...new Set([...d.metas.valores, v])].sort((a, b) => a - b) } })); setNova(''); setMsg('') }}>
        <div className="flex-1">
          <label className="rotulo" htmlFor="m-nova">Nova meta (R$)</label>
          <input id="m-nova" className="campo" inputMode="decimal" value={nova} onChange={(e) => setNova(e.target.value)} placeholder="ex.: 25000" />
        </div>
        <button className="btn !px-5" type="submit"><Plus size={16} /> Criar</button>
      </form>
      {msg && <p className="text-sm font-semibold" role="status">{msg}</p>}
    </div>
  )
}

/* ================= O ANO EM NÚMEROS ================= */
export function AnoEmNumeros({ dados, ciclo, setCiclo }: { dados: Dados; ciclo: Ciclo; setCiclo: (c: Ciclo) => void }) {
  const { ano } = parseCiclo(ciclo)
  const meses = resumoDoAno(ano, dados.lancamentos, dados.metas.jaGuardado)
  const total = meses.reduce((a, m) => ({ e: a.e + m.entradas, s: a.s + m.saidas, g: a.g + m.guardado }), { e: 0, s: 0, g: 0 })
  return (
    <section aria-labelledby="c-ano">
      <Titulo className="mb-3"><span id="c-ano">{ano} em números</span></Titulo>
      <div className="cartao overflow-x-auto !px-3">
        <table className="w-full min-w-[340px] text-[13px]">
          <caption className="sr-only">Entradas, saídas, sobra e acumulado de cada mês</caption>
          <thead>
            <tr className="mono text-left text-[10px] text-marrom/60">
              <th className="pb-2 pl-2 font-medium">Mês</th><th className="pb-2 text-right font-medium">Entrou</th><th className="pb-2 text-right font-medium">Saiu</th><th className="pb-2 text-right font-medium">Sobra</th><th className="pb-2 pr-2 text-right font-medium">Acumulado</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((m, i) => (
              <tr key={m.ciclo} className={`border-t border-marrom/10 ${m.ciclo === ciclo ? 'font-bold' : ''}`}>
                <th scope="row" className="py-2 pl-2 text-left font-semibold">
                  <button className="inline-flex items-center gap-2 capitalize hover:underline" onClick={() => setCiclo(m.ciclo)}>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETAS[i].forte }} />{MESES[i].slice(0, 3)}
                  </button>
                </th>
                <td className="py-2 text-right">{m.temLancamento ? brl(m.entradas) : '—'}</td>
                <td className="py-2 text-right">{m.temLancamento ? brl(m.saidas) : '—'}</td>
                <td className={`py-2 text-right ${m.temLancamento && m.sobra < 0 ? 'text-laranja' : ''}`}>{m.temLancamento ? brl(m.sobra) : '—'}</td>
                <td className="py-2 pr-2 text-right">{m.temLancamento ? brl(m.acumulado) : '—'}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-marrom/30 font-bold">
              <th scope="row" className="py-2 pl-2 text-left">Ano</th>
              <td className="py-2 text-right">{brl(total.e)}</td><td className="py-2 text-right">{brl(total.s)}</td><td className="py-2 text-right" colSpan={2}>guardou {brl(total.g)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* ================= CAIXINHAS ================= */
export function Caixinhas({ dados, alterar }: { dados: Dados; alterar: Alterar }) {
  const saldos = saldosCaixinhas(dados.caixinhas, dados.movimentos)
  const total = Object.values(saldos).reduce((a, v) => a + v, 0)
  const [aberta, setAberta] = useState<string | null>(null)
  const [nova, setNova] = useState(false)
  const cx = dados.caixinhas.find((c) => c.id === aberta)
  return (
    <section aria-labelledby="c-cx">
      <div className="mb-3 flex items-end justify-between gap-3">
        <Titulo><span id="c-cx">Caixinhas</span></Titulo>
        <span className="mono rounded-full bg-cinza px-3 py-1 text-xs">{brl(total)}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {dados.caixinhas.map((c) => {
          const v = saldos[c.id] ?? 0
          const pct = c.meta > 0 ? Math.max(0, Math.min(1, v / c.meta)) : 0
          return (
            <button key={c.id} onClick={() => setAberta(c.id)} className="flex flex-col gap-2 rounded-[20px] bg-cinza p-3.5 text-left transition active:scale-[.98] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
              <span className="flex items-baseline justify-between gap-2"><b className="truncate text-[16px]">{c.nome}</b>{c.meta > 0 && <span className="mono text-[10px] text-marrom/60">{Math.round(pct * 100)}%</span>}</span>
              {/* pote que enche */}
              <span className="relative block h-24 overflow-hidden rounded-[10px_10px_22px_22px] border-2 border-marrom bg-white" aria-hidden="true">
                <span className="absolute inset-x-0 bottom-0 transition-[height] duration-700" style={{ height: `${pct * 100}%`, background: 'var(--mes-forte)' }} />
              </span>
              <span className="text-[17px] font-bold">{brl(v)}</span>
              <span className="text-[12px] text-marrom/65">{c.meta > 0 ? (v >= c.meta ? (v > c.meta ? `Sobrando ${brl(v - c.meta)}` : 'Meta batida') : `Faltam ${brl(c.meta - v)}`) : 'sem meta'}</span>
            </button>
          )
        })}
        <button data-nova-caixinha onClick={() => setNova(true)} className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed border-rosinha text-sm font-bold text-marrom/80 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
          <Plus size={22} /> Nova caixinha
        </button>
      </div>
      {dados.caixinhas.length === 0 && <p className="mt-3 text-sm text-marrom/65">Uma caixinha por objetivo: sofá, mesa, viagem. Guarde aos poucos e, se a compra sair mais barata, passe a sobra pra outra.</p>}
      {nova && <NovaCaixinha onFechar={() => setNova(false)} onCriar={(nome, meta) => { alterar((d) => ({ ...d, caixinhas: [...d.caixinhas, { id: novoId(), nome, meta, criado: hoje() }] })); setNova(false) }} />}
      {cx && <FolhaCaixinha cx={cx} dados={dados} saldo={saldos[cx.id] ?? 0} alterar={alterar} onFechar={() => setAberta(null)} />}
    </section>
  )
}

function Folha({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(40_20_5/.5)] sm:items-center" onClick={(e) => { if (e.target === e.currentTarget) onFechar() }} onKeyDown={(e) => { if (e.key === 'Escape') onFechar() }}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-creme p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[28px]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="truncate text-xl font-extrabold">{titulo}</h2>
          <button className="btn-mini !px-2" aria-label="Fechar" onClick={onFechar} autoFocus><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function NovaCaixinha({ onFechar, onCriar }: { onFechar: () => void; onCriar: (nome: string, meta: number) => void }) {
  const [nome, setNome] = useState('')
  const [meta, setMeta] = useState('')
  const [msg, setMsg] = useState('')
  return (
    <Folha titulo="Nova caixinha" onFechar={onFechar}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!nome.trim()) return setMsg('Dê um nome.'); const m = meta.trim() ? lerValor(meta) : 0; if (Number.isNaN(m) || m < 0) return setMsg('Meta inválida.'); onCriar(nome.trim(), m) }}>
        <div><label className="rotulo" htmlFor="cx-nome">Nome</label><input id="cx-nome" className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Sofá, mesa, viagem…" maxLength={40} /></div>
        <div><label className="rotulo" htmlFor="cx-meta">Meta (R$)</label><input id="cx-meta" className="campo" inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} placeholder="opcional" /></div>
        {msg && <p className="text-sm font-semibold text-laranja" role="alert">{msg}</p>}
        <button className="btn btn-largo" type="submit">Criar caixinha</button>
      </form>
    </Folha>
  )
}

function FolhaCaixinha({ cx, dados, saldo, alterar, onFechar }: { cx: Caixinha; dados: Dados; saldo: number; alterar: Alterar; onFechar: () => void }) {
  type Modo = 'guardar' | 'mover' | 'gastar'
  const [modo, setModo] = useState<Modo>('guardar')
  const outras = dados.caixinhas.filter((c) => c.id !== cx.id)
  const sobra = cx.meta > 0 && saldo > cx.meta ? Math.round((saldo - cx.meta) * 100) / 100 : 0
  const [valor, setValor] = useState('')
  const [destino, setDestino] = useState(outras[0]?.id ?? '')
  const [obs, setObs] = useState('')
  const [msg, setMsg] = useState('')
  const [apagar, setApagar] = useState(false)
  const historico = dados.movimentos.filter((m) => m.de === cx.id || m.para === cx.id).sort((a, b) => b.data.localeCompare(a.data))
  const nomeDe = (id?: string) => dados.caixinhas.find((c) => c.id === id)?.nome ?? 'outra caixinha'

  const registrar = (e: React.FormEvent) => {
    e.preventDefault()
    const v = lerValor(valor)
    if (!(v > 0)) return setMsg('Digite um valor maior que zero.')
    if (modo !== 'guardar' && v > saldo + 0.001) return setMsg(`Só tem ${brl(saldo)} aqui.`)
    if (modo === 'mover' && !destino) return setMsg('Escolha pra qual caixinha.')
    const mv: Movimento = { id: novoId(), data: hoje(), valor: v, obs: obs.trim() || undefined }
    if (modo === 'guardar') mv.para = cx.id
    else if (modo === 'gastar') mv.de = cx.id
    else { mv.de = cx.id; mv.para = destino }
    alterar((d) => ({ ...d, movimentos: [...d.movimentos, mv] }))
    setValor(''); setObs(''); setMsg(modo === 'guardar' ? 'Guardado.' : modo === 'mover' ? 'Movido.' : 'Registrado.')
  }

  return (
    <Folha titulo={cx.nome} onFechar={onFechar}>
      <p className="font-display text-[34px] leading-tight">{brl(saldo)}</p>
      <p className="mb-4 text-sm text-marrom/70">{cx.meta > 0 ? (saldo >= cx.meta ? (sobra ? `Meta batida, sobrando ${brl(sobra)}` : 'Meta batida') : `Meta ${brl(cx.meta)} · faltam ${brl(cx.meta - saldo)}`) : 'Sem meta'}</p>

      <div className="abas mb-4 grid-cols-3" role="radiogroup" aria-label="O que fazer">
        {([['guardar', 'Guardar', PiggyBank], ['mover', 'Mover', ArrowRightLeft], ['gastar', 'Gastar', ShoppingBag]] as const).map(([id, nome, I]) => (
          <button key={id} role="radio" aria-checked={modo === id} className="aba inline-flex items-center justify-center gap-1.5" onClick={() => { setModo(id); setMsg(''); if (id === 'mover' && sobra) setValor(String(sobra).replace('.', ',')) }}><I size={15} /> {nome}</button>
        ))}
      </div>

      {modo === 'mover' && outras.length === 0 ? (
        <p className="text-sm text-marrom/70">Crie outra caixinha pra poder mover dinheiro entre elas.</p>
      ) : (
        <form className="space-y-3" onSubmit={registrar}>
          {modo === 'mover' && sobra > 0 && <p className="text-sm">Sobrando {brl(sobra)} aqui. Já deixei esse valor preenchido.</p>}
          <div><label className="rotulo" htmlFor="mv-v">Valor (R$)</label><input id="mv-v" className="campo" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" /></div>
          {modo === 'mover' && (
            <div><label className="rotulo" htmlFor="mv-d">Pra qual caixinha</label>
              <select id="mv-d" className="campo" value={destino} onChange={(e) => setDestino(e.target.value)}>{outras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select>
            </div>
          )}
          <div><label className="rotulo" htmlFor="mv-o">Observação</label><input id="mv-o" className="campo" value={obs} onChange={(e) => setObs(e.target.value)} placeholder={modo === 'gastar' ? 'ex.: comprei na loja X' : 'opcional'} maxLength={80} /></div>
          {msg && <p className="text-sm font-semibold" role="status">{msg}</p>}
          <button className="btn btn-largo" type="submit">{modo === 'guardar' ? 'Guardar' : modo === 'mover' ? 'Mover' : 'Registrar gasto'}</button>
        </form>
      )}

      <h3 className="mb-2 mt-6 text-[17px] font-bold">Histórico</h3>
      {historico.length === 0 ? <p className="text-sm text-marrom/65">Nada por aqui ainda.</p> : (
        <ul className="divide-y divide-marrom/10">
          {historico.map((m) => {
            const entra = m.para === cx.id
            const rotulo = entra && !m.de ? 'Guardou' : !entra && !m.para ? 'Gastou' : entra ? `Veio de ${nomeDe(m.de)}` : `Foi pra ${nomeDe(m.para)}`
            return (
              <li key={m.id} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1"><b className="block text-[14px]">{rotulo}</b><span className="text-xs text-marrom/60">{formatarData(m.data)}{m.obs ? ` · ${m.obs}` : ''}</span></span>
                <span className={`whitespace-nowrap text-[15px] font-bold ${entra ? 'text-[#5d7d0d]' : ''}`}>{entra ? '+' : '−'} {brl(m.valor)}</span>
                <button className="btn-mini !px-2" aria-label="Apagar movimento" onClick={() => alterar((d) => ({ ...d, movimentos: d.movimentos.filter((x) => x.id !== m.id) }))}><Trash2 size={14} /></button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-6 border-t border-marrom/10 pt-4">
        {Math.abs(saldo) > 0.004 ? (
          <p className="text-xs text-marrom/60">Pra apagar esta caixinha, mova ou gaste o que tem nela antes.</p>
        ) : apagar ? (
          <button className="btn-claro !border-laranja !text-laranja" onClick={() => { alterar((d) => ({ ...d, caixinhas: d.caixinhas.filter((c) => c.id !== cx.id), movimentos: d.movimentos.filter((m) => m.de !== cx.id && m.para !== cx.id) })); onFechar() }}>Toque de novo pra apagar</button>
        ) : (
          <button className="btn-claro" onClick={() => setApagar(true)}><Trash2 size={15} /> Apagar caixinha</button>
        )}
      </div>
    </Folha>
  )
}
