# 13 — Calendário de proventos

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `src/app/calendario/` e `src/components/calendario/`.

## Objetivo
Ver de um jeito simples quando cada ação paga e quanto, a partir da tabela `dividendos` (já tem milhares de linhas).

## Faça
1. **Mês em grade** (como um calendário de parede): cada dia com os tickers que têm "data com" naquele dia, em chips pequenos (logo + ticker + valor por ação). Setas para mês anterior/seguinte e "Hoje". No celular, vira uma lista por dia.
2. **Próximos 30 dias**: lista ao lado (embaixo no celular) com data com, ticker, tipo (dividendo ou JCP), valor por ação e DY desse pagamento (valor ÷ cotação atual).
3. Filtros: tipo (dividendo/JCP), só as ações que a pessoa marcou como favoritas (estrela em cada ação, guardada no localStorage).
4. **Resumo do ano** de uma ação escolhida: total pago por mês em barras (`Barra`), comparando com o ano anterior.
5. Explicar em uma linha o que é "data com" (quem tem a ação até esse dia recebe).
6. Dados de exemplo quando não houver Supabase.

## Pronto quando
O calendário mostra os proventos reais do mês atual e dos próximos, em 360/768/1280, claro e escuro. Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
