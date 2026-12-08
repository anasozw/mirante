# 10 — Página da ação v2 e Resiliência a crises

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `coletores/fundamentos/`, `src/lib/teto.ts`, `src/lib/resiliencia.ts`, `src/app/acao/` e `src/components/acao/`.

## Objetivo
A página `/acao/[ticker]` vira o lugar para entender uma empresa: quanto vale, quanto paga e **se aguenta uma crise**.

## Coletor (`coletores/fundamentos/`)
1. Buscar na brapi (módulos de balanço, DRE e indicadores do plano disponível) e gravar nos campos novos de `fundamentos`: ROE, payout, lucro líquido 12m, patrimônio líquido, valor de mercado, liquidez média de 2 meses, dívida líquida, EBITDA, liquidez corrente, cobertura de juros e `anos_lucro` (anos com lucro, dos últimos 10). Campo que o plano grátis da brapi não tiver fica `null`, e anote em `coletores/fundamentos/README.md` quais faltaram.
2. Logos: `ativos.logo_url` das ações pela brapi.
3. `historico_diario` das ações, dos ETFs e dos índices da B3 (`fonte='brapi'`): na primeira vez, 5 anos; depois, 1 ponto por dia. O coletor já busca o histórico diário para a volatilidade: reaproveite.
4. Calcular e gravar `resiliencia` e `resiliencia_partes` com `src/lib/resiliencia.ts`.

## `src/lib/resiliencia.ts` (funções puras, com testes)
Nota 0–100, média das partes que existirem (parte sem dado não entra):
- **Endividamento**: dívida líquida ÷ EBITDA. ≤ 0 → 100; ≥ 4 → 0; linear no meio. Bancos e seguradoras (sem EBITDA): parte = `null`, com o texto "não se aplica a bancos e seguradoras".
- **Cobertura de juros**: EBIT ÷ despesa financeira. ≥ 8 → 100; ≤ 1 → 0.
- **Liquidez de curto prazo**: liquidez corrente. ≥ 2 → 100; ≤ 0,8 → 0.
- **Estabilidade do lucro**: `anos_lucro` × 10.
- **Dividendo sob estresse**: dividendo pago no pior ano de lucro dos últimos 10 ÷ média dos dividendos dos 10 anos. ≥ 1 → 100; 0 → 0.
Cada parte devolve também uma frase curta explicando o número (ex.: "Dívida líquida de 1,2× o EBITDA").

## Página `/acao/[ticker]`
Mantenha o que já existe (cotação ao vivo, teto por modelo, gráfico, dividendos, simulador) e acrescente:
1. Logo da empresa no topo.
2. **Indicadores de mercado**: grade de cartões pequenos com P/L, P/VP, DY, ROE, LPA, VPA, DPA 12m, payout, valor de mercado, lucro líquido, patrimônio líquido e liquidez média 2m. Cada cartão com um "?" que explica o indicador em uma frase simples.
3. **Resiliência a crises**: a nota grande com o `Medidor`, uma frase do que ela mede, e as partes em barras horizontais com a frase de cada uma; parte que não se aplica aparece cinza com o motivo.
4. O gráfico passa a usar `GraficoLinha` com `historico_diario` (1A por padrão, com 1M, 6M, 1A, 5A) e a linha do teto. Isso resolve a pendência "[05 → 00/03] Histórico de 1 ano": marque como feita.
5. Na nota do Comparador, a parte "resiliência" passa a usar a nota de resiliência quando existir (e a volatilidade quando não existir). Ajuste `notaComparador` em `src/lib/teto.ts` com testes, sem mudar a assinatura.

## Pronto quando
`/acao/PETR4`, `/acao/ITUB4` (banco) e `/acao/MGLU3` (lucro negativo) funcionam com dados reais e de exemplo; os testes de `resiliencia.ts` cobrem os casos de borda. Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
