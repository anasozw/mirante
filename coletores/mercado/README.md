# Coletor de mercado (tarefas 01 e 11)

Mantém `cotacoes` e `historico` atualizados para índices, moedas, commodities, ETFs e ações, a Selic em `indicadores` e o `historico_diario` dos ativos do Yahoo.

```bash
npm run coletor:mercado
```

## O que faz

| Laço | Frequência | O quê |
|---|---|---|
| cotações | 30 s (`MERCADO_INTERVALO_MS`) | Lê os ativos com `fonte` `brapi` (B3), `yahoo` ou `bcb`, busca cada fonte e faz `upsert` em `cotacoes` **só dos que mudaram de preço** |
| B3 fora do pregão | 10 min (`MERCADO_B3_FORA_PREGAO_MS`) | Fora de seg–sex 10h–18h (Brasília), os ativos da brapi (ações, ETFs e índices da B3) só são buscados a cada 10 min. Feriados não são considerados |
| histórico | 5 min (`MERCADO_HISTORICO_MS`) | Um ponto por ativo em `historico` (ts no minuto cheio) |
| limpeza | 1 h | Apaga do `historico` os pontos com mais de 24 h dos ativos deste coletor |
| Selic | 1x por dia (15 min se falhar) | SGS série 432 (Selic meta) → `indicadores` (`chave = 'selic'`) |
| histórico diário | na largada e a cada 6 h | Ativos com `fonte = 'yahoo'`: sem nenhum ponto, 5 anos (`range=5y`); depois `range=2y` e grava só do último dia gravado em diante (regrava o último, o pregão pode ter seguido). Calcula `var_30d` e `var_1a` da série e faz `update` em `cotacoes` |

Uma fonte que falha vai para o log e as outras seguem; nenhum erro derruba o loop.

## Arquivos

- `brapi.ts` — ações, ETFs e índices da B3 quando `MERCADO_FONTE_B3=brapi`. Vários tickers por requisição, token no cabeçalho `Authorization`. `IBOV` → `^BVSP`; o resto usa o próprio id. O plano grátis da brapi aceita só 1 ticker por requisição, por isso não é o padrão.
- `yahoo.ts` — índices de fora, DXY, moedas e commodities pelo endpoint `v8/finance/chart` (sem biblioteca) e, por padrão, também a B3 (~15 min de atraso). Mapa id → símbolo em `SIMBOLO_YAHOO`; ação ou ETF da B3 sem entrada no mapa vira `TICKER.SA` (`simboloYahoo`). Se o resumo (`meta`) de um símbolo estiver parado há mais de 7 dias, usa o fechamento diário do último mês: é o caso do minério (`TIO=F`), cujo `meta` traz um negócio isolado de 2021 e dava +21% falso.
- `bcb.ts` — SGS do Banco Central: Selic e, se algum ativo usar `fonte = 'bcb'`, câmbio (`SERIE_BCB`).
- `diario.ts` — `historico_diario` e `var_30d`/`var_1a` (`rodadaDiario`, dependências injetadas). Data de cada barra no fuso da bolsa (`meta.gmtoffset`). Um ativo por vez; o que falha vai para o log.
- `coletor.ts` — a rodada (quem está na vez, o que mudou, histórico). Dependências injetadas para teste.
- `banco.ts` — leituras e gravações no Supabase.
- `__fixtures__/` — respostas reais salvas das fontes, usadas nos testes dos mapeadores.

## Variáveis (`.env.local`)

| Variável | Padrão |
|---|---|
| `MERCADO_FONTE_B3` | `yahoo` (ou `brapi`) |
| `BRAPI_TOKEN` | obrigatória só com `MERCADO_FONTE_B3=brapi` |
| `MERCADO_INTERVALO_MS` | `30000` |
| `MERCADO_B3_FORA_PREGAO_MS` | `600000` |
| `MERCADO_HISTORICO_MS` | `300000` |

## Ativo novo

Ação ou ETF da B3: basta cadastrar em `ativos` com `fonte = 'brapi'` (o botão "Nova ação" do Preço-teto faz isso pela rota `/api/ativos`). A lista de `ativos` é relida a cada rodada, então a ação nova entra sem reiniciar o coletor (o banco guarda `brapi` para "B3"; quem busca é o que `MERCADO_FONTE_B3` disser). Yahoo: cadastre e acrescente o símbolo em `SIMBOLO_YAHOO` (sem ele, o ativo aparece no log como sem cotação).
