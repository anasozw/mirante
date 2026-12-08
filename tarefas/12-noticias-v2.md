# 12 — Notícias v2

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `coletores/noticias/`, `src/app/noticias/` e `src/components/noticias/`.

## Objetivo
Notícias do mundo que mexem com o mercado brasileiro, não só de portais brasileiros, sem repetição e fáceis de filtrar.

## Faça
1. **Região**: classificar `regiao` (`brasil`, `eua`, `china`, `europa`, `mundo`) pelo título e pela fonte. Filtro de região na tela, com várias escolhas ao mesmo tempo e guardado na URL (`?reg=brasil,eua`).
2. **Fontes internacionais**: acrescentar feeds RSS em inglês de economia/mercados (ex.: CNBC, The Guardian Business, Reuters se houver feed público, Bloomberg via feed público se houver). `idioma='en'`.
3. **Tradução**: se `TRADUCAO_API_KEY` estiver no `.env.local` (descreva no `.env.example` qual serviço usar), traduzir o título para o português, guardar o original em `titulo_original` e mostrar o selo "traduzido". Sem a chave, mostrar o título original com o selo "em inglês". A classificação de tema, ativos e região usa o título em português quando existir.
4. **Outras fontes**: com `outras_fontes` (a Integração já trocou o `agrupar.ts`), mostrar embaixo da notícia "Também publicado por N veículos ▸", que abre a lista com o link de cada um.
5. Linha de etiquetas como na referência: impacto (barrinhas + palavra), fonte, "há X min", tema, região e, em outra linha, "AFETA" seguido dos chips dos ativos (clicar no chip leva à página do ativo: `/acao/`, `/cripto/` ou o Panorama).
6. `NoticiasRecentes`: aceitar também `ativo="BTC"` (filtra pelas que citam o ativo), para a página da cripto (08) e da ação (10) usarem.
7. Rever a regra "Banco Central = impacto alto": só alto quando a notícia fala de juros, câmbio ou inflação (Copom, Selic, intervenção no câmbio); "BC liquida fintech" vira médio. Testes com títulos reais.

## Pronto quando
A tela mostra notícias brasileiras e internacionais, com filtros de região, tema e impacto, sem duplicadas, com dados reais e de exemplo. Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
