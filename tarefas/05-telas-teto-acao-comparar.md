# 05 — Telas Preço-teto, Ação e Comparar

Leia `PLANO.md` e `CLAUDE.md`. Visual: abas Preço-teto e Comparar de `referencia/prototipo.html`.

Só mexa em `src/app/teto/`, `src/app/acao/`, `src/app/comparar/`, `src/components/teto/`.

Use as fórmulas de `src/lib/teto.ts` (tarefa 03). Se ainda não existir, importe assim mesmo e anote em `PENDENCIAS.md`; não reescreva as fórmulas.

## Faça
1. `/teto`: simulador (ação, Bazin/Graham, rendimento 3–12% com passo 0,5) com o resultado grande e a frase de folga. Abaixo, tabela de todas as ações: teto médio, cotação, margem (com barrinha), status, Bazin 6%, Graham, DY, P/VP. Busca por ticker/nome, ordenação clicando no cabeçalho, filtro "só com margem positiva". Cada linha leva a `/acao/[ticker]`.
2. `/acao/[ticker]`: cotação ao vivo, teto em cada modelo, margem, gráfico de preço do último ano com uma linha do teto, tabela de dividendos dos últimos 5 anos, simulador de rendimento.
3. `/comparar`: escolher até 4 ações (chips), cartões com nota total e as 4 partes em barras; a ação com maior nota ganha um selo. As escolhidas ficam na URL (`/comparar?a=VALE3,PETR4`).
4. Lembrar o último simulador usado (localStorage, com try/catch).

## Pronto quando
As três telas funcionam com dados de exemplo e com dados reais, em celular e no modo escuro.
