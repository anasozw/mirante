# Módulo mercado (Panorama, índices, moedas, commodities, ETFs)

Dono na rodada 2: **11** (junto com Preço-teto). Detalhes do coletor também em `coletores/mercado/README.md`.

## O que existe hoje

- **Tela `/`** (`src/app/page.tsx` → `src/components/panorama/PainelPanorama.tsx`): 6 cartões no topo (`CartoesTopo`, ids em `CARTOES_PANORAMA`: IBOV, SPX, DXY, USDBRL, BRENT, BTC) com mini gráfico do dia (`MiniGrafico`, dados de `useHistorico`), e uma tabela por grupo (`TabelaGrupo`): Américas, Europa, Ásia e Oceania, Moedas, Commodities, ETFs. Preço pisca ao mudar (`PrecoVivo`).
- **Topo**: "Atualiza sozinho a cada 30 s · última verificação HH:MM" (`Atualizado`; 2 s no exemplo). A hora é a da cotação mais recente recebida.
- **Bandeiras** (`Bandeira.tsx`): SVG simples ao lado de cada índice e moeda, nos cartões e nas tabelas. Mapa id → país em `PAISES_ATIVO`; moedas mostram duas (base e cotada: USDBRL = EUA + Brasil). Um teste confere que todo índice e moeda do seed tem bandeira. As cores das bandeiras ficam num objeto só (`COR`), por serem conteúdo e não tema.
- **Gráfico ao clicar**: cada cartão do topo é um botão; abre `PainelGrafico` logo abaixo, com `GraficoLinha` (`diario`, área) de `historico_diario` e períodos 1M/6M/1A/5A (1A padrão). Clicar de novo, ou em "Fechar", fecha. `useHistoricoDiario(id)` lê até 5 anos em páginas de 1000 (limite do PostgREST); `recortarPeriodo` conta o período a partir do último ponto.
- **`src/hooks/useCotacoes.ts`**: lê `ativos` + `cotacoes` no navegador, assina o Realtime de `cotacoes` e devolve cada ativo com a direção do último movimento (para piscar). Ao (re)conectar busca tudo de novo. Usado também pela Cripto.
- **Coletor** `coletores/mercado/` (`npm run coletor:mercado`).

## Tabelas

Lê `ativos`. Escreve `cotacoes` (só o que mudou), `historico` (um ponto a cada 5 min; apaga o que passou de 24 h), `indicadores` (`selic`) e `historico_diario` dos ativos com `fonte = 'yahoo'` (mais `var_30d` e `var_1a` em `cotacoes`). O `historico_diario` da B3 (`fonte = 'brapi'`) é da tarefa 10 (coletor de fundamentos) e o das criptos, da 08. A tela lê `historico_diario` de IBOV e BTC também: sem esses dados, o painel mostra "Ainda sem histórico diário deste ativo".

## Coletor e intervalos

| Laço | Frequência |
|---|---|
| cotações | 30 s (`MERCADO_INTERVALO_MS`) |
| B3 fora do pregão (seg–sex 10h–18h de Brasília; feriados não contam) | 10 min (`MERCADO_B3_FORA_PREGAO_MS`) |
| ponto no `historico` | 5 min (`MERCADO_HISTORICO_MS`) |
| limpeza do `historico` | 1 h |
| Selic (SGS série 432) | 1x por dia (15 min se falhar) |
| `historico_diario` (Yahoo) + `var_30d`/`var_1a` | na largada e a cada 6 h |

Fontes: **Yahoo** (`v8/finance/chart`, sem biblioteca, um símbolo por requisição, 4 em paralelo) para índices de fora, DXY, moedas, commodities **e, por padrão, a B3**; **brapi** só com `MERCADO_FONTE_B3=brapi`; SGS do Banco Central para a Selic.

## Decisões

- Ativos com `fonte = 'brapi'` no banco são "da B3"; quem busca é o que `MERCADO_FONTE_B3` mandar (`yahoo`, padrão, ou `brapi`). Símbolos no Yahoo: `simboloYahoo()` (`IBOV` → `^BVSP`, `IBXL` → `^IBX50`, `IFIX` → `IFIX.SA`, ações e ETFs → `TICKER.SA`).
- Índices novos da rodada 2 já mapeados: `RUT` → `^RUT`, `GSPTSE` → `^GSPTSE`, `SZSE` → `399001.SZ`, `BSESN` → `^BSESN`. Um teste confere que todo ativo do seed tem símbolo.
- Uma fonte que falha vai para o log e as outras seguem; nenhum erro derruba o loop.
- `historico_diario`: primeira carga com `range=5y` (~1250 dias por ativo; 32 ativos ≈ 40 mil linhas, ~1 min). Depois `range=2y`, gravando só do último dia em diante: o `range=1y` do Yahoo começa um pouco depois de 365 dias atrás e deixava `var_1a` nulo.
- A data de cada barra diária é a do pregão no fuso da bolsa (`meta.gmtoffset`), não a data UTC.
- `simboloYahoo` aceita tickers com dígito no meio (`B3SA3` → `B3SA3.SA`), para as ações novas do Preço-teto.

## Armadilhas conhecidas

- **brapi grátis aceita só 1 ticker por requisição** (HTTP 400 `QUOTES_PER_REQUEST_EXCEEDED`). O teste do plano Pro (100 requisições) acabou em 08/12/2026 em ~20 min de pregão. Por isso a B3 vem do Yahoo.
- Cotações da B3 no Yahoo têm **~15 min de atraso**; logo depois das 10h ainda aparece o fechamento de ontem.
- **Realtime e `var_30d`/`var_1a`**: o `update` diário em `cotacoes` gera eventos do Realtime com o mesmo preço; `useCotacoes` não pisca porque a direção só muda quando o preço muda.
- **Minério (`TIO=F`)**: o `meta` do Yahoo traz um negócio isolado de 2021 (dava +21% falso). Se o `meta` tem mais de 7 dias, o coletor usa o último fechamento diário (`mapearYahooBarras`).
- O Realtime pode mandar `numeric` como texto: passe por `normalizarCotacao()`. Antes da migration 0002, as colunas novas chegam `undefined`.
- Gráficos e cartões que dependem da largura observam o próprio container (`ResizeObserver`): o menu recolhe sem a janela mudar.
