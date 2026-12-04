-- Mirante · schema inicial
-- Leitura pública (anon e authenticated), escrita só com a chave de serviço (service_role ignora RLS).
-- Realtime ligado em cotacoes e noticias.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type tipo_ativo as enum ('indice','moeda','commodity','etf','acao','fii','cripto');
create type nivel_impacto as enum ('baixo','medio','alto');

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

-- tudo que tem preço
create table ativos (
  id            text primary key,          -- ex.: 'IBOV', 'PETR4', 'BTC', 'USDBRL'
  nome          text not null,
  tipo          tipo_ativo not null,
  grupo         text,                      -- 'americas','europa','asia','moedas','commodities','etfs','acoes','cripto'
  casas         int  not null default 2,   -- casas decimais na tela
  ordem         int  not null default 0,
  fonte         text not null              -- 'brapi','yahoo','coingecko','bcb'
);

-- último preço de cada ativo (Realtime LIGADO nesta tabela)
create table cotacoes (
  ativo_id      text primary key references ativos(id) on delete cascade,
  preco         numeric not null,
  var_dia       numeric,                   -- em %
  var_7d        numeric,                   -- só cripto, em %
  valor_mercado numeric,                   -- só cripto, em US$
  atualizado_em timestamptz not null default now()
);

-- pontos do dia para o mini gráfico (guardar só 24h)
create table historico (
  ativo_id  text references ativos(id) on delete cascade,
  ts        timestamptz not null,
  preco     numeric not null,
  primary key (ativo_id, ts)
);
create index historico_ts_idx on historico (ts);

-- dados para preço-teto (ações)
create table fundamentos (
  ativo_id         text primary key references ativos(id) on delete cascade,
  dpa_12m          numeric,   -- dividendos por ação, últimos 12 meses
  lpa              numeric,   -- lucro por ação
  vpa              numeric,   -- valor patrimonial por ação
  anos_dividendos  int,       -- anos pagando, dos últimos 10
  volatilidade_1a  numeric,   -- % anualizada
  atualizado_em    timestamptz not null default now()
);

create table dividendos (
  ativo_id   text references ativos(id) on delete cascade,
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
create index noticias_publicada_em_idx on noticias (publicada_em desc);

-- ---------------------------------------------------------------------------
-- RLS: leitura pública, escrita só service_role
-- (service_role ignora RLS; sem política de insert/update/delete, anon não escreve)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['ativos','cotacoes','historico','fundamentos','dividendos','indicadores','noticias']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "leitura publica" on public.%I for select to anon, authenticated using (true)', t);
    execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table cotacoes, noticias;
