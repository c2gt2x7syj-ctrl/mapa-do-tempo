import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarDays, Download, GraduationCap, Upload, Wallet } from 'lucide-react'
import type { Area, Ciclo, Intencao, Painel } from './types'
import { Cabecalho } from './components/Cabecalho'
import Tempo from './areas/Tempo'
import Caixa from './areas/Caixa'
import Educativo from './areas/Educativo'
import { exportarJson, lerBackup, useDados } from './lib/store'
import { cicloAtual } from './lib/util'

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
    <div className="mx-auto max-w-3xl px-3 pb-32 pt-3">
      <Cabecalho ciclo={ciclo} setCiclo={setCiclo} />

      <main className="mt-8">
        {area === 'tempo' && <Tempo dados={dados} alterar={alterar} ciclo={ciclo} setCiclo={setCiclo} intencao={intencao} irPara={irPara} />}
        {area === 'caixa' && <Caixa dados={dados} alterar={alterar} ciclo={ciclo} intencao={intencao} />}
        {area === 'educativo' && <Educativo dados={dados} alterar={alterar} ciclo={ciclo} irPara={irPara} />}
      </main>

      <footer className="mt-14 border-t-2 border-marrom/20 pt-6">
        <h2 className="titulo mb-2 text-2xl">Seus dados</h2>
        <p className="mb-3 max-w-prose text-sm text-marrom/80">Tudo fica guardado só neste navegador, sem conta e sem servidor. Baixe um backup de vez em quando, e use o mesmo arquivo para levar tudo para outro aparelho.</p>
        {erroSalvar && <p className="mb-3 rounded-lg bg-laranja/15 p-3 text-sm font-semibold text-laranja" role="alert">Não consegui salvar neste navegador (armazenamento cheio ou bloqueado). Baixe o backup agora.</p>}
        <div className="flex flex-wrap gap-3">
          <button className="btn-claro" onClick={() => { exportarJson(dados); setMsgBackup('Backup baixado.') }}><Download size={16} /> Exportar backup</button>
          <button className="btn-claro" onClick={() => refArquivo.current?.click()}><Upload size={16} /> Importar backup</button>
          <input ref={refArquivo} type="file" accept="application/json,.json" className="sr-only" aria-label="Arquivo de backup" onChange={(e) => importar(e.target.files?.[0])} />
        </div>
        <p className="mt-3 min-h-[1.2em] text-sm" role="status">{msgBackup}</p>
        <p className="mt-6 font-display text-3xl uppercase text-marrom/80">ocupretar</p>
        <p className="text-xs text-marrom/60">Um produto Ocupretar, da mesma família do Adesivos Ocupretar e do Radar Clip.</p>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]" aria-label="Áreas">
        <div className="grid w-full max-w-md grid-cols-3 gap-1 rounded-[22px] bg-marrom/95 p-1.5 shadow-[0_14px_34px_-12px_rgb(60_30_5/.6)] backdrop-blur">
          {ABAS.map(({ id, nome, Icone }) => (
            <button key={id} onClick={() => irPara(id)} aria-current={area === id ? 'page' : undefined} className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[12px] font-bold transition focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none ${area === id ? 'bg-creme text-marrom' : 'text-creme/75 hover:text-creme'}`}>
              <Icone size={19} />
              {nome}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
