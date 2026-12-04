# 03 — Fundamentos e fórmulas

Leia `PLANO.md` e `CLAUDE.md`. Só mexa em `coletores/fundamentos/`, `src/lib/teto.ts` e `src/lib/teto.test.ts`.

## Objetivo
Ter os números que o preço-teto usa e as fórmulas num lugar só, testadas.

## Faça
1. `src/lib/teto.ts` com funções puras (sem banco):
   - `bazin(dpa, rendimento)`, `graham(lpa, vpa)` (devolve `null` se LPA ou VPA ≤ 0), `tetoMedio(...)`
   - `margem(teto, cotacao)`, `dy(dpa, cotacao)`, `pvp(cotacao, vpa)`
   - `notaComparador(dados)` → `{ preco, renda, dividendo, resiliencia, total }` com os pesos do PLANO
   - `status(margem)` → `'Margem positiva' | 'Sem margem'`
2. `src/lib/teto.test.ts`: testes com os números do protótipo (ex.: BBAS3 com DPA 2,20 a 6% dá teto 36,67) e casos de borda (DPA 0, LPA negativo).
3. `coletores/fundamentos/`: 1x por dia, para cada ação, buscar na brapi.dev dividendos (salvar em `dividendos`), LPA e VPA; calcular `dpa_12m` somando os últimos 12 meses, `anos_dividendos` (dos últimos 10 anos, quantos tiveram pagamento) e `volatilidade_1a` (desvio padrão dos retornos diários × √252); gravar em `fundamentos`.

## Pronto quando
`npm test` passa com os testes de `teto.ts` e `npm run coletor:fundamentos` preenche `fundamentos` e `dividendos`.
