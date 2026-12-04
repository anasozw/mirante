# 06 — Notícias

Leia `PLANO.md` e `CLAUDE.md`. Só mexa em `coletores/noticias/`, `src/app/noticias/`, `src/components/noticias/`.

## Objetivo
Mostrar só as notícias que mexem com o mercado, das últimas 24 h, sem repetição.

## Faça
1. Coletor (a cada 15 min): ler RSS de portais de economia (lista em `fontes.ts`), gravar em `noticias` (a `url` é única, então não duplica).
2. Juntar notícias sobre o mesmo fato vindas de portais diferentes: títulos muito parecidos nas últimas 6 h viram uma só (guarde as outras fontes).
3. Classificar cada notícia com regras simples em `classificar.ts`:
   - **ativos**: procurar tickers e nomes de empresas (da tabela `ativos`) e palavras-chave (ex.: "Fed", "Copom", "dólar", "petróleo" → ativos ligados).
   - **tema**: juros, câmbio, commodities, empresas, cripto, política econômica.
   - **impacto**: alto se fala de juros/inflação/banco central ou de várias empresas grandes; médio se cita um ativo; baixo no resto.
   Testes com títulos de exemplo.
4. Tela `/noticias`: lista com o nível de impacto (3 barrinhas), título com link, fonte, "há X min", tema e chips dos ativos afetados. Busca, filtro por impacto e por tema. Notícia nova entra no topo pelo Realtime.

## Pronto quando
O coletor enche a tabela sem duplicar, os testes de classificação passam e a tela mostra as notícias com filtros.

## Depois (não agora)
Trocar as regras por classificação com IA, se as regras errarem muito.
