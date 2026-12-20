/**
 * Roteiros dos vídeos animados do Educativo (um por guia, de 30 a 45 segundos).
 * Cada cena é desenhada em SVG/CSS pelo VideoGuia: leve, nítida e sem arquivo de vídeo.
 * `legenda` aparece na tela e é o texto da narração (voz do aparelho, opcional).
 */
interface Base { legenda: string; dur?: number; fundo?: string }
export type Cena = Base & (
  | { t: 'abre'; titulo: string; sub?: string; etiqueta?: string }
  | { t: 'lista'; titulo: string; itens: string[]; numerada?: boolean; cor?: string; passo?: number }
  | { t: 'calendario'; titulo: string; marcados: number[]; rotulos?: string[]; cores?: string[] }
  | { t: 'barras'; titulo: string; itens: { nome: string; valor: number; max?: number; rotulo?: string; cor?: string }[] }
  | { t: 'pote'; titulo: string; potes: { nome: string; cheio: number; rotulo?: string; cor?: string }[]; seta?: string }
  | { t: 'simbolos'; titulo: string; nomes: [string, string, string]; textos: [string, string, string] }
  | { t: 'degraus'; titulo: string; degraus: string[]; destaque?: number; nota?: string }
  | { t: 'criterio'; texto: string }
  | { t: 'fim'; texto: string }
)

const AZUL = '#14a8dc', OURO = '#f5b819', ROSA = '#ef5da0', LARANJA = '#e84e1b', OLIVA = '#95c11f', LAVANDA = '#c99aea'

export const VIDEOS: Record<string, Cena[]> = {
  'tirar-da-cabeca': [
    { t: 'abre', etiqueta: 'Começando', titulo: 'Tira da cabeça. Organiza depois.', legenda: 'Pendência solta pesa o dia inteiro, mesmo as pequenas.' },
    { t: 'lista', titulo: 'Dez minutos de despejada', itens: ['Pagar o DAS', 'Responder a Ju', 'Ideia de post', 'Revisar o deck', 'Marcar dentista'], legenda: 'Cronômetro ligado: escreve tudo, sem ordem e sem julgar.', dur: 6.5 },
    { t: 'calendario', titulo: 'Tem data? Vai pro calendário', marcados: [8, 15, 20], rotulos: ['DAS', 'Entrega', 'Dentista'], cores: [LARANJA, AZUL, ROSA], legenda: 'Pergunta só uma coisa: isso tem uma data que não depende de mim?', dur: 6.5 },
    { t: 'simbolos', titulo: 'O resto ganha um tom', nomes: ['É pra já', 'Um dia desses', 'Sem pressa'], textos: ['algo vence ou alguém espera', 'você quer, ainda desenhando', 'pode esperar sem prejuízo'], legenda: 'O que não tem dia fica na lista, com um tom em vez de uma nota.', dur: 6.5 },
    { t: 'criterio', texto: 'E se isso não for feito até o fim do mês? Alguém espera: círculo. Fico chateado: losango. Nada: quadrado.', legenda: 'Esse é o critério pra escolher o tom.', dur: 6.5 },
    { t: 'fim', texto: 'Marca o primeiro evento do mês.', legenda: 'Começa pelo que já tem data.' },
  ],
  'tres-prioridades': [
    { t: 'abre', etiqueta: 'Começando', titulo: 'Três. Só três.', sub: 'O limite é o que obriga a escolha a acontecer.', legenda: 'Quem tem dez prioridades tem zero.' },
    { t: 'calendario', titulo: 'Olha o que o mês já pede', marcados: [5, 12, 26], rotulos: ['Viagem', 'Entrega grande', 'Contas'], cores: [OLIVA, AZUL, OURO], legenda: 'A prioridade honesta costuma estar no que já ocupa o calendário.', dur: 6 },
    { t: 'lista', titulo: 'Uma trinca equilibrada', itens: ['Algo que gera dinheiro', 'Algo que sustenta você', 'Algo que é só seu'], numerada: true, legenda: 'Mistura tipos: se as três forem trabalho, o mês fecha bonito e você esgotado.', dur: 6.5 },
    { t: 'criterio', texto: 'Só fica a prioridade que você sabe dizer, numa frase, como vai saber que cumpriu.', legenda: '"Melhorar o portfólio" não passa. "Publicar três casos" passa.', dur: 6.5 },
    { t: 'fim', texto: 'Escolhe as três deste ciclo.', legenda: 'O que ficou de fora vai pra lista, sem sumir.' },
  ],
  'o-que-cortar': [
    { t: 'abre', etiqueta: 'Mês apertado', titulo: 'Cortar com ordem, não no escuro.', legenda: 'Cortar tudo um pouco tira o que importa e mantém o que ninguém escolheu.' },
    { t: 'lista', titulo: 'Três camadas, nesta ordem', itens: ['Duplicado ou esquecido', 'O que dá pra adiar sem custo', 'O que dá pra reduzir'], numerada: true, legenda: 'Primeiro assinaturas esquecidas, depois o que pode esperar, por último o que dá pra diminuir.', dur: 7 },
    { t: 'barras', titulo: 'Reduzir pesa menos que zerar', itens: [{ nome: 'Delivery antes', valor: 100, rotulo: 'R$ 600' }, { nome: 'Delivery agora', valor: 72, max: 100, rotulo: 'R$ 430', cor: OLIVA }, { nome: 'Lazer antes', valor: 60, max: 100, rotulo: 'R$ 360' }, { nome: 'Lazer agora', valor: 45, max: 100, rotulo: 'R$ 270', cor: OLIVA }], legenda: 'Baixar o teto de alguns itens em 20 a 30 por cento costuma bastar.', dur: 6.5 },
    { t: 'criterio', texto: 'Intocáveis primeiro: saúde, moradia, renda e o que tem multa ou juros.', legenda: 'Conta com multa sobe na fila, não desce.', dur: 6 },
    { t: 'fim', texto: 'Define o teto das variáveis.', legenda: 'Se mesmo cortando não fecha, o problema é de entrada: vale cobrar o que tem a receber.' },
  ],
  'teto-sem-culpa': [
    { t: 'abre', etiqueta: 'Mês apertado', titulo: 'Teto é combinado, não prova.', legenda: 'Passou do teto? É informação, não veredito.' },
    { t: 'barras', titulo: 'Média dos últimos meses', itens: [{ nome: 'Setembro', valor: 1800, rotulo: 'R$ 1.800' }, { nome: 'Outubro', valor: 2200, rotulo: 'R$ 2.200' }, { nome: 'Novembro', valor: 2000, rotulo: 'R$ 2.000' }, { nome: 'Teto', valor: 2000, rotulo: 'R$ 2.000', cor: OLIVA }], legenda: 'Soma as saídas variáveis de dois ou três meses e começa pela média.', dur: 6.5 },
    { t: 'lista', titulo: 'Teto só para o que varia', itens: ['Mercado', 'Lazer', 'Transporte', 'Compras'], legenda: 'Aluguel e internet não entram: eles já têm valor.' },
    { t: 'criterio', texto: 'Estourou dois meses por motivos diferentes? O teto está baixo. Sempre pelo mesmo motivo? O problema é aquele item.', legenda: 'Esse é o critério de revisão.', dur: 7 },
    { t: 'fim', texto: 'Define o teto deste mês.', legenda: 'A barra muda de cor como aviso, não como nota.' },
  ],
  'projeto-de-tras-pra-frente': [
    { t: 'abre', etiqueta: 'Projeto', titulo: 'Começa pela entrega.', sub: 'E volta no calendário.', legenda: 'Planejar a partir do início faz o fim virar surpresa.' },
    { t: 'calendario', titulo: 'De trás pra frente', marcados: [28, 21, 10], rotulos: ['Entrega', 'Revisão', 'Principal pronto'], cores: [AZUL, ROSA, OURO], legenda: 'Marca a entrega, volta uma semana pra revisão e mais duas pro principal.', dur: 7 },
    { t: 'calendario', titulo: 'E quando o dinheiro entra', marcados: [28, 8], rotulos: ['Entrega', 'Pagamento (mês seguinte)'], cores: [AZUL, OLIVA], legenda: 'O mês em que você mais trabalha pode ser o mês em que menos entra.', dur: 6 },
    { t: 'criterio', texto: 'Some o tempo real com revisão. Se não cabe sem derrubar uma prioridade, negocia prazo ou recusa.', legenda: 'Melhor saber agora do que na véspera.', dur: 6.5 },
    { t: 'fim', texto: 'Marca a entrega no calendário.', legenda: 'Com a data real.' },
  ],
  'viagem-cabe': [
    { t: 'abre', etiqueta: 'Viagem', titulo: 'A viagem cabe?', sub: 'Três contas antes de fechar.', legenda: 'Passagem e hospedagem são só parte do custo.' },
    { t: 'barras', titulo: 'Conta 1: o custo completo', itens: [{ nome: 'Transporte', valor: 900, rotulo: 'R$ 900' }, { nome: 'Hospedagem', valor: 1200, rotulo: 'R$ 1.200' }, { nome: 'Comida e passeios', valor: 800, rotulo: 'R$ 800' }, { nome: 'Folga de 15%', valor: 435, rotulo: 'R$ 435', cor: OURO }], legenda: 'Soma tudo e põe uma folga pro que não estava previsto.', dur: 7 },
    { t: 'pote', titulo: 'Conta 2: de onde sai', potes: [{ nome: 'Março', cheio: 0.7, rotulo: 'cabe' }, { nome: 'Abril', cheio: 0.95, rotulo: 'no limite', cor: LARANJA }], legenda: 'Parcelar não diminui o custo, só espalha. Olha o saldo de cada mês.', dur: 6.5 },
    { t: 'lista', titulo: 'Conta 3: a volta', itens: ['Fixas do mês seguinte reservadas', 'Uma entrada prevista na semana da volta'], legenda: 'As contas continuam chegando quando você volta.' },
    { t: 'criterio', texto: 'Cabe se for paga sem usar a reserva de emergência e sem estourar o teto. Se depende de "dar um jeito", ainda não cabe.', legenda: 'Esse é o critério pra fechar.', dur: 7 },
    { t: 'fim', texto: 'Lança a primeira despesa da viagem.', legenda: 'Ligada ao evento da viagem.' },
  ],
  'fechar-em-15-minutos': [
    { t: 'abre', etiqueta: 'Fechamento', titulo: 'Fechar o mês em 15 minutos.', legenda: 'Fechamento curto e regular vale mais do que faxina anual.' },
    { t: 'lista', titulo: 'O roteiro', itens: ['3 min: tudo lançado?', '4 min: a maior diferença', '4 min: por que aconteceu?', '4 min: uma mudança'], legenda: 'Confere, acha a maior diferença, entende o motivo e decide uma mudança.', dur: 7 },
    { t: 'barras', titulo: 'Olha só a linha que mais fugiu', itens: [{ nome: 'Mercado', valor: 105, max: 160, rotulo: '+5%' }, { nome: 'Transporte', valor: 98, max: 160, rotulo: '-2%' }, { nome: 'Delivery', valor: 155, max: 160, rotulo: '+55%', cor: LARANJA }], legenda: 'Diferença pequena em muita linha quase nunca importa.', dur: 6 },
    { t: 'criterio', texto: 'Muda uma coisa por ciclo. Cinco de uma vez e você não sabe o que funcionou.', legenda: 'Esse é o critério de ajuste.' },
    { t: 'fim', texto: 'Vai pro fechamento do ciclo.', legenda: 'O mês seguinte já começa com as fixas copiadas.' },
  ],
  'imposto-e-reserva': [
    { t: 'abre', etiqueta: 'Renda variável', titulo: 'Parte do que entra já tem dono.', legenda: 'Mês grande dá sensação de sobra. Uma parte ainda não é sua.' },
    { t: 'pote', titulo: 'Duas gavetas no dia da entrada', potes: [{ nome: 'Imposto', cheio: 0.55, cor: LARANJA }, { nome: 'Reserva', cheio: 0.35, cor: OLIVA }, { nome: 'Livre', cheio: 0.8, cor: AZUL }], legenda: 'Imposto cobre o que você já deve. Reserva cobre os meses fracos.', dur: 7 },
    { t: 'lista', titulo: 'Quanto separar', itens: ['Imposto: o percentual da sua contabilidade', 'Reserva: começa pequeno, tipo 5%'], legenda: 'No começo, o que importa é o hábito. O valor cresce com o tempo.' },
    { t: 'criterio', texto: 'Só é seu o que sobra depois da reserva e do imposto.', legenda: 'Saldo livre positivo só porque você não separou nada não está de verdade.' },
    { t: 'fim', texto: 'Lança uma reserva ou imposto.', legenda: 'E marca o vencimento do imposto como evento.' },
  ],
  'primeiro-dia-no-mapa': [
    { t: 'abre', etiqueta: 'Começando', titulo: 'Seu primeiro dia no Mapa.', sub: 'Cinco passos, um café.', legenda: 'Não precisa usar tudo hoje. Começa pelo que já existe na semana.' },
    { t: 'lista', titulo: 'O roteiro', itens: ['Eventos que já têm dia', 'Até três prioridades', 'Entradas e contas fixas', 'Um teto redondo', 'Ideias na língua lateral'], numerada: true, legenda: 'Datas, prioridades, fixas, teto e ideias. Nessa ordem.', dur: 8 },
    { t: 'calendario', titulo: 'De relance', marcados: [19, 22], rotulos: ['Próximo evento', 'Conta'], cores: [AZUL, OURO], legenda: 'Pronto quando você abre o Tempo e vê o próximo evento e o saldo livre.' },
    { t: 'criterio', texto: 'Caixinhas, metas e fechamento ficam pra quando o básico estiver rodando.', legenda: 'Um mês com eventos e fixas já é muito mais leve.' },
    { t: 'fim', texto: 'Marca o primeiro evento.', legenda: 'Com a conta Ocupretar, aparece em qualquer aparelho.' },
  ],
  'conta-atrasou': [
    { t: 'abre', etiqueta: 'Mês apertado', titulo: 'Atraso tem solução conhecida.', legenda: 'Ele cresce justamente no tempo em que ninguém mexe.' },
    { t: 'lista', titulo: 'Ordena por consequência', itens: ['Casa e trabalho', 'Juros mais altos', 'O que renegocia sem juros'], numerada: true, legenda: 'Primeiro o que protege casa e trabalho, depois o que mais cresce.', dur: 6.5 },
    { t: 'barras', titulo: 'A parcela precisa caber', itens: [{ nome: 'Saldo livre', valor: 100, rotulo: 'R$ 800' }, { nome: 'Parcela apertada', valor: 85, max: 100, rotulo: 'R$ 680', cor: LARANJA }, { nome: 'Parcela com folga', valor: 40, max: 100, rotulo: 'R$ 320', cor: OLIVA }], legenda: 'Pede a proposta por escrito antes de aceitar.', dur: 6.5 },
    { t: 'criterio', texto: 'Aceita a parcela que cabe com folga, mesmo que leve mais tempo.', legenda: 'Parcela apertada quebra no primeiro imprevisto.' },
    { t: 'fim', texto: 'Marca o vencimento.', legenda: 'Depois, cada parcela vira uma conta fixa com dia e valor.' },
  ],
  'cobrar-sem-constrangimento': [
    { t: 'abre', etiqueta: 'Projeto', titulo: 'Cobrar é parte do trabalho.', legenda: 'Não é um favor que você pede.' },
    { t: 'lista', titulo: 'Antes de começar', itens: ['Valor e datas por escrito', 'Cada pagamento vira evento', 'Entradas lançadas como previstas'], legenda: 'Combinar antes é o que deixa a cobrança leve.' },
    { t: 'calendario', titulo: 'No dia combinado', marcados: [10, 15, 17], rotulos: ['Lembrete gentil', '+3 dias úteis', 'Nova data por escrito'], cores: [AZUL, OURO, ROSA], legenda: 'Mensagem curta no mesmo dia, sem pedir desculpa e sem se explicar.', dur: 6.5 },
    { t: 'criterio', texto: 'Só conta como entrada o que tem data combinada por escrito.', legenda: 'Promessa sem data fica fora do saldo do mês.' },
    { t: 'fim', texto: 'Lança a entrada prevista.', legenda: 'E ajusta o teto se ela atrasar.' },
  ],
  'virada-do-ano': [
    { t: 'abre', etiqueta: 'Fechamento', titulo: 'O ano cabe em doze perguntas.', legenda: 'Antes de olhar pra frente, vale ver o que o ano mostrou.' },
    { t: 'lista', titulo: 'Olhando pra trás', itens: ['O mês mais leve', 'O mês que mais pesou', 'O gasto que faria de novo', 'Quanto guardou'], legenda: 'Os fechamentos do ano já guardam quase todas as respostas.', dur: 6.5 },
    { t: 'lista', titulo: 'Olhando pra frente', itens: ['Eventos que já têm data', 'O próximo degrau da meta', 'Uma caixinha que merece existir', 'Um mês mais vazio de propósito'], legenda: 'E o que você leva dos meses bons.', dur: 6.5 },
    { t: 'criterio', texto: 'Leva uma mudança de tempo e uma de dinheiro. Duas que acontecem valem mais que dez no papel.', legenda: 'Esse é o critério de escolha.' },
    { t: 'fim', texto: 'Ajusta as metas do ano.', legenda: 'E marca os primeiros eventos de janeiro.' },
  ],
  'metas-em-degraus': [
    { t: 'abre', etiqueta: 'Guardar', titulo: 'Uma escada, não um alvo distante.', legenda: 'Vinte mil assusta. Cinco mil parece possível. A conta é a mesma.' },
    { t: 'degraus', titulo: 'Os degraus', degraus: ['5 mil', '10 mil', '15 mil', '20 mil'], destaque: 0, nota: 'Você vê o próximo passo, não só o fim.', legenda: 'Cada degrau batido aparece no Caixa.', dur: 7 },
    { t: 'pote', titulo: 'O que conta como guardado', potes: [{ nome: 'Sobra do mês', cheio: 0.5, cor: AZUL }, { nome: 'Reservas', cheio: 0.65, cor: OLIVA }], seta: 'Imposto fica de fora: já tem dono.', legenda: 'Saldo livre que sobrou mais as reservas de poupança.', dur: 6.5 },
    { t: 'criterio', texto: 'Meta é a que você bate guardando um valor parecido todo mês. Se depende de um mês excepcional, é bônus.', legenda: 'Média dos meses vezes doze: esse é o degrau realista.', dur: 7 },
    { t: 'fim', texto: 'Vê as metas do ano.', legenda: 'A vida mudou? Muda os números também.' },
  ],
  'caixinhas-por-objetivo': [
    { t: 'abre', etiqueta: 'Guardar', titulo: 'Dinheiro com nome resiste mais.', legenda: 'Um bolo guardado sem nome some sem você perceber.' },
    { t: 'pote', titulo: 'Uma caixinha por objetivo', potes: [{ nome: 'Sofá', cheio: 0.6, rotulo: 'R$ 1.800 / 3.000', cor: ROSA }, { nome: 'Mesa', cheio: 0.9, rotulo: 'R$ 900 / 1.000', cor: OURO }, { nome: 'Viagem', cheio: 0.25, rotulo: 'R$ 1.000 / 4.000', cor: AZUL }], legenda: 'Cada uma com meta e quanto falta.', dur: 7 },
    { t: 'lista', titulo: 'Três gestos', itens: ['Guardar: separa pra ela', 'Gastar: comprou, registra o real', 'Mover: sobrou? passa pra outra'], legenda: 'A mesa saiu mais barata? Move a sobra pro sofá.', dur: 6.5 },
    { t: 'criterio', texto: 'Sobrou dinheiro? Vai primeiro pra caixinha com data mais perto. Sem data, pra que está mais perto de completar.', legenda: 'De três a cinco caixinhas abertas funciona bem.', dur: 7 },
    { t: 'fim', texto: 'Cria uma caixinha.', legenda: 'As outras ideias esperam na língua de ideias.' },
  ],
  'reserva-de-emergencia': [
    { t: 'abre', etiqueta: 'Guardar', titulo: 'Um mês fraco é só um mês fraco.', legenda: 'A reserva é a base pra quem tem renda que oscila.' },
    { t: 'degraus', titulo: 'Quanto juntar', degraus: ['3 meses', '4 meses', '5 meses', '6 meses'], destaque: 3, nota: 'Renda variável costuma mirar no mais alto.', legenda: 'Uma referência comum: de três a seis meses dos seus gastos fixos.', dur: 7 },
    { t: 'lista', titulo: 'Montando sem sufoco', itens: ['Um percentual de cada entrada', 'Mês bom: aumenta', 'Mês fraco: mantém o mínimo', 'Num lugar separado e de resgate rápido'], legenda: 'Separa no dia em que o dinheiro cai.', dur: 7 },
    { t: 'criterio', texto: 'Emergência é inesperado e necessário: saúde, casa, trabalho parado. Viagem e promoção têm caixinha própria.', legenda: 'Esse é o critério de uso.', dur: 7 },
    { t: 'fim', texto: 'Lança a primeira reserva.', legenda: 'Usou? Tudo bem. Volta ao mínimo no mês seguinte.' },
  ],
  'semana-que-cabe': [
    { t: 'abre', etiqueta: 'Tempo e descanso', titulo: 'Dez minutos na segunda.', legenda: 'O mês dá a direção, mas é na semana que as coisas acontecem.' },
    { t: 'lista', titulo: 'Os dez minutos', itens: ['Olha os pontinhos da semana', 'O que precisa estar pronto antes?', 'Dá um tom a cada dia', 'Cabe alguma prioridade?'], legenda: 'Evita que o evento de quinta te pegue na quarta à noite.', dur: 7 },
    { t: 'simbolos', titulo: 'Equilibra os tons', nomes: ['Dia cheio', 'Dia de criar', 'Dia leve'], textos: ['compromissos que não mudam', 'desenhar, pensar com calma', 'pendências pequenas ou descanso'], legenda: 'Deixa pelo menos meio dia vazio: vira folga ou prioridade.', dur: 6.5 },
    { t: 'criterio', texto: 'Mais de três dias em círculo? Alguma coisa muda de semana. Escolhe a que menos sofre com o adiamento.', legenda: 'Esse é o critério de semana cheia.', dur: 7 },
    { t: 'fim', texto: 'Abre a semana de hoje.', legenda: 'Na aba Tempo, logo no começo.' },
  ],
  'descanso-e-marco': [
    { t: 'abre', etiqueta: 'Tempo e descanso', titulo: 'Pausa marcada é pausa que acontece.', legenda: 'O que não está no calendário perde pro que está.' },
    { t: 'calendario', titulo: 'Três tamanhos de pausa', marcados: [10, 17, 24, 27, 28], rotulos: ['Tarde livre', 'Fim de semana', 'Dias seguidos'], cores: [LAVANDA, LAVANDA, LAVANDA, OLIVA, OLIVA], legenda: 'Uma tarde por semana, um fim de semana por mês, alguns dias seguidos de vez em quando.', dur: 7 },
    { t: 'criterio', texto: 'Apareceu algo em cima da pausa? Trata como entrega: só muda se precisar, e já remarca.', legenda: 'Esse é o critério de proteção.' },
    { t: 'fim', texto: 'Marca uma pausa.', legenda: 'Pausa não precisa render. É pra você voltar inteiro.' },
  ],
  'ideias-sem-pressa': [
    { t: 'abre', etiqueta: 'Tempo e descanso', titulo: 'Anotar libera a cabeça.', legenda: 'A língua de ideias não precisa ser organizada.' },
    { t: 'lista', titulo: 'Quatro destinos', itens: ['Virou data: evento', 'Virou foco: prioridade', 'Tem custo: caixinha', 'Ainda não: fica na lista'], legenda: 'Uma vez por ciclo, passa os olhos e decide o destino de cada uma.', dur: 7 },
    { t: 'criterio', texto: 'Passou três revisões sem mudar e você não sente falta? Pode apagar. Sente falta? Merece uma data.', legenda: 'Esse é o critério de limpeza.', dur: 6.5 },
    { t: 'fim', texto: 'Abre a língua de ideias.', legenda: 'Bom momento: o fechamento do ciclo.' },
  ],
  'tom-do-dia': [
    { t: 'abre', etiqueta: 'Tempo e descanso', titulo: 'Nem todo dia rende igual.', legenda: 'Os três símbolos também servem pros dias.' },
    { t: 'simbolos', titulo: 'Como o dia está', nomes: ['Círculo', 'Losango', 'Quadrado'], textos: ['muita coisa, compromisso fixo', 'dia de criar e pensar', 'dia leve ou de descanso'], legenda: 'Ajuda a não marcar uma entrega pesada num dia que já nasceu cheio.', dur: 7 },
    { t: 'calendario', titulo: 'Padrões aparecem', marcados: [2, 9, 16, 23, 5, 12, 19], rotulos: ['Segundas cheias', 'Quintas leves'], cores: [OURO, OURO, OURO, OURO, LAVANDA, LAVANDA, LAVANDA], legenda: 'Depois de algumas semanas, você vê quais dias costumam lotar.', dur: 6.5 },
    { t: 'criterio', texto: 'Semana boa tem pelo menos um quadrado.', legenda: 'Não tem? Escolhe o dia menos cheio e tira alguma coisa dele.' },
    { t: 'fim', texto: 'Dá tom aos dias da semana.', legenda: 'Toca num dia do calendário e escolhe o símbolo.' },
  ],
}

/** fundo suave por trilha (as cenas ficam em cima) */
export const FUNDO_TRILHA: Record<string, string> = {
  comecando: 'linear-gradient(160deg, #ffe1ee 0%, #fff3e6 100%)',
  apertado: 'linear-gradient(160deg, #ffe2d6 0%, #fff4dc 100%)',
  projeto: 'linear-gradient(160deg, #daf1fb 0%, #eef0ff 100%)',
  fechamento: 'linear-gradient(160deg, #efe3fb 0%, #ffe9f2 100%)',
  guardar: 'linear-gradient(160deg, #eaf4d2 0%, #fff6d6 100%)',
  rotina: 'linear-gradient(160deg, #fff0c7 0%, #ffe7dc 100%)',
}

/** guias que entraram por último (selo "novo" no Educativo) */
export const NOVOS = new Set(['primeiro-dia-no-mapa', 'conta-atrasou', 'cobrar-sem-constrangimento', 'virada-do-ano', 'metas-em-degraus', 'caixinhas-por-objetivo', 'reserva-de-emergencia', 'semana-que-cabe', 'descanso-e-marco', 'ideias-sem-pressa', 'tom-do-dia'])

export const duracaoVideo = (id: string) => Math.round((VIDEOS[id] ?? []).reduce((s, c) => s + (c.dur ?? 5.5), 0))
