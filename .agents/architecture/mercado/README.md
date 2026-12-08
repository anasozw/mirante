# Módulo mercado (Panorama, índices, moedas, commodities, ETFs)

Dono na rodada 2: **11** (junto com Preço-teto). Detalhes do coletor também em `coletores/mercado/README.md`.

## O que existe hoje

- **Tela `/`** (`src/app/page.tsx` → `src/components/panorama/PainelPanorama.tsx`): 6 cartões no topo (`CartoesTopo`, ids em `CARTOES_PANORAMA`: IBOV, SPX, DXY, USDBRL, BRENT, BTC) com mini gráfico do dia (`MiniGrafico`, dados de `useHistorico`), e uma tabela por grupo (`TabelaGrupo`): Américas, Europa, Ásia e Oceania, Moedas, Commodities, ETFs. Preço pisca ao mudar (`PrecoVivo`).
- **`src/hooks/useCotacoes.ts`**: lê `ativos` + `cotacoes` no navegador, assina o Realtime de `cotacoes` e devolve cada ativo com a direção do último movimento (para piscar). Ao (re)conectar busca tudo de novo. Usado também pela Cripto.
- **Coletor** `coletores/mercado/` (`npm run coletor:mercado`).

## Tabelas

Lê `ativos`. Escreve `cotacoes` (só o que mudou), `historico` (um ponto a cada 5 min; apaga o que passou de 24 h) e `indicadores` (`selic`). Rodada 2: preencher `historico_diario`, `var_30d`, `var_1a` (pedido da tarefa 11).

## Coletor e intervalos

| Laço | Frequência |
|---|---|
| cotações | 30 s (`MERCADO_INTERVALO_MS`) |
| B3 fora do pregão (seg–sex 10h–18h de Brasília; feriados não contam) | 10 min (`MERCADO_B3_FORA_PREGAO_MS`) |
| ponto no `historico` | 5 min (`MERCADO_HISTORICO_MS`) |
| limpeza do `historico` | 1 h |
| Selic (SGS série 432) | 1x por dia (15 min se falhar) |

Fontes: **Yahoo** (`v8/finance/chart`, sem biblioteca, um símbolo por requisição, 4 em paralelo) para índices de fora, DXY, moedas, commodities **e, por padrão, a B3**; **brapi** só com `MERCADO_FONTE_B3=brapi`; SGS do Banco Central para a Selic.

## Decisões

- Ativos com `fonte = 'brapi'` no banco são "da B3"; quem busca é o que `MERCADO_FONTE_B3` mandar (`yahoo`, padrão, ou `brapi`). Símbolos no Yahoo: `simboloYahoo()` (`IBOV` → `^BVSP`, `IBXL` → `^IBX50`, `IFIX` → `IFIX.SA`, ações e ETFs → `TICKER.SA`).
- Índices novos da rodada 2 já mapeados: `RUT` → `^RUT`, `GSPTSE` → `^GSPTSE`, `SZSE` → `399001.SZ`, `BSESN` → `^BSESN`. Um teste confere que todo ativo do seed tem símbolo.
- Uma fonte que falha vai para o log e as outras seguem; nenhum erro derruba o loop.

## Armadilhas conhecidas

- **brapi grátis aceita só 1 ticker por requisição** (HTTP 400 `QUOTES_PER_REQUEST_EXCEEDED`). O teste do plano Pro (100 requisições) acabou em 08/12/2026 em ~20 min de pregão. Por isso a B3 vem do Yahoo.
- Cotações da B3 no Yahoo têm **~15 min de atraso**; logo depois das 10h ainda aparece o fechamento de ontem.
- **Minério (`TIO=F`)**: o `meta` do Yahoo traz um negócio isolado de 2021 (dava +21% falso). Se o `meta` tem mais de 7 dias, o coletor usa o último fechamento diário (`mapearYahooBarras`).
- O Realtime pode mandar `numeric` como texto: passe por `normalizarCotacao()`. Antes da migration 0002, as colunas novas chegam `undefined`.
- Gráficos e cartões que dependem da largura observam o próprio container (`ResizeObserver`): o menu recolhe sem a janela mudar.
