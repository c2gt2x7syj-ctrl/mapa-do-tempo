import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Camera, Check, Copy, Download, Instagram, LogIn, LogOut, MessageCircle, Send, Share2, User, UserPlus } from 'lucide-react'
import { baixar, cartaoStories, compartilharImagem, fotoQuadrada } from '../lib/cartao'
import { FRASES } from './Cabecalho'
import { Folha } from './ui'
import type { Dados } from '../types'
import { GUIAS } from '../content/guias'
import { hoje } from '../lib/util'

const LINK = 'https://mapa.ocupretar.com.br/?convite=1'
const TEXTO = 'Tô usando o Mapa do Tempo, da Ocupretar, pra organizar o mês, o dinheiro e aprender umas coisas no caminho. É gratuito e funciona no celular:'

/** convite: compartilhar do próprio celular, WhatsApp ou copiar o link */
export async function convidar(): Promise<'compartilhado' | 'copiado' | 'nada'> {
  try {
    if (navigator.share) { await navigator.share({ title: 'Mapa do Tempo', text: TEXTO, url: LINK }); return 'compartilhado' }
  } catch (e) { if ((e as Error)?.name === 'AbortError') return 'nada' }
  try { await navigator.clipboard.writeText(`${TEXTO} ${LINK}`); return 'copiado' } catch { return 'nada' }
}

/** topo do perfil: avatar, nome, situação da conta e números do seu Mapa */
export function Perfil({ dados, alterar, nome, email, status, onEntrar, onSair }: {
  dados: Dados; alterar: (fn: (d: Dados) => Dados) => void; nome?: string; email?: string; status?: React.ReactNode; onEntrar: () => void; onSair: () => void
}) {
  const refFoto = useRef<HTMLInputElement>(null)
  const [msgFoto, setMsgFoto] = useState('')
  const [stories, setStories] = useState(false)
  const foto = dados.perfil?.foto
  const escolher = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return setMsgFoto('Escolha uma imagem.')
    try {
      const url = await fotoQuadrada(f)
      alterar((d) => ({ ...d, perfil: { ...(d.perfil ?? {}), foto: url } }))
      setMsgFoto('')
    } catch { setMsgFoto('Não consegui abrir essa imagem. Tente outra.') }
  }
  const h = hoje()
  const mes = h.slice(0, 7)
  const proximos = dados.marcos.filter((m) => !m.feito && m.data >= h).length
  const doMes = dados.marcos.filter((m) => m.data.startsWith(mes)).length
  const lidos = GUIAS.filter((g) => dados.lidos.includes(g.id)).length
  const quem = nome || (email ? email.split('@')[0] : '')
  const inicial = (quem || '?').slice(0, 1).toUpperCase()

  return (
    <section aria-label="Seu perfil" className="overflow-hidden rounded-[28px] bg-cinza">
      {/* faixa com o degradê do mês */}
      <div className="relative h-24" style={{ background: 'linear-gradient(120deg, var(--mes-a), var(--mes-b) 55%, var(--mes-c))' }}>
        <span aria-hidden className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/25" />
        <span aria-hidden className="absolute bottom-3 right-16 h-8 w-8 rotate-45 rounded-[6px] bg-white/25" />
        <div className="absolute right-3 top-3"><BotaoConvidar /></div>
      </div>
      <div className="relative -mt-12 px-5 pb-5">
        <div className="flex items-end gap-3">
          <button onClick={() => refFoto.current?.click()} aria-label={foto ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'} className="group relative h-24 w-24 shrink-0 rounded-full focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
            {foto
              ? <img src={foto} alt="" className="h-24 w-24 rounded-full border-4 border-cinza object-cover" />
              : <span className="grid h-24 w-24 place-items-center rounded-full border-4 border-cinza text-[38px] font-black mes-cheio">{quem ? inicial : <User size={40} />}</span>}
            <span className="absolute -bottom-0.5 -right-0.5 grid h-9 w-9 place-items-center rounded-full border-[3px] border-cinza bg-marrom text-creme transition group-hover:scale-110"><Camera size={15} /></span>
          </button>
          <input ref={refFoto} type="file" accept="image/*" className="sr-only" aria-label="Foto de perfil" onChange={(e) => { escolher(e.target.files?.[0]); e.target.value = '' }} />
          {foto && <button className="mb-1 text-[13px] font-semibold text-marrom/60 underline-offset-2 hover:underline" onClick={() => alterar((d) => ({ ...d, perfil: { ...(d.perfil ?? {}), foto: undefined } }))}>Tirar foto</button>}
        </div>
        {msgFoto && <p className="mt-2 text-[13px] font-semibold text-laranja" role="alert">{msgFoto}</p>}
        <h2 className="mt-3 text-[24px] font-bold leading-tight tracking-[-0.02em]">{quem ? `Oi, ${quem.split(' ')[0]}` : 'Seu Mapa'}</h2>
        <p className="mt-0.5 text-[14px] text-marrom/70">{email ?? 'Sem conta: seus dados ficam só neste aparelho.'}</p>
        {status && <div className="mt-2">{status}</div>}

        {/* números */}
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {([['No mês', doMes], ['Pela frente', proximos], ['Guias lidos', `${lidos}/${GUIAS.length}`]] as const).map(([rotulo, valor]) => (
            <div key={rotulo} className="rounded-[16px] bg-white px-3 py-2.5">
              <dt className="mono text-[9.5px] uppercase tracking-[.06em] text-marrom/55">{rotulo}</dt>
              <dd className="mt-0.5 text-[22px] font-bold leading-none tracking-[-0.02em]">{valor}</dd>
            </div>
          ))}
        </dl>

        <button onClick={() => setStories(true)} className="mt-3 flex w-full items-center gap-3 rounded-[18px] p-2 pr-4 text-left transition active:scale-[.99]" style={{ background: 'linear-gradient(120deg, var(--mes-a), var(--mes-b) 60%, var(--mes-c))' }}>
          <span className="grid h-12 w-9 shrink-0 place-items-center rounded-[10px] bg-white/80"><Instagram size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold leading-tight">Card pros stories</span>
            <span className="block text-[12px] text-marrom/75">Seu mês no Mapa, com sua foto. Pronto pra postar.</span>
          </span>
          <ArrowRight size={18} />
        </button>

        <div className="mt-4 flex flex-wrap gap-2">
          {email ? (
            <button className="btn-claro" onClick={onSair}><LogOut size={16} /> Sair da conta</button>
          ) : (
            <button className="btn" onClick={onEntrar}><LogIn size={16} /> Entrar com a conta Ocupretar</button>
          )}
        </div>
        {stories && <FolhaStories dados={dados} nome={quem} onFechar={() => setStories(false)} />}
        <p className="mt-2 text-[12px] text-marrom/60">{email ? 'É a mesma conta do Adesivos Ocupretar. Ao sair, os dados continuam aqui e na conta.' : 'É a mesma conta do Adesivos Ocupretar: seus dados em qualquer aparelho.'}</p>
      </div>
    </section>
  )
}

/** cartão de convite (lima, como as etiquetas da família Ocupretar) */
export function CartaoConvite() {
  const [msg, setMsg] = useState('')
  const [copiado, setCopiado] = useState(false)
  return (
    <section aria-labelledby="t-convite" className="relative overflow-hidden rounded-[28px] bg-lima p-5">
      <span aria-hidden className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/35" />
      <span aria-hidden className="absolute bottom-4 right-6 h-10 w-10 rotate-45 rounded-[8px] bg-white/30" />
      <div className="relative">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-marrom text-lima"><UserPlus size={20} /></span>
        <h2 id="t-convite" className="mt-3 text-[22px] font-bold leading-tight tracking-[-0.02em]">Chama quem vive de projeto também</h2>
        <p className="mt-1 max-w-[34ch] text-[14px] leading-snug text-marrom/80">O Mapa é gratuito. Manda pra quem tá com o mês na cabeça e o dinheiro no susto.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="inline-flex h-11 items-center gap-2 rounded-full bg-marrom px-5 text-[14px] font-bold text-creme active:scale-[.98]" onClick={async () => {
            const r = await convidar()
            setMsg(r === 'copiado' ? 'Link copiado. É só colar na conversa.' : r === 'compartilhado' ? 'Valeu por espalhar!' : '')
          }}><Send size={16} /> Convidar amigos</button>
          <a className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-bold" href={`https://wa.me/?text=${encodeURIComponent(`${TEXTO} ${LINK}`)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
          <button className="inline-flex h-11 items-center gap-2 rounded-full bg-white/70 px-4 text-[14px] font-bold" onClick={async () => {
            try { await navigator.clipboard.writeText(LINK); setCopiado(true); setTimeout(() => setCopiado(false), 1800) } catch { setMsg(LINK) }
          }}>{copiado ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar link</>}</button>
        </div>
        {msg && <p className="mt-2 break-all text-[13px] font-semibold" role="status">{msg}</p>}
      </div>
    </section>
  )
}

/** botão de convite no canto do degradê: vidro claro, ícone de compartilhar */
export function BotaoConvidar() {
  const [ok, setOk] = useState(false)
  return (
    <button onClick={async () => { const r = await convidar(); if (r !== 'nada') { setOk(true); setTimeout(() => setOk(false), 1800) } }}
      aria-label="Convidar amigos para o Mapa"
      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/75 pl-3 pr-4 text-[13px] font-bold shadow-[0_6px_16px_-10px_rgb(84_20_44/.6)] backdrop-blur transition hover:bg-white active:scale-[.97] focus-visible:shadow-[var(--ocp-foco)] focus-visible:outline-none">
      {ok ? <Check size={16} /> : <Share2 size={16} />} {ok ? 'Link pronto' : 'Convidar'}
    </button>
  )
}

/** prévia do card de stories, com compartilhar e baixar */
function FolhaStories({ dados, nome, onFechar }: { dados: Dados; nome?: string; onFechar: () => void }) {
  const [blob, setBlob] = useState<Blob | null>(null)
  const [url, setUrl] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    let vivo = true, u = ''
    cartaoStories(dados, { nome, frase: FRASES[Number(hoje().slice(5, 7)) - 1] }).then((b) => {
      if (!vivo) return
      u = URL.createObjectURL(b); setBlob(b); setUrl(u)
    }).catch(() => setMsg('Não consegui montar o card agora.'))
    return () => { vivo = false; if (u) URL.revokeObjectURL(u) }
  }, [dados, nome])
  return (
    <Folha titulo="Card pros stories" onFechar={onFechar}>
      <div className="space-y-4">
        <div className="mx-auto w-[min(260px,62vw)] overflow-hidden rounded-[22px] bg-cinza shadow-[0_18px_40px_-20px_rgb(84_20_44/.6)]" style={{ aspectRatio: '9 / 16' }}>
          {url ? <img src={url} alt="Prévia do card com seu mês no Mapa do Tempo" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-sm text-marrom/60">Montando…</div>}
        </div>
        <p className="text-center text-[13px] text-marrom/70">No celular, toque em Compartilhar e escolha Instagram › Stories. {dados.perfil?.foto ? '' : 'Dica: coloque sua foto no perfil antes.'}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button className="btn" disabled={!blob} onClick={async () => { if (!blob) return; const r = await compartilharImagem(blob); setMsg(r === 'baixado' ? 'Imagem salva. É só subir nos stories.' : '') }}><Share2 size={16} /> Compartilhar</button>
          <button className="btn-claro" disabled={!blob} onClick={() => blob && baixar(blob)}><Download size={16} /> Baixar imagem</button>
        </div>
        {msg && <p className="text-center text-[13px] font-semibold" role="status">{msg}</p>}
      </div>
    </Folha>
  )
}
