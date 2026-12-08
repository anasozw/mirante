# Módulo notícias

Dono na rodada 2: **12**.

## O que existe hoje

- **Tela `/noticias`** (`src/app/noticias/page.tsx` → `PainelNoticias`, dentro de `<Suspense>` porque lê a URL): busca (título, título original, fontes, tema, região e ativos; sem acento e sem caixa), filtro por impacto (`Segmentado`), por tema e por **região** (chips com várias escolhas, guardados na URL: `?reg=brasil,eua`), lista das últimas 24 h ao vivo.
- **Cada notícia** (`ListaNoticias`): título com link; linha de etiquetas com impacto (barrinhas + palavra), fonte, "há X min", tema, região e selo de idioma ("traduzido", com o original no tooltip, ou "em inglês"); linha "AFETA" com os chips dos ativos, que levam à página do ativo (`linkDoAtivo`: ação → `/acao/ID`, cripto → `/cripto/ID`, o resto → Panorama); "Também publicado por N veículos ▸" (`OutrasFontes`, um `<details>` com o link de cada portal).
- **`src/components/noticias/`**: `useNoticias({ tema, ativo, limite })` (consulta + Realtime INSERT/UPDATE, relógio do "há X min", exemplo sem Supabase), `ListaNoticias`, `NoticiasRecentes` (lista curta reutilizável: `tema="cripto"` na Cripto, **`ativo="BTC"`** / `ativo="PETR4"` nas páginas da cripto e da ação), `OutrasFontes`, `ImpactoBarras`, `filtrar.ts` (`filtrarNoticias`, `citamAtivo`), `regioes.ts` (`REGIOES_NOTICIA`, `ROTULO_REGIAO`, `regioesDa`, leitura e escrita do `?reg=`), `links.ts` (`linkDoAtivo`, `linkReal`), `temas.ts` (reexporta os temas de `src/types/` e guarda `SEPARADOR_FONTES` e `nomesDasFontes()`).
- **Coletor** `coletores/noticias/` (`npm run coletor:noticias`; `-- --uma` uma rodada; `-- --seco` lê, traduz e classifica sem gravar e mostra região e título original):
  - `fontes.ts`: 11 feeds brasileiros e 7 em inglês (CNBC economia e finanças, Bloomberg mercados e economia, MarketWatch, Financial Times mercados, Investing.com economia). Cada fonte tem `idioma` e `regiao` padrão.
  - `rss.ts`, `agrupar.ts` (mesmo fato de vários portais), `coletar.ts` (`lerEPreparar`, `prepararCandidatas`, `coletar`).
  - `classificar.ts`: regras por expressão regular em **português e inglês** (relevância, tema, impacto, ativos). Devolve também `citados` (ativos citados pelo nome ou ticker).
  - `regiao.ts`: região pelo título e pelos ativos citados; sem pista, a região da fonte.
  - `traducao.ts`: tradução dos títulos pelo DeepL.

## Tabelas

Escreve `noticias` (url única; `upsert` com `ignoreDuplicates`), com `regiao`, `idioma` e `titulo_original`. Apaga notícias com mais de 7 dias. Lê `ativos` para achar tickers. Realtime ligado em `noticias`.

## Coletor e intervalos

A cada 15 min. Janela de 24 h (o que é mais velho é ignorado; data até 10 min no futuro vira "agora"). Uma rodada lê ~460 itens (~145 em inglês) e grava algumas dezenas.

## Tradução

- `TRADUCAO_API_KEY` no `.env.local`: chave da **DeepL API** (o plano Free, 500 mil caracteres/mês, basta; chave do plano grátis termina em `:fx` e usa `api-free.deepl.com`).
- Só são traduzidos os títulos em inglês que estão nas 24 h, que as regras em inglês já acham relevantes e cuja url ainda não está no banco. Há cache em memória enquanto o coletor roda.
- Traduzido: `titulo` em português, `titulo_original` em inglês, `idioma = 'en'`; tema, ativos e região saem do português (se o português não for relevante, vale a classificação do inglês). Sem chave ou se a API falhar: `titulo` em inglês, `titulo_original = null`, `idioma = 'en'` (selo "em inglês").

## Decisões

- Temas: `TemaNoticia`, `TEMAS_NOTICIA`, `ROTULO_TEMA`, `rotuloTema()` em `src/types/`. Rótulos de região em `src/components/noticias/regioes.ts` (pedido para irem para `src/types/rotulos.ts`).
- **Região** (`regiao` é lista): termos do título (Brasil/Copom/Selic/B3/Lula → brasil; EUA/Fed/Wall Street/Trump/US → eua; China/Pequim/yuan → china; Europa/BCE/ECB/Alemanha/UK → europa; petróleo, ouro, bitcoin, Japão, guerra, FMI → mundo) e ativos citados (ticker da B3 → brasil; SPX → eua...). Sem pista, vale a da fonte (brasileiro → brasil; CNBC/MarketWatch → eua; Bloomberg/FT/Investing → mundo). Se o título só aponta "mundo" e a fonte é de fora com região própria, as duas entram ("Oil falls" na CNBC → eua + mundo). **Notícias sem região (antes da rodada 2) contam como Brasil** na tela (`regioesDa`).
- **Banco Central**: "Banco Central", "BC", "Bacen" e "Galípolo" só dão impacto alto quando o título também fala de juros, câmbio ou inflação (`CONTEXTO_MONETARIO`: juros, Selic, Copom, inflação, IPCA, meta, câmbio, dólar, swap, intervenção, reservas...). Sem isso ("BC decreta liquidação do Banco Master", "indicações ao BC") é médio, tema política econômica.
- Regras só para português (`soPortugues`): "fiscal", "déficit", "Fazenda" puxam IBOV e USDBRL só em título em português ("US trade deficit" não é Brasil).
- **Mesmo fato**: títulos parecidos (Dice ≥ 0,55; ≥ 0,35 se citam o mesmo ticker) com até 6 h de diferença viram uma notícia só, também entre um portal brasileiro e um título traduzido. `fonte` e `url` são do portal que deu primeiro; os outros ficam em **`outras_fontes`**. Notícias gravadas antes da 0002 têm os portais juntados em `fonte` ("InfoMoney · g1") e `outras_fontes = []`.
- `NoticiasRecentes ativo="X"`: a consulta usa `contains("ativos", [X])`; o Realtime não filtra dentro de arrays, então os eventos são filtrados no navegador.

## Armadilhas conhecidas

- O coletor lê `outras_fontes`: sem a migration 0002 aplicada, toda rodada falha ("column noticias.outras_fontes does not exist").
- Alguns feeds mandam horário sem fuso (`fusoSemOffset` em `fontes.ts`: Exame `-03:00`, Investing `Z`, nos dois idiomas).
- Bloomberg responde 301 de `feeds.bloomberg.com` para `www.bloomberg.com/feeds/...`: use o endereço novo. The Guardian responde 403 para leitores automáticos (fora da lista); Reuters não tem feed público.
- O Investing.com brasileiro publica muita notícia traduzida de empresa americana sem dizer o país no título: ela fica "brasil" (região padrão da fonte).
- Links de exemplo (`exemplo.invalid`) não viram link na tela.
- Captura de tela com Chrome headless: a janela mínima é ~500 px, então "360 px" sai cortado à direita em todas as páginas (não é rolagem horizontal da tela).
