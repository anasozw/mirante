# Módulo ações e preço-teto (Preço-teto, página da ação, Comparar)

Donos na rodada 2: **10** (coletor de fundamentos, `src/lib/teto.ts`, `src/lib/resiliencia.ts`, `/acao/`, `src/components/acao/`) e **11** (`/teto`, `/comparar`, `src/components/teto/`).

## O que existe hoje

- **`src/lib/teto.ts`**: fórmulas puras (testes em `teto.test.ts`). Rendimento, margem e DY **em fração** (0,06 = 6%); `volatilidade_1a` em % (como no banco). Dado faltando → `null` (a tela mostra "–").
  - Bazin `dpa_12m ÷ rendimento` (padrão 6%); Graham `√(22,5 × LPA × VPA)`, só com LPA e VPA > 0; teto médio = média dos que existem; margem `(teto − cotação) ÷ teto`; DY `dpa ÷ cotação`; P/VP `cotação ÷ vpa`; `status()` → "Margem positiva" / "Sem margem"; `notaComparador()` (preço 35%, renda 20%, dividendo 20%, resiliência 25%); `resumoTeto()`.
- **`src/components/teto/`**: `calculos.ts` (único lugar que chama `teto.ts`), `dados.ts` (`useAcoes` com Realtime e piscar, `useDividendos`, `useHistoricoAno`), `PaginaTeto` + `Simulador` + `TabelaTeto` (`/teto`), `PaginaAcao` + `GraficoPrecoTeto` + `Dividendos` (`/acao/[ticker]`), `Comparador` (`/comparar`, até 4 ações na URL), `simuladorSalvo.ts` (último simulador no localStorage).
- **`/teto` v2 (tarefa 11)**:
  - Contagem no topo: "N ações monitoradas · X com margem · Y sem margem" (`contagem()`; sem dado conta como sem margem, igual ao selo).
  - Logo em cada linha (`LogoAtivo`, `ativos.logo_url`; sem logo, iniciais).
  - **Colunas** (`opcoesTabela.ts` + `colunasSalvas.ts`): botão que liga/desliga cada coluna ("Ação" fica sempre), salvo no localStorage (`bullio-teto-colunas`, lido com `useSyncExternalStore`, padrão no servidor). Novas: P/L (cotação ÷ LPA, negativo com prejuízo), ROE, payout, liquidez média 2m, resiliência; ligadas por padrão só as da rodada 1. Sem dado, "–".
  - **Filtros** (`passaFiltros`): só com margem, DY mínimo (%) e resiliência mínima (0–100). Ação sem o dado pedido sai. **Sem filtro de setor**: não há coluna de setor no banco (pedido no `PENDENCIAS.md`).
  - **Nova ação** (`NovaAcao.tsx` → `POST /api/ativos`, `src/app/api/ativos/`): ver abaixo. A ação criada entra na tabela na hora (`useAcoes().acrescentar`); sem linha em `fundamentos`, a coluna do teto mostra "fundamentos em breve".
- **`/comparar` v2**: logo nos cartões e as linhas P/L, ROE, payout, liquidez 2m e resiliência embaixo da nota.
- **`LinhaAcao`** ganhou `logo_url`, `adicionada`, `semFundamentos`, `pl`, `roe`, `payout`, `liquidez2m`, `resiliencia` (só acréscimos; `roe` e `payout` em %, como no banco).
- **Coletor** `coletores/fundamentos/` (`npm run coletor:fundamentos`, ou `--uma-vez`): 1x por dia, uma ação por vez (pausa de 1 s), brapi `quote` com histórico e proventos.

## Tabelas

Lê `ativos` (`tipo = 'acao'`), `cotacoes`, `fundamentos`, `dividendos`, `historico`. O coletor escreve `fundamentos` e `dividendos`. Rodada 2: colunas novas de `fundamentos` (ROE, payout, lucro, dívida, EBITDA, liquidez, cobertura de juros, anos com lucro, `resiliencia`, `resiliencia_partes`) e `historico_diario` para o gráfico de 1 ano.

## Rota "Nova ação" (`POST /api/ativos`)

Corpo `{ "ticker": "EGIE3" }`; responde `201 { ativo, cotacao }` ou `{ erro }` com 400/404/409/429/500/503. Só no servidor: usa `SUPABASE_SERVICE_ROLE_KEY` (escreve) e `BRAPI_TOKEN`, que nunca vão ao navegador. Regras (puras, com testes, em `validacao.ts`):
1. Formato de ticker da B3: `^[A-Z][A-Z0-9]{3}(3|4|5|6|7|8|11)$` (aceita "egie3", "EGIE3.SA", `B3SA3`).
2. No máximo **10 pedidos por hora por IP** (`x-forwarded-for`; memória do servidor, cada instância conta a sua).
3. Já existe → 409. Já há **100 ações** → 409.
4. brapi `quote/{ticker}`: precisa vir o mesmo símbolo, em **BRL**, com preço (assim "AAPL" não passa). brapi `quote/list?search=` diz o tipo: se for outro que não `stock` (FII, ETF, BDR) → 400; se a lista não souber, aceita.
5. Cria em `ativos` (`tipo 'acao'`, `grupo 'acoes'`, `fonte 'brapi'`, `ordem` = maior + 1, `logo_url` da brapi, nome sem "S.A.", `adicionado_por_usuario = true`) e grava a primeira cotação em `cotacoes`.
Depois, o coletor de mercado atualiza a cotação (relê `ativos` a cada rodada; Yahoo `TICKER.SA`) e o de fundamentos, o resto. Testado em 08/12/2026 com `EGIE3` (criada, com logo e cotação; o coletor a busca pelo Yahoo).

## Regras do coletor de fundamentos

- `dpa_12m`: soma dos proventos com data com nos últimos 12 meses (`dpa12m`).
- `anos_dividendos`: dos últimos 10 anos (janelas de 12 meses a partir de hoje), em quantos houve provento.
- `volatilidade_1a`: desvio dos retornos diários do último ano × √252, em %; usa preço ajustado quando existe.
- Pedido em degraus: "1 ano + módulos" → "3 meses + módulos" → "3 meses sem módulos". Campo que não veio (ex.: VPA) **mantém o valor que já estava no banco**.

## Armadilhas conhecidas

- **brapi grátis** (desde 08/12/2026): só PETR4, VALE3, ITUB4 e MGLU3 respondem (as outras dão 403) e sem módulos (sem VPA). As outras 8 ações ficam com os dados do último pedido que deu certo. Para atualizar todas é preciso plano pago ou outra fonte.
- **LPA baixo da Vale** (0,52) é dado real (lucro do período), não erro: o Graham dela fica baixo.
- **MGLU3** tem LPA negativo (Graham `null`) e volatilidade de ~170% no banco, provavelmente por grupamento de ações no preço sem ajuste: conferir antes de usar na Resiliência.
- O gráfico "preço no último ano" ainda lê `historico` (24 h): com dados reais mostra só o dia, até usar `historico_diario`.
- Números grandes soltos podem usar `.num` (a vírgula larga da Schibsted foi resolvida com a fonte `bullio-digitos`).
- **brapi com o token atual** (08/12/2026) responde `quote/EGIE3` (a validação da "Nova ação" funciona); sem token, 401. Se o token parar de valer, a rota responde 404 "Não encontrei a ação" para tudo.
- O limite por IP fica na memória: reiniciar o servidor zera a contagem.
- Conferido em 08/12/2026: Bazin, Graham, teto médio, margem, DY e P/VP de PETR4, BBAS3 e TAEE11 na tela batem com a conta feita fora.
