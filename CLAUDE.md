# Regras para todos os agentes do Bullio

Leia `PLANO.md` antes de começar. A sua tarefa está em `tarefas/`.

## Pastas e donos

Cada agente só cria ou edita arquivos nas pastas da sua tarefa. Se precisar de algo fora delas, **não edite**: escreva o pedido em `PENDENCIAS.md` (no fim do arquivo, com o número da sua tarefa) e siga com o resto.

| Pasta | Dono |
|---|---|
| `supabase/`, `src/types/`, `src/lib/supabase.ts`, `src/lib/formato.ts`, `src/components/ui/`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/manifest.ts`, `src/dados-exemplo/`, `public/marca/`, `public/fonts/`, `scripts/` | 00 Fundação |
| `coletores/mercado/` | 01 Coletor de mercado |
| `coletores/cripto/` | 02 Coletor cripto |
| `coletores/fundamentos/`, `src/lib/teto.ts`, `src/lib/teto.test.ts` | 03 Fundamentos e fórmulas |
| `src/app/page.tsx`, `src/app/cripto/`, `src/components/panorama/`, `src/components/cripto/`, `src/hooks/useCotacoes.ts` | 04 Telas Panorama e Cripto |
| `src/app/teto/`, `src/app/acao/`, `src/app/comparar/`, `src/components/teto/` | 05 Telas Preço-teto, Ação e Comparar |
| `coletores/noticias/`, `src/app/noticias/`, `src/components/noticias/` | 06 Notícias |

`coletores/comum/` (cliente Supabase com chave de serviço, log, retry) é da Fundação.

## Convenções

- TypeScript estrito. Sem `any`.
- Textos da interface em português do Brasil. Nomes de código podem ser em português (já usados no banco).
- Números no formato brasileiro: use `src/lib/formato.ts` (`brl`, `num`, `pct`). Nunca formate na mão.
- Número na tela (tabelas, cartões, preços): classe `.num`. Ela alinha os dígitos sem alargar a vírgula. Não use `tabular-nums` nem `font-variant-numeric` por conta própria: na Schibsted eles deixam "36 , 67".
- Temas de notícia: `TemaNoticia` (`src/types/banco.ts`), `TEMAS_NOTICIA`, `ROTULO_TEMA` e `rotuloTema()` (`src/types/rotulos.ts`).
- Tipos do banco vêm de `src/types/`. Não redefina tipos de tabela em outro lugar.
- Visual: `referencia/prototipo.html` vale para **layout e comportamento** (fonte Schibsted Grotesk, blocos retangulares com borda de 2px, claro e escuro), **não para as cores**.
- Cores da marca Bullio: preto `#0b0b0b` e dourado `#e8b931`. Todo destaque (aba ativa, botão ou chip escolhido, selos, barras, foco, bloco de resultado) é preto e dourado: use `bg-marca text-sobre-marca`, `bg-dourado text-preto`, `Selo` e `Barra` de `src/components/ui/`. O verde-esmeralda do protótipo **não** é usado como destaque.
- O rosa do protótipo **não** é usado. Onde ele aparecia (cartão em destaque do Panorama, veredito do simulador, fundo do Comparar), use `bg-realce text-sobre-realce`.
- Selos de status do Preço-teto: "Margem positiva" usa `bg-realce text-sobe` e "Sem margem" usa `bg-realce text-cai`.
- Verde e vermelho só para alta e queda de preço: `text-sobe`, `text-cai`, `Variacao`, `pisca-sobe`/`pisca-cai`. Use as cores de `src/app/globals.css` (lista no README), nunca hexadecimais soltos.
- Layout: a navegação é um **menu lateral** (`src/components/ui/MenuLateral.tsx`, no `layout.tsx`). De 900px para cima ele fica fixo à esquerda (240px); abaixo disso vira uma barra no topo com uma gaveta. Cada página é renderizada **na área de conteúdo ao lado do menu**, não na tela inteira: não use `100vw`, `position: fixed` de tela cheia nem larguras calculadas a partir da janela; meça pelo container.
- No desktop o menu pode ser recolhido (240px ↔ 72px), então a largura da área de conteúdo muda sem a janela mudar. Componentes que dependem do tamanho (ex.: bolhas da Cripto, gráficos) devem observar o próprio container com `ResizeObserver`, não `window.resize`.
- Páginas **não criam navegação própria entre seções** (nada de abas, menus ou barras de links para as outras telas): isso é só do menu lateral. Controles dentro da tela (filtros, `Segmentado`, ordenação) podem existir.
- Toda seção é `<section className="faixa"><div className="miolo">…</div></section>`. `.miolo` é o container único da área de conteúdo (largura máxima e padding lateral, iguais aos do rodapé); não ponha padding lateral próprio nem outra largura máxima, senão a página desalinha do rodapé.
- Com Cache Components, o Next mantém a página anterior montada e escondida ao navegar (`<Activity>`): não use ids fixos de DOM que possam repetir entre páginas e não presuma que só existe uma `<h1>` no documento.
- Logo e ícones em `public/marca/`. Nome do produto na interface: "Bullio".
- Chaves e tokens só em `.env.local` (nunca no código, nunca em commit). Liste as variáveis novas em `.env.example`.
- Todo dado de exemplo deve estar marcado como exemplo na tela.
- Rodapé de todas as páginas: "Nada aqui é recomendação de investimento."

## Decisões da Fundação (valem para todos)

**Banco e ativos**
- Lista de ativos: `supabase/seed.sql`, igual a `src/dados-exemplo/ativos.ts` (um teste confere). Ids: `IBOV`, `IFIX`, `SMLL`, `IBXL`, `SPX`, `IXIC`, `DJI`, `VIX`, `FTSE`, `DAX`, `CAC40`, `STOXX50E`, `IBEX`, `SMI`, `N225`, `HSI`, `SSEC`, `KOSPI`, `NIFTY50`, `ASX200`, `DXY`, `USDBRL`, `EURBRL`, `GBPBRL`, `EURUSD`, `USDJPY`, `BRENT`, `WTI`, `OURO`, `PRATA`, `MINERIO`, `SOJA`, os ETFs e as ações pelo ticker da B3 (`BOVA11`, `PETR4`…) e as criptos pelo símbolo (`BTC`, `ETH`…).
- `grupo`: `americas`, `europa`, `asia`, `moedas`, `commodities`, `etfs`, mais **`acoes`** e **`cripto`**. Títulos na tela: `ROTULO_GRUPO` em `src/types/rotulos.ts`.
- **DXY não tem grupo** (`grupo = null`): aparece só nos cartões do topo do Panorama (`CARTOES_PANORAMA`), não nas tabelas.
- `fonte`: índices da B3, ETFs e ações = `brapi`; índices de fora, DXY, moedas e commodities = `yahoo`; criptos = `coingecko`. O banco guarda só o id; cada coletor tem o próprio mapa de id → símbolo da fonte (ex.: `SPX` → `^GSPC`).
- **A Selic não é um ativo**: fica em `indicadores` (`chave = 'selic'`), junto com `medo_ganancia` e `dominancia_btc`.
- Cripto: `preco` e `valor_mercado` em US$; `var_dia` é a variação de 24 h.

**Next.js 16 com Cache Components** (`cacheComponents: true`)
- Esta versão muda bastante: leia `node_modules/next/dist/docs/` antes de usar uma API.
- `params` e `searchParams` são Promises. Quem lê precisa estar dentro de `<Suspense>` (veja `src/app/acao/[ticker]/page.tsx`); senão o build falha.
- Dados que mudam a cada requisição (Supabase, `Date.now()`, `new Date()`) em Server Components também precisam de `<Suspense>` ou de `"use cache"`. Telas ao vivo leem no navegador (componente `"use client"`).
- Horários na tela: `hora()`/`dataBr()` de `formato.ts` (fuso de Brasília), para o servidor e o navegador mostrarem o mesmo.

## Antes de dizer que terminou

- `npm run build` passa sem erro.
- `npm run lint` passa.
- Testes da sua parte passam (`npm test`).
- Você descreveu no fim do seu trabalho o que fez, o que ficou faltando e como testar.
