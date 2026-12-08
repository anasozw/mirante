# 07 — Integração + base da rodada 2 (rodar sozinha, antes da rodada 2)

Leia `PLANO.md` (inclusive a seção "Rodada 2"), `CLAUDE.md` e `PENDENCIAS.md`.

As tarefas 01 a 06 já estão na `main`. Esta tarefa fecha o que sobrou e **prepara tudo o que é compartilhado** para que as tarefas 08 a 13 rodem em paralelo sem mexer na pasta umas das outras. Durante a 07 você é dona de todas as pastas.

## Parte A — fechar a rodada 1
1. Resolver o que está aberto em `PENDENCIAS.md`:
   - Trocar a lista de "Por que o cripto está assim" (`src/components/cripto/NoticiasCripto.tsx` e `useNoticiasCripto.ts`) por `<NoticiasRecentes tema="cripto" limite={5} variacoes={...} />` de `src/components/noticias/`. Apague o que ficar sem uso.
   - Coluna `outras_fontes` (Parte B) e trocar `juntarFonte` em `coletores/noticias/agrupar.ts` para guardar `{ fonte, url }` de cada portal.
2. Marcar como resolvidas no `PENDENCIAS.md` as que forem fechadas (mesmo formato das outras: "> Feito: ...").

## Parte B — banco para a rodada 2
Crie `supabase/migrations/0002_rodada2.sql` e atualize `src/types/banco.ts`. **Não aplique no Supabase**: você não tem acesso de administrador ao banco. Quando o arquivo estiver commitado, avise no fim do seu trabalho; a Ana aplica a migration e o seed. Até lá, teste com os dados de exemplo.

```sql
-- ativos
alter table ativos add column logo_url text;
alter table ativos add column rank int;                         -- posição por valor de mercado (cripto)
alter table ativos add column adicionado_por_usuario boolean not null default false;

-- cotacoes: variações e volume
alter table cotacoes add column var_1h numeric;                 -- em %, só cripto
alter table cotacoes add column var_30d numeric;                -- em %
alter table cotacoes add column var_1a numeric;                 -- em %
alter table cotacoes add column volume_24h numeric;

-- um fechamento por dia, guardado por anos (gráficos de 1M até "Tudo")
create table historico_diario (
  ativo_id   text references ativos(id) on delete cascade,
  data       date not null,
  fechamento numeric not null,
  primary key (ativo_id, data)
);

-- detalhes de cada cripto (página da moeda)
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

-- valores de indicadores dia a dia (medo e ganância de ontem e de 7 dias atrás etc.)
create table indicadores_historico (
  chave text not null,
  data  date not null,
  valor numeric not null,
  primary key (chave, data)
);

-- fundamentos da página da ação e da Resiliência a crises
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

-- notícias
alter table noticias add column outras_fontes jsonb not null default '[]';  -- [{ fonte, url }]
alter table noticias add column regiao text[] not null default '{}';        -- 'brasil','eua','china','europa','mundo'
alter table noticias add column idioma text not null default 'pt';
alter table noticias add column titulo_original text;                       -- quando o título foi traduzido
```
Mais: RLS e grants de leitura pública nas 3 tabelas novas, como na 0001 (escrita só service_role). Realtime **não** é preciso nelas.

Seed (`supabase/seed.sql` e `src/dados-exemplo/ativos.ts`, mantendo o teste que compara os dois): acrescentar `RUT` (Russell 2000, americas, yahoo), `GSPTSE` (S&P/TSX Composite, americas, yahoo), `SZSE` (Shenzhen Component, asia, yahoo) e `BSESN` (BSE Sensex, asia, yahoo); renomear o nome de `IXIC` para "Nasdaq Composite". (A Ana roda o seed junto com a migration.)

## Parte C — base compartilhada
1. `src/dados-exemplo/`: dados de exemplo (marcados como exemplo) para tudo que é novo: `historico_diario` de 2 anos para os ativos dos cartões do Panorama, as ações e as 5 maiores criptos; `cripto_detalhes` das 12 criptos; `indicadores_historico` de medo e ganância de 30 dias; os campos novos de `fundamentos` e de `noticias`; mais ~40 criptos de exemplo (rank 13 a 50) para o Top 50 das bolhas, sem entrar no seed.
2. `src/components/ui/`:
   - `GraficoLinha`: gráfico de linha em SVG que mede o próprio container (ResizeObserver), com eixo de datas, tooltip ao passar o mouse, área sob a linha opcional, linha extra opcional (média ou teto) e **seleção de intervalo arrastando** (mostra a variação entre as duas datas, em % e em valor). Testes da matemática (escalas, variação do intervalo).
   - `Medidor`: velocímetro semicircular 0–100 com rótulo (para medo e ganância e para a Resiliência).
   - `Logo de ativo` (`LogoAtivo`): mostra `logo_url`; sem logo, um círculo com as iniciais.
3. Menu lateral: novo item **Calendário** (`/calendario`) com ícone de calendário, depois de Notícias, e a página `src/app/calendario/page.tsx` com o `EmConstrucao`.
4. `CLAUDE.md`: troque a tabela "Pastas e donos" pela da rodada 2 (abaixo) e acrescente nas "Decisões da Fundação" o que você criou na Parte B e C.

| Pasta | Dono (rodada 2) |
|---|---|
| `supabase/`, `src/types/`, `src/lib/supabase.ts`, `src/lib/formato.ts`, `src/components/ui/`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/manifest.ts`, `src/dados-exemplo/`, `public/`, `scripts/`, `coletores/comum/` | 07 Integração (ninguém mexe na rodada 2; pedidos no PENDENCIAS.md) |
| `coletores/cripto/`, `src/app/cripto/[id]/`, `src/components/cripto-moeda/` | 08 Página da cripto |
| `src/app/cripto/page.tsx`, `src/components/cripto/` | 09 Panorama cripto v2 |
| `coletores/fundamentos/`, `src/lib/teto.ts`, `src/lib/resiliencia.ts`, `src/app/acao/`, `src/components/acao/` | 10 Página da ação v2 |
| `coletores/mercado/`, `src/app/page.tsx`, `src/components/panorama/`, `src/app/teto/`, `src/app/comparar/`, `src/components/teto/`, `src/app/api/ativos/`, `src/hooks/useCotacoes.ts` | 11 Preço-teto v2 e Panorama |
| `coletores/noticias/`, `src/app/noticias/`, `src/components/noticias/` | 12 Notícias v2 |
| `src/app/calendario/`, `src/components/calendario/` | 13 Calendário de proventos |

## Parte D — de ponta a ponta
1. Rodar `npm --prefix coletores run todos` e `npm run dev` com `NEXT_PUBLIC_USAR_EXEMPLO` vazio; abrir todas as telas e conferir que os preços piscam com dados reais.
2. Conferir cada tela em 360, 768 e 1280 px, claro e escuro.
3. Conferir 3 ações na mão: Bazin, Graham e margem batem com a conta feita fora.
4. `README.md`: como rodar tudo e quais variáveis preencher.

## Pronto quando
Build, lint e testes passam; a migration 0002 e o seed estão escritos e commitados (a Ana aplica); as telas antigas funcionam com dados reais; `CLAUDE.md` tem a tabela da rodada 2. Commit e push.

## Parte E — organizar a documentação para os agentes (`.agents/`)
Faça depois das partes A a D. Objetivo: em vez de um `CLAUDE.md` enorme que todo agente lê inteiro, um **mapa curto** que manda cada agente ler só o que a tarefa dele precisa.

1. Crie esta estrutura:
```
.agents/
├── AGENT.md              porta de entrada (até ~80 linhas)
├── architecture/
│   ├── README.md         visão geral
│   ├── mercado/README.md
│   ├── cripto/README.md
│   ├── acoes-teto/README.md
│   ├── noticias/README.md
│   └── calendario/README.md
├── standards/
│   ├── visual.md
│   ├── codigo.md
│   └── seguranca.md
├── gitflow/README.md
├── plans/venda.md
└── skills/
    ├── revisar-branch/SKILL.md
    ├── fechar-tarefa/SKILL.md
    └── nova-tarefa/SKILL.md
```
2. **`AGENT.md`**: o que é o Bullio (3 linhas); mapa do repositório (o que fica em `src/app`, `src/components`, `src/lib`, `src/types`, `coletores/`, `supabase/`, `public/`, `tarefas/`); **"O que ler antes de mexer"**: (1) sempre `architecture/README.md` e `standards/codigo.md`; (2) se mexer em tela, `standards/visual.md`; (3) **só** o README do módulo da tarefa, numa tabela "Vai mexer em… → Leia…"; a tabela de **pastas e donos** da rodada atual; o processo do `PENDENCIAS.md`; e "antes de dizer que terminou" (aponta para a skill `fechar-tarefa`).
3. **`architecture/README.md`**: o caminho dos dados (fontes → coletores → Supabase → Realtime → telas), as tabelas e para que serve cada uma, e as decisões que valem para todos (ids e grupos dos ativos, DXY sem grupo, fonte de cada ativo, Selic e outros números em `indicadores`, Next 16 com Cache Components e `<Suspense>`, `historico` × `historico_diario`).
4. **Um README por módulo** (`mercado`, `cripto`, `acoes-teto`, `noticias`, `calendario`): o que existe hoje, arquivos principais, tabelas que lê e escreve, o coletor e seus intervalos, decisões e **armadilhas conhecidas** (ex.: símbolo do minério no Yahoo, LPA baixo da Vale é dado real, vírgula da `.num`). Escreva a partir do código e dos commits, não de memória.
5. **`standards/`**: `visual.md` recebe todas as regras de visual do `CLAUDE.md` atual (marca preto e dourado, realce, selos, verde/vermelho só para preço, `.num`, menu lateral, `.faixa`/`.miolo`, `ResizeObserver`, sem navegação própria, componentes de `src/components/ui/`); `codigo.md` (TypeScript estrito, formatação com `formato.ts`, tipos só em `src/types/`, dados de exemplo marcados, testes com Vitest, `hora()`/`dataBr()`); `seguranca.md` (chaves só no `.env.local`, chave secreta só no servidor e nos coletores, nunca no navegador nem em log).
6. **`gitflow/README.md`**: uma branch por tarefa (`tarefa-NN-nome`), um worktree por branch no Orca, commit só na própria branch, merge na `main` pela integração na ordem combinada, push depois de testes/lint/build, `PENDENCIAS.md` para pedidos entre donos.
7. **`plans/venda.md`**: plano de produto para venda, com estes pontos em aberto: (a) **CVM**: análise de valores mobiliários específicos é atividade privativa de analista credenciado (Resolução CVM 20); o Bullio se apresenta como ferramenta de cálculo com parâmetros escolhidos pelo usuário, e textos como "Margem positiva" e notas 0–100 precisam ser revistos com um advogado antes de cobrar; (b) **licença dos dados**: brapi exige plano pago (Startup ou Pro) para uso comercial; CoinGecko só tem licença comercial a partir do plano Basic; a biblioteca do Yahoo não é API oficial e deve ser trocada antes de vender; (c) **Kiwify**: pagamento pela Kiwify e liberação de acesso por webhook, o que depende de login (rodada 3); (d) **lista de espera** antes do lançamento.
8. **Skills** (formato do Claude Code: pasta com `SKILL.md` que começa com `---` + `name:` + `description:` + `---`):
   - `revisar-branch`: dado o nome de uma branch, comparar com a `main` (`git diff --stat main...branch`), conferir se só mexeu nas pastas do dono, rodar testes, lint e build, conferir `PENDENCIAS.md`, dados de exemplo marcados e regras de `standards/`; responder com uma tabela "ok / problema" e se pode juntar.
   - `fechar-tarefa`: o checklist antes de dizer que terminou (build, lint, testes, README do módulo atualizado, pendências anotadas, resumo "o que fiz / o que falta / como testar") e o commit.
   - `nova-tarefa`: como escrever um arquivo em `tarefas/` (objetivo, pastas do dono, o que fazer, "pronto quando").
   Para o Claude Code achar as skills, crie o link `.claude/skills` → `../.agents/skills` (link simbólico relativo) e confira que `/revisar-branch` aparece.
9. **`CLAUDE.md`** fica curto: uma linha dizendo que as instruções estão em `.agents/AGENT.md` e a importação `@.agents/AGENT.md`. Antes de apagar o conteúdo antigo, confira regra por regra que **todas** foram para algum arquivo de `.agents/`; nada pode se perder.
10. Nas tarefas 08 a 13, troque "Leia `PLANO.md`, `CLAUDE.md` e `PENDENCIAS.md`" por "Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo" e acrescente no "Pronto quando": "README do seu módulo em `.agents/architecture/` atualizado".
