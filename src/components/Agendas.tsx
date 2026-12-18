import { useState } from 'react'
import { CalendarPlus, Check, Copy, Link2, RefreshCw, Trash2 } from 'lucide-react'
import type { Dados, Fonte } from '../types'
import { aplicarImportacao } from '../lib/fontes'
import { buscarFonte, criarFeed, desligarFeed, feedSalvo, googleAssinar, gravarTokenNotion, lerTokenNotion, urlFeed, webcal } from '../lib/integracoes'
import { hoje, novoId } from '../lib/util'
import { Folha } from './ui'

type Alterar = (fn: (d: Dados) => Dados) => void

/** Conta e ajustes › Agendas e apps: levar o Mapa pra agenda e trazer prazos de outros apps */
export function Agendas({ dados, alterar, logado, onEntrar, sincronizar, ocupadas }: {
  dados: Dados; alterar: Alterar; logado: boolean; onEntrar: () => void
  sincronizar: (id?: string) => Promise<void>; ocupadas: string[]
}) {
  const [novo, setNovo] = useState<'ics' | 'notion' | null>(null)
  return (
    <div className="space-y-6">
      <Exportar logado={logado} onEntrar={onEntrar} />

      <section className="space-y-3">
        <div>
          <h3 className="text-[17px] font-bold">Trazer de outros apps</h3>
          <p className="text-sm text-marrom/75">Prazos de projetos e reuniões entram sozinhos como eventos: ao abrir o app e a cada 6 horas. Mudou lá, muda aqui. O que você marcar como feito no Mapa continua feito.</p>
        </div>
        {dados.fontes.length > 0 && (
          <ul className="space-y-2">
            {dados.fontes.map((f) => {
              const ocupada = ocupadas.includes(f.id)
              const semChave = f.tipo === 'notion' && !lerTokenNotion(f.id)
              return (
                <li key={f.id} className="rounded-[16px] bg-white p-3">
                  <div className="flex items-start gap-3">
                    <span className="mono mt-0.5 shrink-0 rounded-full bg-cinza px-2 py-1 text-[10px]">{f.tipo === 'notion' ? 'Notion' : 'Agenda'}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{f.nome}</p>
                      <p className="text-xs text-marrom/70">
                        {ocupada ? 'Atualizando…' : f.erro ? <span className="text-laranja">{f.erro}</span> : f.ultima ? `${f.total ?? 0} itens · atualizado ${new Date(f.ultima).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Ainda não atualizou'}
                        {semChave && !f.erro && ' · a chave do Notion está em outro aparelho'}
                      </p>
                    </div>
                    <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-cinza disabled:opacity-40" aria-label={`Atualizar ${f.nome}`} disabled={ocupada || semChave} onClick={() => sincronizar(f.id)}><RefreshCw size={16} className={ocupada ? 'animate-spin' : ''} /></button>
                    <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-cinza" aria-label={`Desconectar ${f.nome}`} onClick={() => {
                      if (!window.confirm(`Desconectar ${f.nome}? Os eventos que ainda vão acontecer e vieram de lá saem do Mapa; os que já passaram ficam.`)) return
                      gravarTokenNotion(f.id, '')
                      alterar((d) => { const r = aplicarImportacao(d, f, [], hoje()).dados; return { ...r, fontes: r.fontes.filter((x) => x.id !== f.id) } })
                    }}><Trash2 size={16} /></button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="btn-claro" onClick={() => setNovo('ics')}><Link2 size={16} /> Conectar uma agenda</button>
          <button className="btn-claro" onClick={() => setNovo('notion')}><span className="grid h-5 w-5 place-items-center rounded-[5px] bg-marrom text-[12px] font-black text-creme">N</span> Conectar o Notion</button>
        </div>
      </section>

      {novo === 'ics' && <NovaAgenda dados={dados} alterar={alterar} onFechar={() => setNovo(null)} />}
      {novo === 'notion' && <NovoNotion alterar={alterar} onFechar={() => setNovo(null)} />}
    </div>
  )
}

function Exportar({ logado, onEntrar }: { logado: boolean; onEntrar: () => void }) {
  const [token, setToken] = useState(feedSalvo())
  const [msg, setMsg] = useState('')
  const [copiado, setCopiado] = useState(false)
  const gerar = async () => { setMsg(''); try { setToken(await criarFeed()) } catch (e) { setMsg(e instanceof Error ? e.message : 'Não consegui gerar o link.') } }
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-[17px] font-bold">Levar o Mapa pra sua agenda</h3>
        <p className="text-sm text-marrom/75">Seus eventos (com hora e link da reunião) e as contas previstas aparecem no Google Agenda, no Calendário do iPhone, no Outlook ou no Notion Calendar. A agenda de lá se atualiza sozinha, algumas vezes por dia.</p>
      </div>
      {!logado ? (
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" onClick={onEntrar}>Entrar pra gerar o link</button>
          <span className="text-xs text-marrom/65">O link usa os dados guardados na sua conta.</span>
        </div>
      ) : !token ? (
        <button className="btn" onClick={gerar}><CalendarPlus size={16} /> Gerar meu link de agenda</button>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <a className="btn" href={googleAssinar(token)} target="_blank" rel="noreferrer"><CalendarPlus size={16} /> Google Agenda</a>
            <a className="btn-claro" href={webcal(token)}>Apple / Outlook</a>
            <button className="btn-claro" onClick={async () => { try { await navigator.clipboard.writeText(urlFeed(token)); setCopiado(true); setTimeout(() => setCopiado(false), 1800) } catch { setMsg(urlFeed(token)) } }}>{copiado ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar link</>}</button>
          </div>
          <p className="text-xs text-marrom/65">No Notion Calendar: Configurações › Calendários › Adicionar por URL, e cole o link. Quem tiver o link vê sua agenda, então não compartilhe.</p>
          <div className="flex flex-wrap gap-3 text-sm">
            <button className="link" onClick={() => { if (window.confirm('Trocar o link? O antigo para de funcionar e você precisa assinar o novo nas suas agendas.')) gerar() }}>Trocar o link</button>
            <button className="link" onClick={async () => { if (!window.confirm('Desligar o link de agenda? As agendas que assinaram param de receber.')) return; await desligarFeed(); setToken('') }}>Desligar</button>
          </div>
        </div>
      )}
      {msg && <p className="break-all text-sm font-semibold" role="status">{msg}</p>}
    </section>
  )
}

const AJUDA_ICS: [string, string][] = [
  ['Google Agenda', 'No computador: Configurações › escolha a agenda › "Endereço secreto no formato iCal". Copie e cole aqui.'],
  ['Outlook', 'Configurações › Calendário › Calendários compartilhados › Publicar um calendário › copie o link ICS.'],
  ['Todoist', 'Configurações › Integrações › Calendário › "Feed de calendário" e copie o link.'],
  ['Asana, ClickUp, Trello', 'Procure "Exportar / Sincronizar com calendário" ou "iCal" no projeto e copie o link.'],
  ['Calendário do iPhone (iCloud)', 'No app Calendário: toque em Calendários › (i) ao lado da agenda › Calendário Público › Compartilhar Link.'],
]

function NovaAgenda({ dados, alterar, onFechar }: { dados: Dados; alterar: Alterar; onFechar: () => void }) {
  const [url, setUrl] = useState('')
  const [nome, setNome] = useState('')
  const [msg, setMsg] = useState('')
  const [indo, setIndo] = useState(false)
  const conectar = async () => {
    setMsg('')
    if (!url.trim()) return setMsg('Cole o link da agenda.')
    if (dados.fontes.some((f) => f.url === url.trim())) return setMsg('Essa agenda já está conectada.')
    setIndo(true)
    const r = await buscarFonte({ tipo: 'ics', url: url.trim() })
    setIndo(false)
    if (!r.ok || !r.itens) return setMsg(r.erro || 'Não consegui ler essa agenda.')
    const f: Fonte = { id: novoId(), tipo: 'ics', nome: (nome.trim() || r.nome || 'Minha agenda').slice(0, 60), url: url.trim(), ultima: new Date().toISOString(), total: r.itens.length }
    alterar((d) => { const comFonte = { ...d, fontes: [...d.fontes, f] }; return aplicarImportacao(comFonte, f, r.itens!, hoje()).dados })
    onFechar()
  }
  return (
    <Folha titulo="Conectar uma agenda" onFechar={onFechar}>
      <div className="space-y-4">
        <div>
          <label className="rotulo" htmlFor="ag-url">Link da agenda (iCal / .ics)</label>
          <input id="ag-url" className="campo" inputMode="url" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… ou webcal://…" />
        </div>
        <div>
          <label className="rotulo" htmlFor="ag-nome">Nome (opcional)</label>
          <input id="ag-nome" className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Trabalho, Freelas, Todoist…" maxLength={60} />
        </div>
        <details className="rounded-[16px] bg-cinza p-3 text-sm">
          <summary className="cursor-pointer font-bold">Onde acho esse link?</summary>
          <ul className="mt-2 space-y-2">{AJUDA_ICS.map(([app, como]) => <li key={app}><b>{app}:</b> {como}</li>)}</ul>
        </details>
        <p className="text-xs text-marrom/65">O Mapa só lê essa agenda: nada é alterado lá. Entram eventos do último mês até seis meses à frente.</p>
        {msg && <p className="text-sm font-semibold text-laranja" role="alert">{msg}</p>}
        <button className="btn btn-largo" disabled={indo} onClick={conectar}>{indo ? 'Lendo a agenda…' : 'Conectar'}</button>
      </div>
    </Folha>
  )
}

function NovoNotion({ alterar, onFechar }: { alterar: Alterar; onFechar: () => void }) {
  const [token, setToken] = useState('')
  const [banco, setBanco] = useState('')
  const [colunas, setColunas] = useState<string[]>([])
  const [coluna, setColuna] = useState('')
  const [msg, setMsg] = useState('')
  const [indo, setIndo] = useState(false)
  const conectar = async () => {
    setMsg('')
    if (!token.trim() || !banco.trim()) return setMsg('Cole a chave da integração e o link do banco.')
    setIndo(true)
    const r = await buscarFonte({ tipo: 'notion', banco: banco.trim(), coluna: coluna || undefined }, token.trim())
    setIndo(false)
    if (!r.ok || !r.itens) return setMsg(r.erro || 'Não consegui ler o Notion.')
    if (r.colunas && r.colunas.length > 1 && !coluna) { setColunas(r.colunas); setColuna(r.coluna || r.colunas[0]); return setMsg('Achei mais de uma coluna de data. Confira qual é o prazo e toque em Conectar de novo.') }
    const f: Fonte = { id: novoId(), tipo: 'notion', nome: (r.nome || 'Notion').slice(0, 60), banco: banco.trim(), coluna: r.coluna, ultima: new Date().toISOString(), total: r.itens.length }
    gravarTokenNotion(f.id, token.trim())
    alterar((d) => { const comFonte = { ...d, fontes: [...d.fontes, f] }; return aplicarImportacao(comFonte, f, r.itens!, hoje()).dados })
    onFechar()
  }
  return (
    <Folha titulo="Conectar o Notion" onFechar={onFechar}>
      <div className="space-y-4">
        <ol className="list-decimal space-y-1.5 rounded-[16px] bg-cinza p-3 pl-8 text-sm">
          <li>Abra <a className="link" href="https://www.notion.so/profile/integrations" target="_blank" rel="noreferrer">notion.so/profile/integrations</a> e crie uma integração interna chamada <b>Mapa do Tempo</b>.</li>
          <li>Copie o <b>Internal Integration Secret</b> (começa com ntn_) e cole abaixo.</li>
          <li>No Notion, abra o banco dos projetos › <b>•••</b> › <b>Conexões</b> › adicione <b>Mapa do Tempo</b>.</li>
          <li>Copie o link do banco (Compartilhar › Copiar link) e cole abaixo.</li>
        </ol>
        <div>
          <label className="rotulo" htmlFor="no-tok">Chave da integração</label>
          <input id="no-tok" className="campo" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ntn_…" />
        </div>
        <div>
          <label className="rotulo" htmlFor="no-db">Link do banco de dados</label>
          <input id="no-db" className="campo" inputMode="url" autoComplete="off" value={banco} onChange={(e) => setBanco(e.target.value)} placeholder="https://www.notion.so/…" />
        </div>
        {colunas.length > 1 && (
          <div>
            <label className="rotulo" htmlFor="no-col">Qual coluna é o prazo?</label>
            <select id="no-col" className="campo" value={coluna} onChange={(e) => setColuna(e.target.value)}>{colunas.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
        )}
        <p className="text-xs text-marrom/65">Entram os itens com data (do último mês em diante). Status "Concluído" ou "Feito" chega já marcado como feito. A chave fica guardada só neste aparelho.</p>
        {msg && <p className="text-sm font-semibold text-laranja" role="alert">{msg}</p>}
        <button className="btn btn-largo" disabled={indo} onClick={conectar}>{indo ? 'Lendo o Notion…' : 'Conectar'}</button>
      </div>
    </Folha>
  )
}
