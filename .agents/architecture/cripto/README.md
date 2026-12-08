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
- **Página `/cripto/[id]`** (`src/app/cripto/[id]/page.tsx` → `src/components/cripto-moeda/PaginaCripto.tsx`, dona: 08): seletor rápido (BTC, ETH, SOL, BNB, XRP), topo com logo, nome, uma frase (1ª frase da descrição ou "É a Nª maior…"), preço em US$ que pisca, em R$ (pelo `USDBRL`) e variação 24 h; `Segmentado` **Visão geral · Gráfico · O projeto · Notícias**. Id desconhecido: "Moeda não encontrada".
  - `useMoeda.ts`: `useMoeda(id)` lê `ativos`, `cripto_detalhes`, `historico_diario` da moeda e do `USDBRL` (em páginas de 1000); `useNoticiasMoeda(id)` lê as notícias das últimas 72 h que citam o id (`ativos @> {id}`) e recebe as novas pelo Realtime. Sem Supabase: `src/dados-exemplo/` (inclui `criptosTop50Exemplo`).
  - `AbaGrafico.tsx`: períodos 1M/6M/1A/5A/Tudo, US$/R$ (dólar de cada dia do `historico_diario` do USDBRL; sem ele, o de hoje), média de 200 dias (calculada na série toda), escala log, arrastar para a variação. Usa `GraficoEscala.tsx`, **cópia temporária** do `GraficoLinha` com `log` (pedido no PENDENCIAS.md).
  - `VisaoGeral.tsx`: cartões; sem `cripto_detalhes` (fora do top 20) mostra só valor de mercado, volume e variações, com uma nota.
  - `calculos.ts`: contas puras (períodos, média móvel, R$, marcas log, casas do preço, notícias do ativo), testadas em `cripto-moeda.test.ts`.
- **Coletor** `coletores/cripto/` (`npm run coletor:cripto`; uma rodada de cada laço e sai: `npm run coletor:cripto -- --uma`):
  - `index.ts` (laços), `fontes.ts` (CoinGecko, `/global`, medo e ganância), `top100.ts` (top 100 → `ativos`), `detalhes.ts` (`cripto_detalhes`, `historico_diario`, mempool.space), `descricoes.ts` (resumos em português escritos à mão), `limite.ts` (fila das chamadas à CoinGecko), `mapa.ts` (`MAPA_COINGECKO`, ids fixos das 12 do seed).
  - Testes com respostas reais salvas em `__fixtures__/` (`coletor08.test.ts`, `cripto.test.ts`).

## Tabelas

Lê `ativos` (todas, para não repetir id), `cotacoes`, `cripto_detalhes`, `historico_diario`. Escreve:
- `ativos`: cria as criptos do top 100 que faltam (`tipo`/`grupo` `cripto`, `fonte` `coingecko`, `casas` pelo preço, `ordem` = 100 + rank); atualiza `rank` e `logo_url` de todas. Quem sai do top fica com `rank = null` (não é apagada).
- `cotacoes` (preço, `var_1h`, `var_dia` = 24 h, `var_7d`, `var_30d`, `var_1a`, `valor_mercado`, `volume_24h`, em US$; só o que mudou) e `historico` (ponto a cada 5 min, limpa > 24 h).
- `indicadores` e um ponto por dia em `indicadores_historico`: `valor_mercado_total`, `var_valor_mercado_total`, `dominancia_btc`, `dominancia_eth`, `volume_total_24h`, `medo_ganancia` (na 1ª rodada, 400 dias de histórico), `btc_taxa_satvb`, `btc_halving_dias`.
- `cripto_detalhes` (top 20) e `historico_diario` (top 20).

## Coletor e intervalos

| Laço | Frequência | Fonte |
|---|---|---|
| top 100 + cotações (1 chamada; +1 se alguma do seed saiu do top) | 60 s | CoinGecko `/coins/markets` |
| indicadores do mercado | 10 min | CoinGecko `/global` |
| rede Bitcoin (taxa e halving) | 10 min | mempool.space `/api/v1/fees/recommended`, `/api/blocks/tip/height` |
| fechamento de hoje das 20 maiores; histórico completo das que não têm | 10 min | cotações já lidas; CoinGecko `/coins/{id}/market_chart` |
| medo e ganância | 1 h | alternative.me `/fng/` |
| detalhes das 20 maiores (refaz quem tem mais de 20 h) | 1 h | `/coins/markets` (oferta, FDV, máxima, mínima) + `/coins/{id}` (site) |
| limpeza do `historico` | 1 h | — |

`COINGECKO_API_KEY` é opcional (plano "demo"). Todas as chamadas à CoinGecko passam pela fila de `limite.ts`: 1 a cada 12 s sem chave, 1 a cada 2,5 s com chave. Na 1ª rodada (40 chamadas de histórico e detalhes) o coletor leva uns 10 min para encher tudo.

## Decisões

- O símbolo não identifica a moeda na CoinGecko (vários tokens usam "ton", "link"): use o id de `MAPA_COINGECKO`.
- Rótulos do medo e ganância em português (`rotuloMedoGanancia`: < 25 Medo extremo, < 45 Medo, < 55 Neutro, < 75 Ganância, senão Ganância extrema).
- Dados de exemplo da rodada 2: `criptoDetalhesExemplo` (12 moedas), `medoGananciaHistoricoExemplo()` (30 dias), `criptosTop50Exemplo` (rank 13–50, **não** estão no seed: o coletor cadastra o top 100), `historicoDiarioExemplo` das 5 maiores. No exemplo, as 12 do seed têm `rank` 1–12.
- Medidor semicircular pronto em `@/components/ui` (`Medidor`); logos com `LogoAtivo`.

- **Faixa do topo quando faltam os indicadores do coletor** (antes da 1ª rodada do coletor da 08, ou no exemplo: `valor_mercado_total`, `var_valor_mercado_total`, `dominancia_eth`, `volume_total_24h`): `resumoMercado()` estima (valor total = valor do BTC ÷ dominância; variação e volume pelas moedas listadas) e a tela marca "(estimado)".
- **Bolhas**: o raio de todas é escalado para cobrir ~44% da área, então 12 ou 100 cabem sem sobrepor (testado em 328, 700 e 1000 px). Por valor de mercado o peso é a raiz (área proporcional). O peso vai em degraus (0,25 ponto de variação; 2 algarismos no valor de mercado) para as bolhas não pularem a cada pisca de preço. Bolha pequena (raio < 15 px) não tem texto; o nome e a variação vão no `title`/`aria-label`.
- Modo exemplo: as criptos de `criptosTop50Exemplo` entram paradas (sem simular preço); Top 100 mostra 50 e a legenda avisa. Taxa da rede e dias até o halving de exemplo ficam em `PainelCripto.tsx` (`REDE_EXEMPLO`) até a Integração pôr os indicadores novos em `indicadoresExemplo`.
- **Id das criptos novas** = símbolo em maiúsculas (`figr_heloc` → `FIGR_HELOC`). Se o símbolo não serve (ex.: em chinês), já é de outro ativo não cripto ou se repete no top, usa o id da CoinGecko em maiúsculas (`BIANRENSHENG`). As da lista fixa (`MAPA_COINGECKO`) mantêm o id do seed (a CoinGecko chama TON de "gram", mas o id é `the-open-network` → `TON`).
- **`historico_diario`**: o ponto da CoinGecko de 00:00 UTC do dia D é o fechamento do dia D−1; o ponto de hoje é regravado a cada 10 min (o último do dia fica). Datas em UTC.
- **Descrição**: sem API de tradução, só as moedas de `descricoes.ts` (as 10 maiores e mais ADA e LINK, por id da CoinGecko) ganham `descricao`; as outras do top 20 têm os outros campos e `descricao = null`. O texto em inglês não é gravado. FIGR_HELOC (8ª) ficou sem texto: é um token de empréstimos com garantia de imóvel da Figure e não achei fonte segura para descrever.
- `btc_taxa_satvb` = `halfHourFee` do mempool.space; `btc_halving_dias` = blocos até o próximo múltiplo de 210.000 × 10 min.

## Armadilhas conhecidas

- **O plano grátis da CoinGecko só dá 365 dias de histórico** (`days=max` responde 401, `error_code` 10012). O coletor tenta `max`, cai para 365 e não tenta `max` de novo. "5A" e "Tudo" mostram 1 ano até haver plano pago ou outra fonte.
- O limite público real ficou perto de 5 chamadas por minuto: com 1 a cada 6 s vinha 429. Não diminua o intervalo da fila sem chave.
- O id é tirado do símbolo a cada rodada; não há coluna com o id da CoinGecko em `ativos`. Se uma moeda sair do top e outra com o mesmo símbolo entrar, a nova herda o id (pedido no PENDENCIAS.md).
- Preços e valor de mercado são em **US$**; formate com `usd()`/`compacto()`, não `brl()`.
- `var_dia` de cripto é a variação de **24 h**, não "do dia".
- Uma notícia de cripto pode citar ativos de fora (SPX, DXY): o chip sem variação é normal.
- O plano grátis da CoinGecko às vezes responde 429 sem `Retry-After`: o coletor espera de 15 s a 60 s e tenta até 4 vezes (`RETRY_COINGECKO`), segurando a fila.
