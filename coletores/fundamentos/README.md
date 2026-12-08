# Coletor de fundamentos

`npm run coletor:fundamentos` (loop de 24 h) ou `npx tsx coletores/fundamentos/index.ts --uma-vez`.

A cada rodada lê de `ativos` **todas as ações** (`tipo = 'acao'`, inclusive as adicionadas pelo usuário no /teto) e os ETFs e índices da B3 (`fonte = 'brapi'`). Um ativo por vez, com pausa de 1 s.

| O quê | Fonte | Grava em |
|---|---|---|
| Histórico diário (5 anos na 1ª vez, depois só o que falta) | Yahoo `/v8/finance/chart` (`PETR4.SA`, `^BVSP`, `^IBX50`…); se o Yahoo falhar ou vier curto (IFIX e SMLL só têm o dia), brapi | `historico_diario` |
| Volatilidade 1 ano, liquidez média 2 meses | do histórico acima (Yahoo, 1 ano) | `fundamentos` |
| Proventos, LPA, VPA, valor de mercado, indicadores, DRE anual | brapi `quote` com `modules=defaultKeyStatistics,financialData,incomeStatementHistory` | `dividendos`, `fundamentos` |
| Logo | `logourl` da brapi; se a brapi recusar a ação, a CDN aberta `icons.brapi.dev/icons/TICKER.svg` (só se existir) | `ativos.logo_url` |
| Resiliência a crises | `src/lib/resiliencia.ts` | `fundamentos.resiliencia`, `resiliencia_partes` |

## De onde sai cada campo novo de `fundamentos`

| Campo | Conta |
|---|---|
| `roe` (%) | `financialData.returnOnEquity × 100` |
| `payout` (%) | `dpa_12m ÷ lpa × 100` (null com LPA ≤ 0) |
| `lucro_liquido` | `defaultKeyStatistics.netIncomeToCommon` (12 meses) |
| `patrimonio_liquido` | `bookValue × sharesOutstanding` |
| `valor_mercado` | `marketCap` |
| `liquidez_media_2m` | média de fechamento × volume dos pregões dos últimos 61 dias |
| `divida_liquida` | `financialData.totalDebt − totalCash` |
| `ebitda` | `financialData.ebitda` |
| `liquidez_corrente` | `financialData.currentRatio` |
| `cobertura_juros` | EBIT ÷ \|despesa financeira\| do último ano da DRE (`interestExpense`, senão `financialExpenses`) |
| `anos_lucro` | anos com lucro líquido > 0 entre os 10 últimos da DRE anual |

Campo que não veio na rodada **mantém o valor do banco** (nunca apaga). O dividendo sob estresse usa os lucros anuais da DRE e os proventos somados por ano da data-com.

## O que falta no plano grátis da brapi (conferido em 08/12/2026)

As 100 requisições de teste do plano Pro acabaram em 08/12/2026. No plano grátis:
- só **PETR4, VALE3, ITUB4 e MGLU3** respondem; as outras ações (e as adicionadas pelo usuário, ex. EGIE3) dão 403. Delas o coletor grava só histórico, volatilidade, liquidez e logo;
- **sem módulos**: ficam `null` `vpa` (mantém o antigo), `roe`, `lucro_liquido`, `patrimonio_liquido`, `divida_liquida`, `ebitda`, `liquidez_corrente`, `cobertura_juros`, `anos_lucro` e, por isso, **toda a Resiliência** (`resiliencia` e as partes ficam `null`);
- vêm: `lpa` (`earningsPerShare`), `valor_mercado`, proventos, logo;
- histórico só de 3 meses (por isso o histórico vem do Yahoo).

Com um token de plano pago, nada muda no código: na próxima rodada os campos aparecem. As respostas com módulos que salvamos durante o teste estão em `__fixtures__/` (PETR4, ITUB4 banco, MGLU3 prejuízo).

## Armadilhas

- O `close` do Yahoo e da brapi já é ajustado por desdobramentos e grupamentos; o `adjustedClose` também desconta proventos (PETR4 de 2021 aparece a R$ 9 em vez de R$ 29), por isso o gráfico usa `close`.
- MGLU3 tem uma queda de 58% em um dia (26/10/2026, 12,69 → 5,30) na série da brapi: volatilidade de ~100–117%. A Resiliência não usa volatilidade; o Comparador só a usa quando falta a nota de Resiliência.
- O último dia gravado é sempre regravado (pode ter sido gravado com o pregão aberto).
- Se o primeiro dia gravado é mais novo que 4 anos (ex.: só os 3 meses da brapi), o coletor pede os 5 anos de novo. Ativo listado há menos de 4 anos pede 5 anos todo dia (é 1 pedido barato).
