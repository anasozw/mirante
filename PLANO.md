# Bullio — plano do projeto

Site de dados de mercado e preço-teto de ações. Cotações que piscam em tempo real, panorama cripto, preço-teto (Bazin e Graham), comparador e notícias que movem o mercado.

O protótipo visual está em `referencia/prototipo.html` (abra no navegador). Ele é a referência de **layout e comportamento**; os dados dele são de exemplo. As cores **não** seguem o protótipo: a marca Bullio é preto `#0b0b0b` e dourado `#e8b931` (regras em `.agents/standards/visual.md`).

> Nada no site é recomendação de investimento. Isso aparece no rodapé de todas as páginas.

---

## 1. Telas

| Rota | O que mostra |
|---|---|
| `/` Panorama | 6 cartões no topo (Ibovespa, S&P 500, DXY, USD/BRL, Brent, BTC) com mini gráfico do dia; tabelas: Índices Américas, Europa, Ásia e Oceania, Moedas, Commodities, ETFs. Preço pisca verde ao subir e vermelho ao cair. |
| `/cripto` | Bolhas (tamanho = variação 24h absoluta, cor = sinal), índice de medo e ganância, dominância do BTC, tabela (preço, 24h, 7d, valor de mercado). |
| `/teto` | Simulador (ação + Bazin/Graham + rendimento 3–12%) e tabela de todas as ações: teto médio, cotação, margem, status, Bazin 6%, Graham, DY, P/VP. Busca, ordenação, filtro "só com margem". |
| `/acao/[ticker]` | Página da ação: cotação, teto pelos modelos, histórico de dividendos, gráfico de preço × teto. |
| `/comparar` | Até 4 ações lado a lado, nota 0–100. |
| `/noticias` | Notícias das últimas 24h, com nível de impacto (baixo, médio, alto), tema e ativos afetados. Busca e filtros. |

---

## 2. Stack

- **Next.js (App Router) + TypeScript + Tailwind** — front e rotas de API num projeto só.
- **Supabase** — Postgres (banco) + **Realtime** (avisa o navegador quando uma cotação muda; é isso que faz piscar).
- **Coletores** — scripts Node/TypeScript em `coletores/` que buscam dados nas fontes e gravam no Supabase. Rodam em loop (`setInterval`). Em desenvolvimento rodam no seu computador; depois vão para um servidor pequeno (Railway, Fly.io ou similar).
- **Vitest** — testes das fórmulas.

Fluxo dos dados:

```
fontes externas ──► coletores/ ──► Supabase (tabelas) ──Realtime──► navegador (pisca)
                                         ▲
                       src/lib/teto.ts (fórmulas) usa fundamentos + cotações
```

---

## 3. Banco de dados (Supabase)

```sql
-- tudo que tem preço
create type tipo_ativo as enum ('indice','moeda','commodity','etf','acao','fii','cripto');

create table ativos (
  id            text primary key,          -- ex.: 'IBOV', 'PETR4', 'BTC', 'USDBRL'
  nome          text not null,
  tipo          tipo_ativo not null,
  grupo         text,                      -- 'americas','europa','asia','moedas','commodities','etfs'
  casas         int  not null default 2,   -- casas decimais na tela
  ordem         int  not null default 0,
  fonte         text not null              -- 'brapi','yahoo','coingecko','bcb'
);

-- último preço de cada ativo (Realtime LIGADO nesta tabela)
create table cotacoes (
  ativo_id      text primary key references ativos(id),
  preco         numeric not null,
  var_dia       numeric,                   -- em %
  var_7d        numeric,                   -- só cripto
  valor_mercado numeric,                   -- só cripto, em US$
  atualizado_em timestamptz not null default now()
);

-- pontos do dia para o mini gráfico (guardar só 24h)
create table historico (
  ativo_id  text references ativos(id),
  ts        timestamptz not null,
  preco     numeric not null,
  primary key (ativo_id, ts)
);

-- dados para preço-teto (ações)
create table fundamentos (
  ativo_id         text primary key references ativos(id),
  dpa_12m          numeric,   -- dividendos por ação, últimos 12 meses
  lpa              numeric,   -- lucro por ação
  vpa              numeric,   -- valor patrimonial por ação
  anos_dividendos  int,       -- anos pagando, dos últimos 10
  volatilidade_1a  numeric,   -- % anualizada
  atualizado_em    timestamptz not null default now()
);

create table dividendos (
  ativo_id   text references ativos(id),
  data_com   date not null,
  valor      numeric not null,
  tipo       text,            -- 'dividendo','jcp'
  primary key (ativo_id, data_com, tipo)
);

-- números soltos: selic, medo e ganância, dominância btc
create table indicadores (
  chave         text primary key,  -- 'selic','medo_ganancia','dominancia_btc'
  valor         numeric not null,
  rotulo        text,
  atualizado_em timestamptz not null default now()
);

create type nivel_impacto as enum ('baixo','medio','alto');

create table noticias (
  id            bigint generated always as identity primary key,
  titulo        text not null,
  url           text not null unique,
  fonte         text not null,
  publicada_em  timestamptz not null,
  impacto       nivel_impacto not null default 'baixo',
  tema          text,                 -- 'juros','cambio','commodities','empresas','cripto'...
  ativos        text[] default '{}'   -- ids de ativos afetados
);
```

Leitura pública (RLS: `select` liberado para `anon`), escrita só com a chave de serviço (usada pelos coletores).

---

## 4. Fontes de dados

Confirme limites e termos do plano grátis de cada uma antes de usar.

| Dado | Fonte sugerida |
|---|---|
| Ações, FIIs, ETFs da B3, dividendos, LPA/VPA | brapi.dev (precisa de token) |
| Índices mundiais, commodities, DXY | Yahoo Finance (via biblioteca `yahoo-finance2`) |
| Selic, câmbio oficial | API SGS do Banco Central |
| Cripto (preço, 24h, 7d, valor de mercado, dominância) | CoinGecko API |
| Medo e ganância cripto | alternative.me (Fear & Greed Index) |
| Notícias | RSS de portais de economia |

Frequência: cotações a cada 15–60 s em horário de pregão, cripto a cada 30–60 s, fundamentos 1x por dia, notícias a cada 15 min.

---

## 5. Fórmulas (iguais ao protótipo)

- **Bazin:** `teto = dpa_12m ÷ rendimento` (rendimento padrão 6%)
- **Graham:** `teto = √(22,5 × LPA × VPA)` (só se LPA e VPA > 0)
- **Teto médio:** média dos modelos disponíveis
- **Margem:** `(teto − cotação) ÷ teto`
- **DY:** `dpa_12m ÷ cotação` · **P/VP:** `cotação ÷ vpa`
- **Nota do comparador (0–100):** preço 35% (margem Bazin 6%, −30% → 0, +30% → 100) · renda 20% (DY 0% → 0, 12% → 100) · dividendo 20% (anos_dividendos × 10) · resiliência 25% (volatilidade 60% → 0, 15% → 100)

---

## 6. Ordem de construção

1. **00 Fundação** — sozinho, primeiro. Cria o projeto, o banco, os tipos e os dados de exemplo.
2. Em paralelo, cada um no seu worktree:
   - **01 Coletor de mercado**
   - **02 Coletor cripto**
   - **03 Fundamentos e fórmulas**
   - **04 Telas Panorama e Cripto**
   - **05 Telas Preço-teto, Ação e Comparar**
   - **06 Notícias** (coletor + tela)
3. **07 Integração** — junta tudo, liga Realtime de ponta a ponta, revisa.

As telas (04, 05, 06) começam usando os dados de exemplo da Fundação, então não precisam esperar os coletores.

---

## 7. Rodada 2

Referência: o Visão de Mercado (prints que a Ana mostrou). Objetivo: cada tela responde "como está e por quê" em poucos segundos.

1. **07 Integração**, sozinha e primeiro: fecha as pendências da rodada 1, cria o banco da rodada 2 (`0002_rodada2.sql`), os componentes compartilhados (`GraficoLinha`, `Medidor`, `LogoAtivo`), os dados de exemplo novos e a tabela de donos da rodada 2 (hoje em `.agents/AGENT.md`).
2. Em paralelo, cada uma no seu worktree:
   - **08** Página da cripto (`/cripto/[id]`) e coletor cripto completo (top 100, detalhes, histórico diário, rede Bitcoin)
   - **09** Panorama cripto v2 (cartões do topo, 5 maiores, bolhas com controles)
   - **10** Página da ação v2 e Resiliência a crises
   - **11** Preço-teto v2 (logos, colunas, filtros, "Nova ação") e Panorama (índices novos, bandeiras, gráfico)
   - **12** Notícias v2 (região, fontes internacionais, tradução, "também publicado por")
   - **13** Calendário de proventos
3. Depois: uma integração curta da rodada 2. Rodada 3: FIIs e Carteiras (com login).
