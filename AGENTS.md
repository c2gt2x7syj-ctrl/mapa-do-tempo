# Mapa do Tempo (Ocupretar): guia para agentes (Codex e Claude)

Web app de planner de ciclos + caixa leve + educativo gratuito. MVP sem backend: tudo em `localStorage`.

## Antes de entregar qualquer mudança
1. `npm test` (regras de dinheiro e datas em `src/lib/*.test.ts`)
2. `npm run build` (faz `tsc --noEmit` e gera um único `dist/index.html`)
3. Mudou regra de cálculo? Escreva ou ajuste o teste primeiro.

## Estrutura
- `src/areas/`: `Tempo`, `Caixa`, `Educativo` (uma tela por área, sem lógica de cálculo dentro)
- `src/lib/finance.ts`: **toda** a conta de dinheiro (resumo, teto, comparativo, copiar fixos). Funções puras e testadas
- `src/lib/season.ts`: ciclo das estações e degradê das linhas (verão laranja, outono ouro, inverno marrom, primavera rosa)
- `src/lib/store.ts`: persistência (`localStorage`, chave `mapa-do-tempo:v1`), exportar e importar backup JSON
- `src/content/guias.ts`: trilhas e guias do Educativo (catálogo com `acesso?: 'livre' | 'pago'`)
- `src/components/`: `Cabecalho` (bloco de abertura em degradê + 12 meses), `ui` (Painel, Simbolo)

## Regras de produto (não quebrar)
- Nada de checkout, login obrigatório, preço ou banner de venda no app. `acesso: 'pago'` existe só na arquitetura de dados e **não aparece na interface**.
- Dados só no navegador. Ao mudar o formato de `Dados`, suba `versao` e escreva migração em `store.ts`; nunca apague os dados do usuário em silêncio.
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
Português do Brasil, direto, sem tom de coach e sem jargão corporativo. Guias do Educativo: leitura objetiva, um critério de decisão e um botão de ação que leva a um painel do app.

## Revezamento Claude e Codex
Commits pequenos, uma ideia por commit, mensagem em português. Antes de começar, `git pull`. Não reescreva arquivos inteiros sem necessidade: mudanças cirúrgicas.

## Família Ocupretar (Adesivos Ocupretar, Radar Clip, Mapa do Tempo)
Mesmos controles e mesma usabilidade em todos. Use as classes do kit em `src/index.css`, nunca estilos soltos:
- `.campo` (52 px, raio 16 px, branco com brilho azul), `.rotulo` acima do campo
- `.btn` principal em pílula com brilho, `.btn-largo` nos formulários, `.btn-claro` secundário, `.link` sublinhado
- `.abas` + `.aba` em pílula para escolhas exclusivas (selecionada = branca com sombra)
- `.cartao`: branco, raio 26 px
- Menu inferior flutuante e arredondado, como no Adesivos
- Fonte de interface: Figtree

## Padrões vindos das referências (dez/2026)
- Tempo abre com "Hoje": saudação, semana em pílulas verticais (ponto = marco, símbolo = tom), aviso do próximo marco que mexe no caixa e 4 atalhos.
- Marcos usam cor e ícone por tipo (`src/lib/catalogo.ts`): etiquetas na lista do mês e cartões coloridos.
- "O ano" = 12 mini-calendários na cor da estação.
- Caixa: resumo em blocos, contador do próximo vencimento em fonte de pontos (Doto), teto como anel por categoria, campo rápido "Quanto saiu?" que abre o resto do formulário.
- Educativo: trilhas em pílulas, guia em destaque escuro com degradê e seta verde-limão, abas grandes com contagem, guias em pílulas com legenda mono (IBM Plex Mono, classe `.mono`).
- Botão verde-limão "+" ao lado do menu abre a captura rápida (gasto, marco, ideia).
