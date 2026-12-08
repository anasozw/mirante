# Módulo notícias

Dono na rodada 2: **12**.

## O que existe hoje

- **Tela `/noticias`** (`src/app/noticias/page.tsx` → `PainelNoticias`): busca (título, fontes, tema e ativos; sem acento e sem caixa), filtro por impacto (`Segmentado`) e por tema, lista das últimas 24 h ao vivo.
- **`src/components/noticias/`**: `useNoticias({ tema, limite })` (consulta + Realtime INSERT/UPDATE, relógio do "há X min", exemplo sem Supabase), `ListaNoticias` (só a lista), `NoticiasRecentes` (lista curta reutilizável, usada na Cripto), `ImpactoBarras`, `filtrar.ts`, `temas.ts` (reexporta os temas de `src/types/` e guarda `SEPARADOR_FONTES` e `nomesDasFontes()`).
- **Coletor** `coletores/noticias/` (`npm run coletor:noticias`; `-- --uma` uma rodada; `-- --seco` lê e classifica sem gravar): `fontes.ts` (11 feeds RSS), `rss.ts`, `classificar.ts` (regras por expressão regular: relevância, tema, impacto e ativos), `agrupar.ts` (mesmo fato de vários portais), `coletar.ts`.

## Tabelas

Escreve `noticias` (url única; `upsert` com `ignoreDuplicates`); apaga notícias com mais de 7 dias. Lê `ativos` para achar tickers. Realtime ligado em `noticias`.

## Coletor e intervalos

A cada 15 min. Janela de 24 h (o que é mais velho é ignorado; data até 10 min no futuro vira "agora").

## Decisões

- Temas: `TemaNoticia`, `TEMAS_NOTICIA`, `ROTULO_TEMA`, `rotuloTema()` em `src/types/`.
- **Mesmo fato**: títulos parecidos (Dice ≥ 0,55; ≥ 0,35 se citam o mesmo ticker) com até 6 h de diferença viram uma notícia só. `fonte` e `url` são do portal que deu primeiro; os outros ficam em **`outras_fontes`** (`[{ fonte, url }]`, sem repetir portal). Notícias gravadas antes da 0002 têm os portais juntados em `fonte` ("InfoMoney · g1") e `outras_fontes = []`; `separarFontes()` e `nomesDasFontes()` tratam os dois casos.
- Colunas da rodada 2 ainda sem uso no coletor: `regiao`, `idioma`, `titulo_original` (tarefa 12). Os dados de exemplo já têm exemplos de cada uma.

## Armadilhas conhecidas

- O coletor lê `outras_fontes`: **sem a migration 0002 aplicada, toda rodada falha** ("column noticias.outras_fontes does not exist").
- Alguns feeds mandam horário sem fuso (`fusoSemOffset` em `fontes.ts`: Exame `-03:00`, Investing `Z`).
- Links de exemplo (`exemplo.invalid`) não viram link na tela.
