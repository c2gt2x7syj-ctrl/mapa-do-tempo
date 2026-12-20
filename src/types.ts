export type Forma = 'circulo' | 'losango' | 'quadrado'
export type Area = 'tempo' | 'caixa' | 'educativo' | 'conta'

/** ciclo = mês no formato YYYY-MM */
export type Ciclo = string

export type TipoMarco = 'projeto' | 'reuniao' | 'lancamento' | 'viagem' | 'pausa' | 'imposto' | 'vencimento'

export interface Marco {
  id: string
  titulo: string
  data: string // YYYY-MM-DD
  tipo: TipoMarco
  impactaCaixa: boolean
  feito?: boolean
  /** HH:MM (sem hora = dia inteiro) */
  hora?: string
  horaFim?: string
  /** lembrete em minutos antes (da hora do evento ou das 9h, se for o dia inteiro); vazio = sem */
  alarme?: number
  /** link da reunião (Google Meet, Zoom…) */
  link?: string
  local?: string
  notas?: string
  /** veio de outro app (link de agenda ou Notion): o Mapa atualiza sozinho */
  origem?: { fonteId: string; uid: string; url?: string }
}

/** agenda ou app de onde o Mapa puxa eventos e prazos */
export interface Fonte {
  id: string
  tipo: 'ics' | 'notion'
  nome: string
  /** link da agenda (ics) */
  url?: string
  /** banco do Notion (id) e coluna de data escolhida */
  banco?: string
  coluna?: string
  ultima?: string // ISO da última atualização
  erro?: string
  total?: number
}

export interface Prioridade {
  id: string
  ciclo: Ciclo
  texto: string
  forma: Forma
  feito: boolean
}

export type TipoLanc = 'entrada' | 'saida_fixa' | 'saida_variavel' | 'reserva'
export type StatusLanc = 'previsto' | 'pago' | 'recebido'

export interface Lancamento {
  id: string
  tipo: TipoLanc
  categoria: string
  valor: number
  data: string // YYYY-MM-DD
  status: StatusLanc
  marcoId?: string
}

export interface Fechamento {
  fechadoEm: string
  nota: string
}

export interface Dados {
  versao: 1
  marcos: Marco[]
  prioridades: Prioridade[]
  /** tom do dia: YYYY-MM-DD -> forma */
  dias: Record<string, Forma>
  lancamentos: Lancamento[]
  tetos: Record<Ciclo, number>
  fechamentos: Record<Ciclo, Fechamento>
  /** guias marcados como lidos */
  lidos: string[]
  /** espaço de ideias: anotações rápidas */
  ideias: Ideia[]
  /** metas de poupança do ano (ex.: 5, 10, 15 e 20 mil) e o que já estava guardado antes */
  metas: { jaGuardado: number; valores: number[] }
  /** caixinhas de objetivos (sofá, mesa…) */
  caixinhas: Caixinha[]
  /** dinheiro entrando, saindo ou mudando de caixinha */
  movimentos: Movimento[]
  /** agendas e apps conectados (prazos e reuniões entram sozinhos) */
  fontes: Fonte[]
  /** foto de perfil (JPEG 320 px em data URL) */
  perfil?: { foto?: string }
}

export interface Caixinha {
  id: string
  nome: string
  meta: number
  criado: string
}

/** guardar: só `para`; gastar: só `de`; mover: `de` e `para` */
export interface Movimento {
  id: string
  data: string // YYYY-MM-DD
  valor: number
  de?: string
  para?: string
  obs?: string
}

export interface Ideia {
  id: string
  texto: string
  criado: string // ISO com hora
}

/** Intenção de navegação vinda de um botão de ação do Educativo */
export type Painel =
  | 'novo-lancamento'
  | 'teto'
  | 'fechamento'
  | 'nova-prioridade'
  | 'novo-marco'
  | 'copiar-fixos'
  | 'nova-ideia'
  | 'hoje'
  | 'metas'
  | 'nova-caixinha'

export interface Intencao {
  area: Area
  painel?: Painel
  /** muda a cada clique para o efeito reagir mesmo repetindo o painel */
  n: number
}

/** Catálogo de conteúdos. `acesso` fica previsto para a futura camada de cursos; a interface ainda não o usa. */
export interface Guia {
  id: string
  trilha: string
  titulo: string
  gancho: string
  corpo: Bloco[]
  acao: { rotulo: string; area: Area; painel?: Painel }
  acesso?: 'livre' | 'pago'
}

export type Bloco =
  | { t: 'p'; texto: string }
  | { t: 'h'; texto: string }
  | { t: 'lista'; itens: string[] }
  | { t: 'criterio'; texto: string }
