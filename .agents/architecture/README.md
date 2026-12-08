# Arquitetura

## Caminho dos dados

```
fontes externas ──► coletores/ ──► Supabase (tabelas) ──Realtime──► navegador (pisca)
(Yahoo, brapi,      (Node, loop)    service_role escreve   anon lê
 CoinGecko, RSS…)                                          src/lib/teto.ts calcula na tela
```

- **Coletores** (`coletores/<nome>/index.ts`) rodam em loop no computador (depois num servidor pequeno). Escrevem com a chave de serviço (`supabaseServico()` de `coletores/comum/`). Gravam em `cotacoes` **só o que mudou**: cada gravação vira um evento do Realtime.
- **Supabase**: RLS em todas as tabelas, leitura pública (`anon`, `authenticated`), escrita só com `service_role`. Realtime ligado em `cotacoes` e `noticias`.
- **Telas** ao vivo são componentes `"use client"` que leem com `supabaseNavegador()` e assinam o Realtime; o preço pisca (`pisca-sobe`/`pisca-cai`) quando chega uma cotação nova.
- **Sem Supabase** (faltam as variáveis) ou com `NEXT_PUBLIC_USAR_EXEMPLO=1`, `usarExemplo()` é `true` e as telas usam `src/dados-exemplo/`, sempre marcados como exemplo na tela.

## Tabelas

Esquema em `supabase/migrations/` (`0001_inicial.sql`, `0002_rodada2.sql`); tipos iguais em `src/types/banco.ts`.

| Tabela | Para que serve | Quem escreve |
|---|---|---|
| `ativos` | tudo que tem preço: id, nome, tipo, grupo, casas, ordem, fonte; `logo_url`, `rank` (cripto), `adicionado_por_usuario` | `seed.sql`; coletor cripto (rank, logo) |
| `cotacoes` | último preço de cada ativo (**Realtime**): `var_dia`, `var_7d`, `valor_mercado`, `var_1h` (cripto), `var_30d`, `var_1a`, `volume_24h` | coletores de mercado e cripto |
| `historico` | pontos do dia (um a cada 5 min), **só 24 h**, para os mini gráficos | coletores de mercado e cripto (limpam o que passou de 24 h) |
| `historico_diario` | um fechamento por dia (`data`, `fechamento`), guardado por anos: gráficos de 1M até "Tudo" | coletores (rodada 2) |
| `fundamentos` | dados do preço-teto (`dpa_12m`, `lpa`, `vpa`, `anos_dividendos`, `volatilidade_1a`) e da página da ação (ROE, payout, lucro, dívida…, `resiliencia` 0–100 e `resiliencia_partes`) | coletor de fundamentos |
| `dividendos` | proventos (data com, valor, `dividendo` ou `jcp`) | coletor de fundamentos |
| `indicadores` | números soltos: `selic`, `medo_ganancia`, `dominancia_btc` | coletores de mercado (Selic) e cripto |
| `indicadores_historico` | valor de cada indicador por dia (medo e ganância de ontem, de 7 dias…) | coletor cripto (rodada 2) |
| `cripto_detalhes` | página da moeda: oferta, FDV, máxima e mínima históricas, descrição, site | coletor cripto (rodada 2) |
| `noticias` | notícias (Realtime): impacto, tema, ativos; `outras_fontes` (`[{ fonte, url }]`), `regiao`, `idioma`, `titulo_original` | coletor de notícias |

`historico` × `historico_diario`: o primeiro é o "dia de hoje" em alta resolução e é apagado depois de 24 h; o segundo é a série longa, um ponto por dia. Gráfico de 1 dia lê `historico`; 1M ou mais lê `historico_diario`.

## Decisões que valem para todos

**Ativos**
- Lista em `supabase/seed.sql`, igual a `src/dados-exemplo/ativos.ts` (um teste confere id, nome, tipo, grupo, casas, ordem e fonte). O seed só tem as colunas da 0001; `logo_url`, `rank` e `adicionado_por_usuario` vêm dos coletores.
- Ids: `IBOV`, `IFIX`, `SMLL`, `IBXL`, `SPX`, `IXIC` (Nasdaq Composite), `DJI`, `VIX`, `RUT`, `GSPTSE`, `FTSE`, `DAX`, `CAC40`, `STOXX50E`, `IBEX`, `SMI`, `N225`, `HSI`, `SSEC`, `KOSPI`, `NIFTY50`, `ASX200`, `SZSE`, `BSESN`, `DXY`, `USDBRL`, `EURBRL`, `GBPBRL`, `EURUSD`, `USDJPY`, `BRENT`, `WTI`, `OURO`, `PRATA`, `MINERIO`, `SOJA`; ETFs e ações pelo ticker da B3 (`BOVA11`, `PETR4`…); criptos pelo símbolo (`BTC`, `ETH`…).
- `grupo`: `americas`, `europa`, `asia`, `moedas`, `commodities`, `etfs`, `acoes`, `cripto`. Títulos na tela: `ROTULO_GRUPO` (`src/types/rotulos.ts`).
- **DXY não tem grupo** (`grupo = null`): aparece só nos cartões do topo do Panorama (`CARTOES_PANORAMA`), não nas tabelas.
- `fonte`: índices da B3, ETFs e ações = `brapi`; índices de fora, DXY, moedas e commodities = `yahoo`; criptos = `coingecko`. O banco guarda só o id; cada coletor tem o próprio mapa id → símbolo (ex.: `SPX` → `^GSPC`). `brapi` no banco quer dizer "B3": **as cotações da B3 vêm do Yahoo** por padrão (`MERCADO_FONTE_B3`, ver o módulo mercado).
- **A Selic não é um ativo**: fica em `indicadores` (`chave = 'selic'`), junto com `medo_ganancia` e `dominancia_btc`.
- Cripto: `preco` e `valor_mercado` em US$; `var_dia` é a variação de 24 h.

**Next.js 16 com Cache Components** (`cacheComponents: true`, `partialPrefetching: true`)
- Esta versão muda bastante: leia `node_modules/next/dist/docs/` antes de usar uma API.
- `params` e `searchParams` são Promises. Quem lê precisa estar dentro de `<Suspense>` (veja `src/app/acao/[ticker]/page.tsx`); senão o build falha.
- Dados que mudam a cada requisição (Supabase, `Date.now()`, `new Date()`) em Server Components também precisam de `<Suspense>` ou de `"use cache"`. Telas ao vivo leem no navegador (componente `"use client"`).
- O Next mantém a página anterior montada e escondida ao navegar (`<Activity>`): não use ids fixos de DOM que possam repetir entre páginas (use `useId`) e não presuma que só existe uma `<h1>` no documento.
- O `npm run dev` que fica aberto muitos dias, recebendo arquivos novos (merges), pode dar "module factory is not available" / "Could not validate `instant`": reinicie o servidor antes de achar que é erro do código.

**Dados de exemplo** (`src/dados-exemplo/`): mesmos tipos do banco, momento de referência `REFERENCIA_EXEMPLO` (04/12/2026 18h UTC). Além das tabelas da 0001, há `historicoDiarioExemplo(id)` (2 anos, só os cartões do Panorama, as ações e as 5 maiores criptos: `IDS_HISTORICO_DIARIO_EXEMPLO`), `criptoDetalhesExemplo`, `medoGananciaHistoricoExemplo()` (30 dias) e `criptosTop50Exemplo` (rank 13 a 50, fora do seed). Séries inventadas são determinísticas (servidor e navegador batem).

**Componentes compartilhados** (`src/components/ui/`, importe de `@/components/ui`): `Bloco`, `Cabecalho`, `Chip`, `Segmentado`, `Tabela`, `Variacao`, `Selo`, `Barra`, `AvisoExemplo`, `AoVivo`, `EmConstrucao`, `Logo`, `MenuLateral`, e na rodada 2:
- `GraficoLinha`: linha em SVG que mede o próprio container, eixo de datas, tooltip, `area`, `linhaExtra` (valor fixo, ex. teto, ou série, ex. média) e seleção arrastando (variação em % e em valor). Pontos com `pontosDiarios()` / `pontosHistorico()`; use `diario` para dados de `historico_diario`.
- `Medidor`: velocímetro 0–100 (medo e ganância, Resiliência).
- `LogoAtivo`: `logo_url` redondo; sem logo (ou se falha), círculo com as iniciais.
