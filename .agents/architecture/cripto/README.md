# Módulo cripto (panorama cripto, página da moeda)

Donos na rodada 2: **08** (coletor cripto, `/cripto/[id]`, `src/components/cripto-moeda/`) e **09** (`/cripto`, `src/components/cripto/`).

## O que existe hoje

- **Tela `/cripto`** (`src/components/cripto/PainelCripto.tsx`, tarefa 09), de cima para baixo:
  1. `FaixaMercado`: 4 cartões. Valor de mercado total (+24 h), dominância do BTC (com ETH e volume 24 h), medo e ganância (`Medidor` + "ontem" e "há 7 dias" de `indicadores_historico`), rede Bitcoin (`btc_taxa_satvb`, `btc_halving_dias` → data estimada).
  2. `CartoesMaiores`: BTC, ETH, SOL, BNB, XRP (`CINCO_MAIORES`), preço em US$ e em R$ (× `USDBRL`), mini gráfico de 7 dias (`historico_diario`; sem ele, `historico`), 7d, 30d e distância da máxima (`cripto_detalhes.ath`). Fundo com `color-mix` bem fraco de `--emk`/`--neg`. Link para `/cripto/[id]`.
  3. Controles (`Bolhas · Lista`, período `1h · 24h · 7d · 30d`, tamanho `variação · valor de mercado`, `Top 20 · 50 · 100` por `rank`), guardados no localStorage (`bullio-cripto-bolhas`, `preferenciasBolhas.ts` com `useSyncExternalStore`: o servidor e a hidratação usam o padrão).
  4. `Bolhas` (posições em `posicionarBolhas.ts`) ou `TabelaCripto` (lista ordenável com `Tabela`; clique abre a moeda).
  5. "Por que o cripto está assim" (`NoticiasRecentes tema="cripto" limite={5}`).
- Dados: `useCotacoes({ grupos: ["cripto"], ids: ["USDBRL"] })`, `useIndicadores` (a cada 60 s) e `useComplementosCripto` (medo histórico, máximas e semana das 5 maiores; a cada 10 min). Contas puras em `calculos.ts` (testadas).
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

- **Faixa do topo sem os indicadores da 08** (`valor_mercado_total`, `var_valor_mercado_total`, `dominancia_eth`, `volume_total_24h`): `resumoMercado()` estima (valor total = valor do BTC ÷ dominância; variação e volume pelas moedas listadas) e a tela marca "(estimado)".
- **Bolhas**: o raio de todas é escalado para cobrir ~44% da área, então 12 ou 100 cabem sem sobrepor (testado em 328, 700 e 1000 px). Por valor de mercado o peso é a raiz (área proporcional). O peso vai em degraus (0,25 ponto de variação; 2 algarismos no valor de mercado) para as bolhas não pularem a cada pisca de preço. Bolha pequena (raio < 15 px) não tem texto; o nome e a variação vão no `title`/`aria-label`.
- Modo exemplo: as criptos de `criptosTop50Exemplo` entram paradas (sem simular preço); Top 100 mostra 50 e a legenda avisa. Taxa da rede e dias até o halving de exemplo ficam em `PainelCripto.tsx` (`REDE_EXEMPLO`) até a Integração pôr os indicadores novos em `indicadoresExemplo`.

## Armadilhas conhecidas

- Preços e valor de mercado são em **US$**; formate com `usd()`/`compacto()`, não `brl()`.
- `var_dia` de cripto é a variação de **24 h**, não "do dia".
- Uma notícia de cripto pode citar ativos de fora (SPX, DXY): o chip sem variação é normal.
- O plano grátis da CoinGecko às vezes responde 429 sem `Retry-After`: o coletor espera de 15 s a 60 s e tenta até 4 vezes (`RETRY_COINGECKO`). Não diminua os intervalos sem chave.
