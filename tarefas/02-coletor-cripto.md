# 02 — Coletor cripto

Leia `PLANO.md` e `CLAUDE.md`. Só mexa em `coletores/cripto/`.

## Objetivo
Manter atualizadas as criptos em `cotacoes` (preço em US$, `var_dia`, `var_7d`, `valor_mercado`) e os indicadores de cripto.

## Faça
1. Ativos com `tipo = 'cripto'`. Mapeie o `id` (ex.: `BTC`) para o id da CoinGecko num arquivo `mapa.ts`.
2. A cada 60 s: uma chamada só para todas as moedas (endpoint de mercados), `upsert` em `cotacoes` só do que mudou, ponto em `historico` a cada 5 min.
3. A cada 10 min: dominância do BTC (`indicadores.dominancia_btc`).
4. 1x por hora: índice de medo e ganância do alternative.me em `indicadores.medo_ganancia`, com o rótulo em português (Medo extremo, Medo, Neutro, Ganância, Ganância extrema).
5. Respeite o limite de chamadas da CoinGecko; se receber 429, espere e tente de novo.

## Pronto quando
`npm run coletor:cripto` roda, as criptos mudam sozinhas no banco e os testes do mapeamento passam.
