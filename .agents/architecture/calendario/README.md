# Módulo calendário de proventos

Dono na rodada 2: **13**.

## O que existe hoje

- **Tela `/calendario`** (`src/app/calendario/page.tsx` → `PaginaCalendario`, em `src/components/calendario/`):
  - **Mês em grade** (`GradeMes.tsx`), domingo a sábado, com os dias vizinhos apagados. Cada dia mostra até 3 chips (logo + ticker + valor por ação, link para `/acao/[ticker]`); com mais, "+N outras" abre a lista do dia embaixo. Setas ‹ › e "Hoje". Em container com menos de 520px (celular) vira lista por dia (`@container`, não a janela).
  - **Próximos 30 dias** (`Proximos.tsx`): data com, ticker, tipo, valor e DY do pagamento (valor ÷ `cotacoes.preco`). Ao lado da grade com container ≥ `@4xl`, embaixo no resto.
  - **Filtros**: tipo (Todos / Dividendos / JCP, vale para tudo) e "Só favoritas" (grade e próximos). Estrela em cada linha e no Resumo; favoritas em `localStorage` (`bullio-favoritas`, `favoritas.ts`, com `try/catch`).
  - **Resumo do ano** (`ResumoAno.tsx`): ação escolhida (padrão: 1ª favorita, senão 1ª ação), total por mês em `Barra` no ano (cheia) e no anterior (apagada), totais e variação.
  - Linha explicando "data com".
- Contas puras em `contas.ts` (testes em `contas.test.ts`); leitura em `dados.ts`; exemplo em `exemplo.ts`.

## Tabelas

Lê `dividendos` **por intervalo** (grade visível, hoje → +30 dias, e 2 anos de uma ação), paginando de 1000 em 1000 (a tabela tem ~1.800 linhas e o PostgREST devolve no máximo 1000). Lê `ativos` (menos cripto) e `cotacoes` (`ativo_id, preco`) uma vez. Não escreve nada. Quem escreve `dividendos` é o coletor de fundamentos (tarefa 10), 1x por dia.

## Decisões

- "Hoje" é o dia de Brasília (`hojeBrasilia`), lido só no navegador (`useSyncExternalStore`, `null` no servidor) para não dar erro de hidratação; no modo exemplo é o dia de `REFERENCIA_EXEMPLO` (04/12/2026).
- Datas são strings "AAAA-MM-DD" e as contas usam `Date.UTC` (sem fuso).
- Valor por ação com 4 casas quando < R$ 0,10 (JCP mensal do ITUB4 é R$ 0,0182).
- Exemplo (`dividendosCalendarioExemplo`): parte de `dividendosExemplo`, espalha o dia de cada ação (senão tudo cairia no dia 15) e acrescenta anúncios de dez/2026 e mar/2027. Marcado com `AvisoExemplo`.

## Armadilhas conhecidas

- No plano grátis da brapi, só 4 ações (PETR4, VALE3, ITUB4, MGLU3) atualizam proventos; as outras ficam com o que foi gravado até 08/12/2026.
- Nenhuma ação tem `logo_url` no banco hoje: os chips mostram as iniciais.
