import { useCallback, useEffect, useRef, useState } from 'react'
import { User, CalendarDays, Cloud, CloudOff, Download, GraduationCap, Lightbulb, LogOut, Minus, Plus, Upload, Wallet, X, CalendarPlus } from 'lucide-react'
import { useConta, type EstadoSync } from './lib/useConta'
import { URL_CRIAR_CONTA } from './lib/conta'
import type { Area, Ciclo, Intencao, Painel } from './types'
import { Cabecalho } from './components/Cabecalho'
import Tempo from './areas/Tempo'
import Caixa from './areas/Caixa'
import { LinguaIdeias } from './components/LinguaIdeias'
import { PainelAvisos } from './components/PainelAvisos'
import { Agendas } from './components/Agendas'
import { useFontes } from './lib/integracoes'
import Educativo from './areas/Educativo'
import { exportarJson, lerBackup, useDados } from './lib/store'
import { cicloAtual, parseCiclo } from './lib/util'
import { varsDoMes } from './lib/meses'

const ABAS: { id: Area; nome: string; Icone: typeof Wallet }[] = [
  { id: 'tempo', nome: 'Tempo', Icone: CalendarDays },
  { id: 'caixa', nome: 'Caixa', Icone: Wallet },
  { id: 'educativo', nome: 'Educativo', Icone: GraduationCap },
]

const AREAS: Area[] = ['tempo', 'caixa', 'educativo', 'conta']
function areaDoHash(): Area {
  const a = window.location.hash.replace('#/', '') as Area
  return AREAS.includes(a) ? a : 'tempo'
}

export default function App() {
  const { dados, alterar, substituir, erroSalvar } = useDados()
  const { sessao, estado, fazerLogin, fazerLogout } = useConta(dados, substituir)
  const [entrando, setEntrando] = useState(false)
  const { sincronizar, ocupadas } = useFontes(dados, alterar)
  const [area, setArea] = useState<Area>(areaDoHash())
  const [ciclo, setCiclo] = useState<Ciclo>(cicloAtual())
  const [intencao, setIntencao] = useState<Intencao>({ area: 'tempo', n: 0 })
  const [msgBackup, setMsgBackup] = useState('')
  const refArquivo = useRef<HTMLInputElement>(null)
  const [captura, setCaptura] = useState(false)
  const [ideiasAberta, setIdeiasAberta] = useState(false)

  // a URL (#/tempo, #/caixa, #/educativo) acompanha a área: o botão voltar e links diretos funcionam
  useEffect(() => {
    const aoMudar = () => setArea(areaDoHash())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  const irPara = useCallback((a: Area, painel?: Painel) => {
    // ideias moram na língua lateral: abre por cima de qualquer tela
    if (painel === 'nova-ideia') { setIdeiasAberta(true); return }
    if (areaDoHash() !== a) history.pushState(null, '', `#/${a}`)
    setArea(a)
    setIntencao((i) => ({ area: a, painel, n: i.n + 1 }))
    window.scrollTo({ top: 0 })
  }, [])

  const importar = async (arq?: File) => {
    if (!arq) return
    try {
      const novo = await lerBackup(arq)
      substituir(novo)
      setMsgBackup('Backup carregado. Seus dados anteriores neste navegador foram substituídos.')
    } catch (e) {
      setMsgBackup(e instanceof Error ? e.message : 'Não consegui ler esse arquivo.')
    }
    if (refArquivo.current) refArquivo.current.value = ''
  }

  return (
    <div className="fundo-mes min-h-screen" style={varsDoMes(parseCiclo(ciclo).mes) as React.CSSProperties}>
    <div className="mx-auto max-w-3xl px-3 pb-32 pt-3 lg:max-w-6xl lg:pb-12 lg:pl-32 lg:pr-8 lg:pt-6">
      <Cabecalho ciclo={ciclo} setCiclo={setCiclo} onHoje={() => { setCiclo(cicloAtual()); irPara('tempo', 'hoje') }} />

      <LinguaIdeias dados={dados} alterar={alterar} aberta={ideiasAberta} setAberta={setIdeiasAberta} />

      <main className="mt-8">
        {area === 'tempo' && <Tempo dados={dados} alterar={alterar} ciclo={ciclo} setCiclo={setCiclo} intencao={intencao} irPara={irPara} />}
        {area === 'caixa' && <Caixa dados={dados} alterar={alterar} ciclo={ciclo} setCiclo={setCiclo} intencao={intencao} />}
        {area === 'educativo' && <Educativo dados={dados} alterar={alterar} ciclo={ciclo} irPara={irPara} />}
        {area === 'conta' && (
        <section aria-labelledby="t-conta" className="mx-auto max-w-2xl space-y-2">
          <h2 id="t-conta" className="titulo mb-3">Conta e ajustes</h2>
        {erroSalvar && <p className="rounded-[18px] bg-laranja/15 p-3 text-sm font-semibold text-laranja" role="alert">Não consegui salvar neste navegador (armazenamento cheio ou bloqueado). Baixe o backup agora.</p>}
        <Bloco titulo="Sua conta" id="sua-conta" abertoInicial>
          {sessao ? (
            <div className="space-y-3">
              <p className="text-sm text-marrom/80">Conectado como <b className="text-marrom">{sessao.nome ?? sessao.email}</b>{sessao.nome ? ` (${sessao.email})` : ''}. É a mesma conta do Adesivos Ocupretar.</p>
              <StatusSync estado={estado} />
              <button className="btn-claro" onClick={fazerLogout}><LogOut size={16} /> Sair</button>
              <p className="text-xs text-marrom/60">Ao sair, os dados continuam neste aparelho e na conta.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-marrom/80">Entre com sua conta Ocupretar (a mesma do Adesivos) pra ter seus dados em qualquer aparelho. Sem conta, tudo continua funcionando só neste navegador.</p>
              <button className="btn" onClick={() => setEntrando(true)}>Entrar</button>
            </div>
          )}
        </Bloco>
        <Bloco titulo="Agendas e apps" id="agendas" abertoInicial>
          <Agendas dados={dados} alterar={alterar} logado={!!sessao} onEntrar={() => setEntrando(true)} sincronizar={sincronizar} ocupadas={ocupadas} />
        </Bloco>
        <Bloco titulo="Avisos" id="avisos" abertoInicial>
          <PainelAvisos dados={dados} />
        </Bloco>
        <Bloco titulo="Backup">
          <p className="mb-3 text-sm text-marrom/75">Uma cópia dos seus dados em arquivo. Serve pra guardar ou levar pra outro aparelho sem usar a conta.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-claro" onClick={() => { exportarJson(dados); setMsgBackup('Backup baixado.') }}><Download size={16} /> Exportar backup</button>
            <button className="btn-claro" onClick={() => refArquivo.current?.click()}><Upload size={16} /> Importar backup</button>
            <input ref={refArquivo} type="file" accept="application/json,.json" className="sr-only" aria-label="Arquivo de backup" onChange={(e) => importar(e.target.files?.[0])} />
          </div>
          <p className="mt-2 min-h-[1.2em] text-sm" role="status">{msgBackup}</p>
        </Bloco>
        <Bloco titulo="Sobre o Mapa do Tempo">
          <p className="text-sm text-marrom/75">O calendário da Ocupretar pra organizar sem se cobrar: tempo, dinheiro e um educativo gratuito. Mesma família do Adesivos Ocupretar e do Radar Clip.</p>
        </Bloco>
        </section>
        )}
      </main>



      {/* menu no formato do Adesivos: barra creme brilhante, ícones em contorno, botão central lima e avatar na ponta */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:inset-y-0 lg:left-0 lg:right-auto lg:items-center lg:px-5 lg:pb-0" aria-label="Áreas">
        <div className="flex h-[76px] w-full max-w-md items-center justify-between rounded-full border-2 border-white px-4 shadow-[0_18px_40px_-16px_rgb(84_20_44/.45)] lg:h-auto lg:w-[84px] lg:flex-col lg:gap-5 lg:px-0 lg:py-6"
          style={{ background: 'radial-gradient(120% 140% at 50% 0%, #ffffff 0%, #f6f2e6 55%, #ece6d6 100%)' }}>
          <BotaoArea {...ABAS[0]} ativo={area === 'tempo'} onClick={() => irPara('tempo')} />
          <BotaoArea {...ABAS[1]} ativo={area === 'caixa'} onClick={() => irPara('caixa')} />
          <button onClick={() => setCaptura(true)} aria-label="Anotar" className="grid h-[64px] w-[64px] place-items-center rounded-full border-4 border-white bg-rosinha text-marrom shadow-[0_8px_20px_-8px_rgb(255_110_180/.8)] transition active:scale-95 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
            <Plus size={28} strokeWidth={2.4} />
          </button>
          <BotaoArea {...ABAS[2]} ativo={area === 'educativo'} onClick={() => irPara('educativo')} />
          <button onClick={() => irPara('conta')} aria-label={sessao ? `Conta e ajustes: ${sessao.nome ?? sessao.email}` : 'Conta e ajustes'} aria-current={area === 'conta' ? 'page' : undefined}
            className="grid h-12 w-12 place-items-center rounded-full border-2 border-marrom text-[16px] font-bold text-marrom focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none"
            style={{ background: sessao || area === 'conta' ? 'var(--mes-suave)' : 'transparent' }}>
            {sessao ? (sessao.nome ?? sessao.email).slice(0, 1).toUpperCase() : <User size={20} />}
          </button>
        </div>
      </nav>

      {entrando && <Entrar onFechar={() => setEntrando(false)} onEntrar={async (e, p) => { await fazerLogin(e, p); setEntrando(false) }} />}

      {captura && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(40_20_5/.5)]" onClick={(e) => { if (e.target === e.currentTarget) setCaptura(false) }} onKeyDown={(e) => { if (e.key === 'Escape') setCaptura(false) }}>
          <div role="dialog" aria-modal="true" aria-label="Adicionar rápido" className="w-full max-w-md rounded-t-[28px] bg-creme p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-extrabold">O que vai anotar?</h2>
              <button className="btn-mini !px-2" aria-label="Fechar" autoFocus onClick={() => setCaptura(false)}><X size={18} /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([
                ['Gasto ou entrada', Wallet, '#e84e1b', () => irPara('caixa', 'novo-lancamento')],
                ['Marco', CalendarPlus, '#14a8dc', () => irPara('tempo', 'novo-marco')],
                ['Ideia', Lightbulb, '#f5b819', () => irPara('tempo', 'nova-ideia')],
              ] as const).map(([nome, I, cor, f]) => (
                <button key={nome} onClick={() => { setCaptura(false); f() }} className="flex flex-col items-center gap-2 rounded-[20px] bg-white p-4 text-sm font-bold focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
                  <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: cor + '33', color: cor === '#f5b819' ? '#683c11' : cor }}><I size={22} /></span>
                  {nome}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  )
}

/** bloco que abre e fecha, com + e − */
function Bloco({ titulo, children, id, abertoInicial = false }: { titulo: string; children: React.ReactNode; id?: string; abertoInicial?: boolean }) {
  const [aberto, setAberto] = useState(abertoInicial)
  return (
    <section id={id} className="scroll-mt-4 rounded-[20px] bg-cinza">
      <button onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="flex w-full items-center justify-between rounded-[20px] px-5 py-4 text-left text-[17px] font-bold focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
        {titulo}
        <span className="grid h-8 w-8 place-items-center rounded-full border-[1.5px] border-marrom">{aberto ? <Minus size={16} /> : <Plus size={16} />}</span>
      </button>
      {aberto && <div className="px-5 pb-5">{children}</div>}
    </section>
  )
}

function BotaoArea({ nome, Icone, ativo, onClick }: { nome: string; Icone: typeof Wallet; ativo: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={nome} aria-current={ativo ? 'page' : undefined}
      className={`grid h-12 w-12 place-items-center rounded-full text-marrom transition focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${ativo ? 'bg-[var(--mes-suave)]' : 'hover:bg-black/5'}`}>
      <Icone size={24} strokeWidth={ativo ? 2.4 : 1.9} />
    </button>
  )
}

function StatusSync({ estado }: { estado: EstadoSync }) {
  const t: Record<EstadoSync, string> = { fora: '', carregando: 'Buscando seus dados…', salvando: 'Salvando…', salvo: 'Tudo salvo na conta', 'sem-rede': 'Sem conexão agora. Salva neste aparelho e sobe quando a rede voltar.' }
  return <p className="inline-flex items-center gap-1.5 text-sm font-semibold" role="status">{estado === 'sem-rede' ? <CloudOff size={16} /> : <Cloud size={16} />} {t[estado]}</p>
}

function Entrar({ onFechar, onEntrar }: { onFechar: () => void; onEntrar: (email: string, senha: string) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [msg, setMsg] = useState('')
  const [indo, setIndo] = useState(false)
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(40_20_5/.5)] sm:items-center" onClick={(e) => { if (e.target === e.currentTarget) onFechar() }} onKeyDown={(e) => { if (e.key === 'Escape') onFechar() }}>
      <form role="dialog" aria-modal="true" aria-label="Entrar" className="w-full max-w-md space-y-4 rounded-t-[28px] bg-creme p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[28px]"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!email.trim() || !senha) return setMsg('Preenche e-mail e senha.')
          setIndo(true); setMsg('')
          try { await onEntrar(email.trim(), senha) } catch (err) { setMsg(err instanceof Error ? err.message : 'Não deu pra entrar agora.') } finally { setIndo(false) }
        }}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Entrar</h2>
          <button type="button" className="btn-mini !px-2" aria-label="Fechar" onClick={onFechar}><X size={18} /></button>
        </div>
        <p className="text-sm text-marrom/75">Use a mesma conta do Adesivos Ocupretar. O que você já anotou aqui vai junto pra conta.</p>
        <div>
          <label className="rotulo" htmlFor="e-email">E-mail</label>
          <input id="e-email" className="campo" type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="rotulo" htmlFor="e-senha">Senha</label>
          <input id="e-senha" className="campo" type="password" autoComplete="current-password" placeholder="Sua senha" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {msg && <p className="text-sm font-semibold text-laranja" role="alert">{msg}</p>}
        <button className="btn btn-largo" type="submit" disabled={indo}>{indo ? 'Entrando…' : 'Entrar'}</button>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <a className="link" href={URL_CRIAR_CONTA} target="_blank" rel="noreferrer">Criar conta</a>
          <a className="link" href={URL_CRIAR_CONTA} target="_blank" rel="noreferrer">Esqueci minha senha</a>
        </div>
        <p className="text-xs text-marrom/60">A conta Ocupretar é criada no Adesivos Ocupretar e vale pros dois apps.</p>
      </form>
    </div>
  )
}
