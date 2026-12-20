# Mapa do Tempo (Ocupretar): guia para agentes (Codex e Claude)

Web app de planner de ciclos + caixa leve + educativo gratuito. MVP sem backend: tudo em `localStorage`.

## Antes de entregar qualquer mudança
1. `npm test` (regras de dinheiro e datas em `src/lib/*.test.ts`)
2. `npm run build` (faz `tsc --noEmit` e gera um único `dist/index.html`)
3. Mudou regra de cálculo? Escreva ou ajuste o teste primeiro.

## Estrutura
- `src/areas/`: `Tempo`, `Caixa`, `Educativo`, `Poupanca` (metas, caixinhas e o ano em números), sem lógica de cálculo dentro
- Computador (`lg:`): cada área em duas colunas (`grid lg:grid-cols-2`); a ordem no celular é coluna da esquerda e depois a da direita
- `src/lib/finance.ts`: **toda** a conta de dinheiro (resumo, teto, comparativo, copiar fixos, resumo do ano, metas, caixinhas). Funções puras e testadas. Guardado = sobra do mês + reservas de poupança (reserva cujo nome não é imposto)
- `src/lib/season.ts`: ciclo das estações (verão laranja, outono ouro, inverno marrom, primavera rosa)
- `src/lib/meses.ts`: **paleta de cada mês** (degradê do topo, cor forte, tom suave, tinta). O `App` aplica como variáveis CSS `--mes-*`
- `src/lib/store.ts`: persistência (`localStorage`, chave `mapa-do-tempo:v1`), exportar e importar backup JSON
- `src/content/guias.ts`: trilhas e guias do Educativo (catálogo com `acesso?: 'livre' | 'pago'`)
- `src/components/`: `Cabecalho` (bloco de abertura em degradê + 12 meses), `ui` (Painel, Simbolo)

## Regras de produto (não quebrar)
- Nada de checkout, login obrigatório, preço ou banner de venda no app. `acesso: 'pago'` existe só na arquitetura de dados e **não aparece na interface**.
- Dados ficam no navegador (`localStorage`) e, se a pessoa entrar, também na conta Ocupretar. Login é opcional. Ao mudar o formato de `Dados`, suba `versao` e escreva migração em `store.ts`; nunca apague os dados do usuário em silêncio.

## Conta e banco
- Conta Ocupretar = mesma do Adesivos (tabela `public.ocupretar_users` no Supabase do Adesivos, projeto `mijpmknmarazjaiysmnc`, senhas em bcrypt). O Mapa **não altera** nada do Adesivos.
- Objetos do Mapa: `supabase/mapa_auth.sql` (tabelas `mapa_dados`, `mapa_sessoes`, `mapa_tentativas`, RLS ligado sem políticas; acesso só pelas funções `mapa_entrar`, `mapa_carregar`, `mapa_salvar`, `mapa_sair`). Mudou o SQL? Rode no SQL Editor do Supabase e commite o arquivo.
- Front: `src/lib/conta.ts` (chamadas e junção dos dados) e `src/lib/useConta.ts` (sincroniza 1,2 s após cada edição). Só a chave publicável vai no código; nunca coloque chave secreta no front.
- Criar conta e trocar senha acontecem no Adesivos Ocupretar.
- Avisos (Web Push): `supabase/mapa_push.sql` (inscrições + agenda por aparelho), `api/avisos.js` (cron diário da Vercel às 11h UTC = 8h de Brasília, em `vercel.json`; POST `acao: 'teste'`), `public/sw.js`, `src/lib/avisos.ts` (monta a agenda; testado) e `src/lib/useAvisos.ts`. A chave privada VAPID fica **só** na variável `MAPA_PUSH_CHAVE` da Vercel; o banco guarda só o hash de `sha256('mapa-rpc:' + chave)`. Trocar a chave = gerar par novo, atualizar `VAPID_PUBLICA` (front e api) e o hash no SQL.
- Agendas e apps (Conta e ajustes): **exportar** = link .ics por conta (`supabase/mapa_feeds.sql`, `api/agenda.js?t=`; assinável no Google Agenda, Apple, Outlook, Notion Calendar); **importar** = `api/importar.js` (link iCal com RRULE/fuso/Meet, ou banco do Notion por integração interna; a chave do Notion fica só no aparelho) + `src/lib/fontes.ts` (`aplicarImportacao`, testado: atualiza por uid, tira só o futuro que sumiu, não desfaz "feito"; id fixo por fonte+uid) + `src/lib/integracoes.ts` (sincroniza ao abrir e a cada 6 h). Eventos importados não são editáveis no Mapa (mudou lá, muda aqui). Evento tem hora, link de reunião (botão "Criar sala no Google Meet"), local e notas; a folha do evento leva pro Google Agenda e baixa .ics, como no Radar.
- Alarmes: evento tem `alarme` (minutos antes da hora, ou das 9h se for o dia todo). `gerarAvisos` cria avisos com `em` (instante exato, -03:00); `supabase/mapa_alarmes.sql` (`mapa_push_lote2`) manda os alarmes na hora e os resumos do dia a partir das 8h; o pg_cron do Supabase chama `/api/avisos` a cada 5 min (job `mapa-avisos`). O .ics e o link de agenda levam o alarme como VALARM.
- Tempo: "Agenda" logo depois do Hoje (hoje + 6 dias, linha do dia na cor do mês, pílula colorida com hora/sino, check à direita); "Novo evento" abre numa folha com faixa de dias em bolinhas e cartão de Lembrete; passos de início em pílulas compactas (`Passos` em `ui.tsx`, também no Educativo como "Como usar o material").
- Valores em reais com 2 casas, sempre via `lerValor` (aceita `1.250,50`, `1250,5`, `1250.5`) e `brl`.
- Máximo de 3 prioridades por ciclo.
- Status: entrada `previsto`/`recebido`; saídas e reservas `previsto`/`pago`. "Realizado" = não está `previsto`.

## Identidade visual (linguagem do Adesivos Ocupretar + cores do calendário)
- Cores (tailwind): rosa `#ef5da0`, laranja `#e84e1b`, oliva `#95c11f`, marrom `#683c11` (tinta principal), ouro `#f5b819`, azul `#14a8dc`, céu `#9fd9ee`, lavanda `#c99aea`, creme `#fffbf0` (fundo), pêssego `#fde3cc` (secundário), lima `#d6f23a` (destaque)
- Tipografia: só Figtree (títulos em 900, letras apertadas, frase normal, sem caixa alta). IBM Plex Mono para legendas pequenas (`.mono`), Doto só no contador de vencimento.
- Abertura: bloco grande arredondado em degradê céu → rosa → ouro, com a cor da estação no canto, selo branco "OCP Mapa do Tempo" e frase da estação (igual ao bloco de abertura do Adesivos).
- Botão principal: pílula com brilho azul (`.btn`). Secundário: pílula pêssego (`.btn-claro`). Campos brancos com borda e brilho azul.
- Cartões escuros marrom com selo verde-limão para passos e destaques; botão "+" do menu em verde-limão.
- Símbolos de prioridade: círculo amarelo = "É pra já", losango azul = "Um dia desses", quadrado lavanda = "Sem pressa"
- Acessibilidade: alvos de toque de 44 px, foco visível, `aria-label` nos botões só com ícone, respeitar `prefers-reduced-motion`

## Tom dos textos
Na interface o nome é **evento** (no código continua `Marco`/`marcos`, para não quebrar dados salvos). Nunca escreva "marco" em texto visível.
Português do Brasil, direto, sem tom de coach e sem jargão corporativo. Frases que trazem movimento sem criar ansiedade: verbo pra frente, convite e não cobrança; nada de prazo, culpa, "antes que", "ainda dá tempo" ou conta a pagar nas frases de abertura. Guias do Educativo: leitura objetiva, um critério de decisão e um botão de ação que leva a um painel do app.

## Revezamento Claude e Codex
Commits pequenos, uma ideia por commit, mensagem em português. Antes de começar, `git pull`. Não reescreva arquivos inteiros sem necessidade: mudanças cirúrgicas.

## Família Ocupretar: sistema visual do Adesivos ("menos coisa, mais acabamento")
Fonte: PDF "OCP Adesivos · redesenho" (dez/2026). Vale para todos os produtos Ocupretar.
- Cores de função: creme `#fffef6` (fundo), cinza-claro `#f1f2ec` (caixas), ciano `#08c8ee` (ação), lima `#ceff00` (etiqueta), rosa `#ff8cc5` (borda, curtir). Texto: vinho `#54142c` no Adesivos; no Mapa do Tempo a tinta é o marrom do calendário `#683c11`.
- Figtree. Título 28, seção 20, destaque 14, texto 12 (linha 1.5), apoio 11.
- Botão principal = pílula ciano com brilho (`.btn`); secundário = pílula com borda rosa (`.btn-claro`); `.etiqueta` lima; `.filtro` com borda rosa e ativo cheio na cor escura; abas tipo "Seguindo/Descubra" com ativo rosa (`.abas` + `.aba`).
- Campo: borda ciano, cantos 14. Cartões: cantos 20, fundo cinza-claro, sem sombra. Botões em pílula.
- Espaço em passos de 4 (8, 12, 16, 20, 24). Toque mínimo de 44 px.
- Uma cor de destaque por bloco, nunca três. Sem caixas dentro de caixas: separar com espaço ou linha.
- Sombra só no que flutua (menu, mapa). Degradê só no topo (abertura) e na pílula de criar do menu.
- Menu (igual ao Adesivos atual): uma barra creme brilhante e flutuante, ícones em contorno marrom/vinho, botão central redondo (no Mapa, rosa `#ff8cc5`; no Adesivos, lima) com borda branca e avatar da conta na ponta. No celular fica embaixo; no computador (`lg:`) vira barra lateral vertical à esquerda.
- No topo da abertura fica a bolinha-calendário com o dia de hoje (mês abreviado + número); tocar nela volta pro mês atual e seleciona hoje na aba Tempo.
- Espaço de ideias = "língua" presa na borda direita (`src/components/LinguaIdeias.tsx`): arrasta pro lado ou toca e a folha pontilhada sai junto (título em Figtree; o que se escreve na folha é manuscrito em Caveat, sobre papel `.papel` com pontos bem leves); o painel `nova-ideia` abre a língua de qualquer tela.
- Perfil (`#/conta`, aberto pelo avatar do menu): cartão de perfil com faixa no degradê do mês, avatar grande, nome/e-mail, status da sincronização e três números (no mês, pela frente, guias lidos); cartão lima "Convidar amigos" (compartilhar do celular, WhatsApp, copiar link `?convite=1`) em `src/components/Perfil.tsx`; foto de perfil (`dados.perfil.foto`, JPEG quadrado de 320 px, sincroniza com a conta; aparece no avatar do menu); "Card pros stories" (`src/lib/cartao.ts`: imagem 1080×1920 no degradê do mês com foto, frase do mês, três números e o convite; compartilha com Web Share de arquivo, senão baixa); ajustes em lista com ícone e descrição (Agendas e apps, Avisos e alarmes, Backup, Sobre), fechados por padrão; `#/conta/<id>` abre direto o bloco. Não repetir esses blocos no fim das outras telas.

## Cor de cada mês
Cada mês tem paleta própria em `src/lib/meses.ts`, montada com as cores do calendário e coerente com a estação. Ela pinta: degradê da abertura (`--mes-a/b/c`), brilho do fundo, dia escolhido, semana, filtro ativo, aba ativa (`--mes-suave`), saldo livre, destaque do Educativo, "Comece por aqui", botão da área ativa no menu e os 12 meses do ano. Use `.mes-cheio` ou `var(--mes-forte)`; não fixe cor nesses lugares. Ação (ciano), etiqueta (lima) e as cores por tipo de marco não mudam com o mês.

## Padrões vindos das referências (dez/2026)
- Tempo abre com "Hoje": saudação, semana em pílulas verticais (ponto = marco, símbolo = tom), aviso do próximo marco que mexe no caixa e 4 atalhos.
- Marcos usam cor e ícone por tipo (`src/lib/catalogo.ts`): etiquetas na lista do mês e cartões coloridos.
- "O ano" = 12 mini-calendários, cada um na cor forte do seu mês.
- Caixa (usabilidade, dez/2026): três botões grandes Saiu / Entrou / Guardar abrem a folha "Novo lançamento" (tipo em 4 pílulas, valor grande, categoria em chips com "Outra", Hoje/Ontem/Outro dia, chave "Já paguei/recebi/separei"; data futura vira previsto); lista agrupada por dia com total do dia, filtros Tudo/Saídas/Entradas/Previstos, tocar na linha edita (apagar fica na folha), círculo à direita marca pago; fechamento do ciclo vai pro fim, em lista planejado × realizado.
- Caixa: resumo em blocos, contador do próximo vencimento em fonte de pontos (Doto), teto como anel por categoria, campo rápido "Quanto saiu?" que abre o resto do formulário.
- Escala de títulos: seção 22 (`.titulo`), cartão 18, leitura 28. Trilhas têm cor fixa em `TRILHAS` (`cor`), com fundo em 10% dessa cor; nada de cor sorteada.
- Educativo: cabeçalho "Aprenda no seu ritmo", "Como usar" em pílulas, destaque em cartão cinza com capinha animada e botões Assistir/Ler, carrossel "Assista em 1 minuto", "Por assunto" em blocos compactos com ícone; antes era: anel de progresso, carrossel "Vídeos de 1 minuto", guia em destaque, trilhas em cartões com progresso (tocar filtra a lista), abas grandes com contagem, guias em pílulas com botão de play e selo "novo" (`NOVOS`).
- Vídeos do Educativo: `src/content/videos.ts` (roteiro por guia: cenas `abre`, `lista`, `calendario`, `barras`, `pote`, `simbolos`, `degraus`, `criterio`, `fim`, cada uma com `legenda`) desenhados por `src/components/VideoGuia.tsx` em SVG/CSS (sem arquivo de vídeo): barrinhas tipo stories, toque nas laterais pula, legenda sempre visível, sem narração: trilha lo-fi no clima OCP gerada na hora por Web Audio (`src/lib/trilha.ts`, ligada por padrão, botão de som, "pling" na troca de cena), botão de ação no fim. Guia novo = roteiro novo.
- Pílula "Anotar +" no centro do menu abre a captura rápida (gasto, marco, ideia).

## Publicação
- Repositório: github.com/c2gt2x7syj-ctrl/mapa-do-tempo (branch `main`)
- Vercel: projeto `mapa-do-tempo` (conta c2gt2x7syj-ctrl's projects), endereço https://mapa.ocupretar.com.br (também https://mapa-do-tempo-taupe.vercel.app)
- Todo push na `main` publica sozinho. Rode `npm test` e `npm run build` antes de enviar.
