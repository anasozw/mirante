-- Bullio · rodada 2
-- Colunas e tabelas novas para as telas da rodada 2 (página da cripto, página da ação,
-- Resiliência a crises, gráficos de 1M até "Tudo", notícias internacionais).
-- Rode depois da 0001 e, em seguida, o seed (supabase/seed.sql) de novo.
-- Tabelas novas: leitura pública, escrita só service_role, sem Realtime.

-- ---------------------------------------------------------------------------
-- ativos
-- ---------------------------------------------------------------------------
alter table ativos add column logo_url text;
alter table ativos add column rank int;                         -- posição por valor de mercado (cripto)
alter table ativos add column adicionado_por_usuario boolean not null default false;

-- ---------------------------------------------------------------------------
-- cotacoes: variações e volume
-- ---------------------------------------------------------------------------
alter table cotacoes add column var_1h numeric;                 -- em %, só cripto
alter table cotacoes add column var_30d numeric;                -- em %
alter table cotacoes add column var_1a numeric;                 -- em %
alter table cotacoes add column volume_24h numeric;             -- na moeda do preço

-- ---------------------------------------------------------------------------
-- um fechamento por dia, guardado por anos (gráficos de 1M até "Tudo")
-- ---------------------------------------------------------------------------
create table historico_diario (
  ativo_id   text references ativos(id) on delete cascade,
  data       date not null,
  fechamento numeric not null,
  primary key (ativo_id, data)
);

-- ---------------------------------------------------------------------------
-- detalhes de cada cripto (página da moeda)
-- ---------------------------------------------------------------------------
create table cripto_detalhes (
  ativo_id      text primary key references ativos(id) on delete cascade,
  circulante    numeric,
  oferta_total  numeric,
  oferta_max    numeric,
  fdv           numeric,          -- valor totalmente diluído, US$
  ath           numeric,          -- máxima histórica, US$
  ath_data      date,
  atl           numeric,          -- mínima histórica, US$
  atl_data      date,
  descricao     text,             -- "Em resumo", em português
  site          text,
  atualizado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- valores de indicadores dia a dia (medo e ganância de ontem e de 7 dias atrás etc.)
-- ---------------------------------------------------------------------------
create table indicadores_historico (
  chave text not null,
  data  date not null,
  valor numeric not null,
  primary key (chave, data)
);

-- ---------------------------------------------------------------------------
-- fundamentos da página da ação e da Resiliência a crises
-- ---------------------------------------------------------------------------
alter table fundamentos
  add column roe numeric,                 -- %
  add column payout numeric,              -- %
  add column lucro_liquido numeric,       -- R$, 12 meses
  add column patrimonio_liquido numeric,  -- R$
  add column valor_mercado numeric,       -- R$
  add column liquidez_media_2m numeric,   -- R$ negociados por dia, média de 2 meses
  add column divida_liquida numeric,      -- R$
  add column ebitda numeric,              -- R$, 12 meses
  add column liquidez_corrente numeric,   -- ativo circulante ÷ passivo circulante
  add column cobertura_juros numeric,     -- EBIT ÷ despesa financeira
  add column anos_lucro int,              -- anos com lucro, dos últimos 10
  add column resiliencia int,             -- nota 0–100
  add column resiliencia_partes jsonb;    -- { endividamento, cobertura_juros, liquidez, estabilidade_lucro, dividendo_estresse } cada um 0–100 ou null

-- ---------------------------------------------------------------------------
-- notícias
-- ---------------------------------------------------------------------------
alter table noticias add column outras_fontes jsonb not null default '[]';  -- [{ fonte, url }]
alter table noticias add column regiao text[] not null default '{}';        -- 'brasil','eua','china','europa','mundo'
alter table noticias add column idioma text not null default 'pt';
alter table noticias add column titulo_original text;                       -- quando o título foi traduzido

-- ---------------------------------------------------------------------------
-- RLS das tabelas novas: leitura pública, escrita só service_role (igual à 0001)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['historico_diario','cripto_detalhes','indicadores_historico']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "leitura publica" on public.%I for select to anon, authenticated using (true)', t);
    execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end
$$;
