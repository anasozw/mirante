# 01 — Coletor de mercado

Leia `PLANO.md` e `CLAUDE.md`. Só mexa em `coletores/mercado/`.

## Objetivo
Manter `cotacoes` e `historico` atualizados para índices, moedas, commodities, ETFs e ações.

## Faça
1. Busque os ativos com `fonte` igual a `brapi`, `yahoo` ou `bcb` na tabela `ativos`.
2. Para cada fonte, um módulo (`brapi.ts`, `yahoo.ts`, `bcb.ts`) que devolve `{ ativo_id, preco, var_dia }[]`.
3. A cada 30 s (configurável por `.env`): busca tudo, faz `upsert` em `cotacoes` e grava um ponto em `historico` a cada 5 min.
4. Grave **só o que mudou** em `cotacoes` (preço diferente do último), para o Realtime não disparar à toa.
5. Fora do horário de pregão da B3, ações e ETFs passam a buscar a cada 10 min.
6. Apague de `historico` pontos com mais de 24 h, 1x por hora.
7. Selic (SGS do Banco Central) em `indicadores`, 1x por dia.
8. Se uma fonte falhar, registre no log e siga com as outras. Nunca derrube o loop.

## Pronto quando
`npm run coletor:mercado` roda, a tabela `cotacoes` muda sozinha e os testes dos mapeadores (com respostas de exemplo salvas em `coletores/mercado/__fixtures__/`) passam.
