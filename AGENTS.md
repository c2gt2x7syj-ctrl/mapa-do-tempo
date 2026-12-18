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
- `src/components/`: `Cabecalho` (linhas + título espelhado), `ui` (Linhas, Painel, Simbolo)

## Regras de produto (não quebrar)
- Nada de checkout, login obrigatório, preço ou banner de venda no app. `acesso: 'pago'` existe só na arquitetura de dados e **não aparece na interface**.
- Dados só no navegador. Ao mudar o formato de `Dados`, suba `versao` e escreva migração em `store.ts`; nunca apague os dados do usuário em silêncio.
- Valores em reais com 2 casas, sempre via `lerValor` (aceita `1.250,50`, `1250,5`, `1250.5`) e `brl`.
- Máximo de 3 prioridades por ciclo.
- Status: entrada `previsto`/`recebido`; saídas e reservas `previsto`/`pago`. "Realizado" = não está `previsto`.

## Identidade visual (vem do material impresso "Mapa do Tempo 2026")
- Cores (tailwind): rosa `#ef5da0`, laranja `#e84e1b`, oliva `#95c11f`, marrom `#683c11`, ouro `#f5b819`, azul `#14a8dc`, céu `#9fd9ee`, lavanda `#c99aea`, creme `#f5eedc`
- Tipografia: Anton (títulos, maiúsculas, apertada) e Poppins (texto)
- As linhas concêntricas são o elemento central: ficam em degradê contínuo conforme a estação do mês. Não troque por cores chapadas nem remova as linhas ou o título espelhado.
- Símbolos de prioridade: círculo amarelo = "É pra já", losango azul = "Um dia desses", quadrado lavanda = "Sem pressa"
- Acessibilidade: alvos de toque de 44 px, foco visível, `aria-label` nos botões só com ícone, respeitar `prefers-reduced-motion`

## Tom dos textos
Português do Brasil, direto, sem tom de coach e sem jargão corporativo. Guias do Educativo: leitura objetiva, um critério de decisão e um botão de ação que leva a um painel do app.

## Revezamento Claude e Codex
Commits pequenos, uma ideia por commit, mensagem em português. Antes de começar, `git pull`. Não reescreva arquivos inteiros sem necessidade: mudanças cirúrgicas.

## Família Ocupretar (Adesivos Ocupretar, Radar Clip, Mapa do Tempo)
Os produtos têm cores e elementos próprios, mas os **mesmos controles**. Use as classes do kit em `src/index.css`, nunca estilos soltos:
- `.campo`: 52 px de altura, raio 14 px, fundo claro sem borda, foco com anel azul
- `.rotulo`: texto normal acima do campo (sem caixa alta)
- `.btn` principal (cheio, raio 16 px, 52 px) e `.btn-largo` nos formulários, como o "Entrar" dos outros apps
- `.btn-claro` secundário (fundo claro, sem borda), `.link` sublinhado para ações de texto
- `.abas` + `.aba` para escolhas exclusivas (selecionada = branca com sombra), como as abas do Radar
- `.cartao`: branco, raio 22 px, sobre a identidade do produto
- Menu inferior flutuante e arredondado, como no Adesivos
- Fonte de interface: Figtree (a mesma do Adesivos). A fonte de destaque fica com cada produto (aqui, Anton)
O que é só do Mapa do Tempo: as linhas concêntricas em degradê sazonal e o título espelhado.

## Padrões vindos das referências (dez/2026)
- Tempo abre com "Hoje": saudação, semana em pílulas verticais (ponto = marco, símbolo = tom), aviso do próximo marco que mexe no caixa e 4 atalhos.
- Marcos usam cor e ícone por tipo (`src/lib/catalogo.ts`): etiquetas na lista do mês e cartões coloridos.
- "O ano" = 12 mini-calendários na cor da estação.
- Caixa: resumo em blocos, contador do próximo vencimento em fonte de pontos (Doto), teto como anel por categoria, campo rápido "Quanto saiu?" que abre o resto do formulário.
- Educativo: trilhas em pílulas, guia em destaque escuro com as linhas, abas grandes com contagem, guias em pílulas com legenda mono (IBM Plex Mono, classe `.mono`).
- Botão laranja "+" ao lado do menu abre a captura rápida (gasto, marco, ideia).
