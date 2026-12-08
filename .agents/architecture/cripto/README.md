# Módulo cripto (panorama cripto, página da moeda)

Donos na rodada 2: **08** (coletor cripto, `/cripto/[id]`, `src/components/cripto-moeda/`) e **09** (`/cripto`, `src/components/cripto/`).

## O que existe hoje

- **Tela `/cripto`** (`src/components/cripto/PainelCripto.tsx`): bolhas (`Bolhas`, posições em `posicionarBolhas.ts`; tamanho = |variação 24 h|, cor = sinal; mede o container com `ResizeObserver`), índice de medo e ganância e dominância do BTC (`MedoGanancia`, dados de `useIndicadores`), "Por que o cripto está assim" (`NoticiasRecentes tema="cripto" limite={5}` de `src/components/noticias/`, com a variação 24 h nos chips) e a tabela (`TabelaCripto`). Cotações ao vivo por `useCotacoes({ grupos: ["cripto"] })`.
- **Coletor** `coletores/cripto/` (`npm run coletor:cripto`): `index.ts` (laços), `fontes.ts` (URLs e mapeadores), `mapa.ts` (`MAPA_COINGECKO`: id do Bullio → id da CoinGecko).

## Tabelas

Lê `ativos` (`grupo = 'cripto'`). Escreve `cotacoes` (preço, `var_dia` = 24 h, `var_7d`, `valor_mercado`, em US$; só o que mudou), `historico` (ponto a cada 5 min, limpa > 24 h) e `indicadores` (`medo_ganancia`, `dominancia_btc`). Rodada 2 (tarefa 08): `cripto_detalhes`, `historico_diario`, `indicadores_historico`, `ativos.rank`/`logo_url`, `cotacoes.var_1h`/`var_30d`/`var_1a`/`volume_24h`, top 100.

## Coletor e intervalos

| Laço | Frequência | Fonte |
|---|---|---|
| cotações (uma chamada para todas) | 60 s | CoinGecko `/coins/markets` |
| dominância do BTC | 10 min | CoinGecko `/global` |
| medo e ganância | 1 h | alternative.me `/fng/` |
| limpeza do `historico` | 1 h | — |
| lista de ativos | relida a cada 1 h | banco |

`COINGECKO_API_KEY` é opcional (plano "demo"); sem ela, limite público.

## Decisões

- O símbolo não identifica a moeda na CoinGecko (vários tokens usam "ton", "link"): use o id de `MAPA_COINGECKO`.
- Rótulos do medo e ganância em português (`rotuloMedoGanancia`: < 25 Medo extremo, < 45 Medo, < 55 Neutro, < 75 Ganância, senão Ganância extrema).
- Dados de exemplo da rodada 2: `criptoDetalhesExemplo` (12 moedas), `medoGananciaHistoricoExemplo()` (30 dias), `criptosTop50Exemplo` (rank 13–50, **não** estão no seed: o coletor cadastra o top 100), `historicoDiarioExemplo` das 5 maiores. No exemplo, as 12 do seed têm `rank` 1–12.
- Medidor semicircular pronto em `@/components/ui` (`Medidor`); logos com `LogoAtivo`.

## Armadilhas conhecidas

- Preços e valor de mercado são em **US$**; formate com `usd()`/`compacto()`, não `brl()`.
- `var_dia` de cripto é a variação de **24 h**, não "do dia".
- Uma notícia de cripto pode citar ativos de fora (SPX, DXY): o chip sem variação é normal.
- O plano grátis da CoinGecko às vezes responde 429 sem `Retry-After`: o coletor espera de 15 s a 60 s e tenta até 4 vezes (`RETRY_COINGECKO`). Não diminua os intervalos sem chave.
