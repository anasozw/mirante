# Módulo calendário de proventos

Dono na rodada 2: **13**.

## O que existe hoje

- **Tela `/calendario`** (`src/app/calendario/page.tsx`): só o `EmConstrucao`. O item "Calendário" já está no menu lateral, depois de Notícias.
- Nenhum componente em `src/components/calendario/` ainda.

## Tabelas

Lê `dividendos` (`ativo_id`, `data_com` date, `valor` por ação, `tipo` `dividendo` | `jcp`; chave `(ativo_id, data_com, tipo)`), `ativos` (nome, `logo_url`) e `cotacoes` (para o DY de cada pagamento). Quem escreve `dividendos` é o coletor de fundamentos (tarefa 10), 1x por dia.

## Decisões e o que já existe para usar

- Dados de exemplo: `dividendosExemplo` (proventos trimestrais, dia 15 de mar/jun/set/dez, até 5 anos; os 4 últimos somam o `dpa_12m`).
- `data_com` chega como "AAAA-MM-DD": formate com `dataBr("2026-03-15")` (lida como dia, sem fuso). Não use `new Date("2026-03-15")` para mostrar: vira o dia anterior no fuso de Brasília.
- Logos: `LogoAtivo`; barras: `Barra`; ambos em `@/components/ui`.
- Favoritos no localStorage: siga `src/components/ui/preferencias.ts` e `src/components/teto/simuladorSalvo.ts` (sempre com `try/catch`: modo privado bloqueia).

## Armadilhas conhecidas

- No plano grátis da brapi, só 4 ações (PETR4, VALE3, ITUB4, MGLU3) atualizam proventos; as outras ficam com o que foi gravado até 08/12/2026.
