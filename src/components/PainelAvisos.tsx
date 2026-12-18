import { Bell, BellOff, Send } from 'lucide-react'
import type { Dados } from '../types'
import { gerarAvisos } from '../lib/avisos'
import { useAvisos } from '../lib/useAvisos'
import { hoje } from '../lib/util'

const OPCOES: [number, string][] = [[0, 'No dia'], [1, '1 dia antes'], [3, '3 dias antes'], [7, '1 semana antes']]

/** Liga os avisos de eventos e contas que estão chegando (chegam às 8h, horário de Brasília). */
export function PainelAvisos({ dados }: { dados: Dados }) {
  const { prefs, estado, msg, suporte, permissao, ligar, desligar, testar, alternarAntes } = useAvisos(dados)
  const ligado = prefs.ligado && permissao === 'granted'
  const proximo = gerarAvisos(dados, prefs.antes, hoje())[0]

  if (suporte === 'instalar') {
    return (
      <div className="space-y-2 text-sm text-marrom/80">
        <p>No iPhone, os avisos só funcionam com o Mapa na Tela de Início.</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Abra este site no Safari.</li>
          <li>Toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>.</li>
          <li>Abra o Mapa pelo ícone novo e volte aqui pra ligar os avisos.</li>
        </ol>
      </div>
    )
  }
  if (suporte === 'nao') return <p className="text-sm text-marrom/80">Este navegador não recebe avisos. No celular, use o Chrome (Android) ou o Mapa instalado na Tela de Início (iPhone).</p>

  return (
    <div className="space-y-4">
      <p className="text-sm text-marrom/80">Um aviso de manhã, por volta das 8h, quando um evento ou uma conta prevista estiver chegando. Tudo que cai no mesmo dia vem junto, num aviso só.</p>

      <fieldset>
        <legend className="rotulo mb-2">Quando avisar</legend>
        <div className="flex flex-wrap gap-2">
          {OPCOES.map(([n, nome]) => (
            <button key={n} type="button" className="filtro" aria-pressed={prefs.antes.includes(n)} onClick={() => alternarAntes(n)}>{nome}</button>
          ))}
        </div>
      </fieldset>

      {ligado ? (
        <div className="space-y-3">
          <p className="inline-flex items-center gap-2 text-sm font-semibold"><Bell size={16} /> Avisos ligados neste aparelho{estado === 'salvando' ? ' · atualizando…' : estado === 'erro' ? ' · sem conexão agora' : ''}</p>
          {proximo && <p className="text-sm text-marrom/75">Próximo: <b className="text-marrom">{proximo.titulo}</b>, na manhã de {proximo.dia.slice(8, 10)}/{proximo.dia.slice(5, 7)}.</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn-claro" onClick={testar}><Send size={16} /> Mandar um teste</button>
            <button className="btn-claro" onClick={desligar}><BellOff size={16} /> Desligar</button>
          </div>
        </div>
      ) : (
        <button className="btn" onClick={ligar} disabled={estado === 'ligando'}><Bell size={16} /> {estado === 'ligando' ? 'Ligando…' : 'Ligar avisos'}</button>
      )}
      {msg && <p className="text-sm font-semibold text-marrom" role="status">{msg}</p>}
      <p className="text-xs text-marrom/60">Os avisos valem para este aparelho. Em outro celular ou computador, ligue lá também.</p>
    </div>
  )
}
