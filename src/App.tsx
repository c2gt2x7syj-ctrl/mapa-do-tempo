import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarDays, Download, GraduationCap, Lightbulb, Minus, Plus, Upload, Wallet, X, CalendarPlus } from 'lucide-react'
import type { Area, Ciclo, Intencao, Painel } from './types'
import { Cabecalho } from './components/Cabecalho'
import Tempo from './areas/Tempo'
import Caixa from './areas/Caixa'
import Educativo from './areas/Educativo'
import { exportarJson, lerBackup, useDados } from './lib/store'
import { cicloAtual, parseCiclo } from './lib/util'
import { varsDoMes } from './lib/meses'

const ABAS: { id: Area; nome: string; Icone: typeof Wallet }[] = [
  { id: 'tempo', nome: 'Tempo', Icone: CalendarDays },
  { id: 'caixa', nome: 'Caixa', Icone: Wallet },
  { id: 'educativo', nome: 'Educativo', Icone: GraduationCap },
]

const AREAS: Area[] = ['tempo', 'caixa', 'educativo']
function areaDoHash(): Area {
  const a = window.location.hash.replace('#/', '') as Area
  return AREAS.includes(a) ? a : 'tempo'
}

export default function App() {
  const { dados, alterar, substituir, erroSalvar } = useDados()
  const [area, setArea] = useState<Area>(areaDoHash())
  const [ciclo, setCiclo] = useState<Ciclo>(cicloAtual())
  const [intencao, setIntencao] = useState<Intencao>({ area: 'tempo', n: 0 })
  const [msgBackup, setMsgBackup] = useState('')
  const refArquivo = useRef<HTMLInputElement>(null)
  const [captura, setCaptura] = useState(false)

  // a URL (#/tempo, #/caixa, #/educativo) acompanha a área: o botão voltar e links diretos funcionam
  useEffect(() => {
    const aoMudar = () => setArea(areaDoHash())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  const irPara = useCallback((a: Area, painel?: Painel) => {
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
    <div className="mx-auto max-w-3xl px-3 pb-32 pt-3">
      <Cabecalho ciclo={ciclo} setCiclo={setCiclo} />

      <main className="mt-8">
        {area === 'tempo' && <Tempo dados={dados} alterar={alterar} ciclo={ciclo} setCiclo={setCiclo} intencao={intencao} irPara={irPara} />}
        {area === 'caixa' && <Caixa dados={dados} alterar={alterar} ciclo={ciclo} intencao={intencao} />}
        {area === 'educativo' && <Educativo dados={dados} alterar={alterar} ciclo={ciclo} irPara={irPara} />}
      </main>

      <footer className="mt-14 space-y-2">
        {erroSalvar && <p className="rounded-[18px] bg-laranja/15 p-3 text-sm font-semibold text-laranja" role="alert">Não consegui salvar neste navegador (armazenamento cheio ou bloqueado). Baixe o backup agora.</p>}
        <Bloco titulo="Seus dados">
          <p className="mb-3 text-sm text-marrom/75">Tudo fica só neste navegador, sem conta e sem servidor. Baixe um backup de vez em quando; o mesmo arquivo leva tudo para outro aparelho.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-claro" onClick={() => { exportarJson(dados); setMsgBackup('Backup baixado.') }}><Download size={16} /> Exportar backup</button>
            <button className="btn-claro" onClick={() => refArquivo.current?.click()}><Upload size={16} /> Importar backup</button>
            <input ref={refArquivo} type="file" accept="application/json,.json" className="sr-only" aria-label="Arquivo de backup" onChange={(e) => importar(e.target.files?.[0])} />
          </div>
          <p className="mt-2 min-h-[1.2em] text-sm" role="status">{msgBackup}</p>
        </Bloco>
        <Bloco titulo="Sobre o Mapa do Tempo">
          <p className="text-sm text-marrom/75">O calendário da Ocupretar para organizar sem pressionar: tempo, caixa e um educativo gratuito. Da mesma família do Adesivos Ocupretar e do Radar Clip.</p>
        </Bloco>
        <p className="pt-4 font-display text-3xl uppercase text-marrom/80">ocupretar</p>
      </footer>

      {/* menu flutuante no formato do Adesivos: botões redondos + pílula de criar em degradê */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))]" aria-label="Áreas">
        {ABAS.slice(0, 2).map((a) => <BotaoArea key={a.id} {...a} ativo={area === a.id} onClick={() => irPara(a.id)} />)}
        <button onClick={() => setCaptura(true)} aria-label="Anotar" className="flex h-[60px] items-center gap-3 rounded-full border-[3px] border-white pl-6 pr-1.5 text-[16px] font-bold text-marrom shadow-[var(--ocp-sombra-flutua)] transition active:scale-95 focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none"
          style={{ background: 'radial-gradient(60% 120% at 72% 50%, #ceff00 0%, transparent 70%), linear-gradient(90deg, #08c8ee 0%, #9ff2ff 35%, #ffd0e8 100%)' }}>
          Anotar
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white"><Plus size={20} /></span>
        </button>
        {ABAS.slice(2).map((a) => <BotaoArea key={a.id} {...a} ativo={area === a.id} onClick={() => irPara(a.id)} />)}
      </nav>

      {captura && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(40_20_5/.5)]" onClick={(e) => { if (e.target === e.currentTarget) setCaptura(false) }} onKeyDown={(e) => { if (e.key === 'Escape') setCaptura(false) }}>
          <div role="dialog" aria-modal="true" aria-label="Adicionar rápido" className="w-full max-w-md rounded-t-[28px] bg-creme p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-extrabold">O que você quer anotar?</h2>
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
function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return (
    <section className="rounded-[20px] bg-cinza">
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
      className={`grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full shadow-[var(--ocp-sombra-flutua)] transition focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${ativo ? 'mes-cheio ring-[3px] ring-white' : 'bg-marrom/55 text-creme backdrop-blur'}`}>
      <Icone size={20} />
    </button>
  )
}
