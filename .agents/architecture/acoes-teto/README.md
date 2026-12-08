# Módulo ações e preço-teto (Preço-teto, página da ação, Comparar)

Donos na rodada 2: **10** (coletor de fundamentos, `src/lib/teto.ts`, `src/lib/resiliencia.ts`, `/acao/`, `src/components/acao/`) e **11** (`/teto`, `/comparar`, `src/components/teto/`).

## O que existe hoje

- **`src/lib/teto.ts`**: fórmulas puras (testes em `teto.test.ts`). Rendimento, margem e DY **em fração** (0,06 = 6%); `volatilidade_1a` em % (como no banco). Dado faltando → `null` (a tela mostra "–").
  - Bazin `dpa_12m ÷ rendimento` (padrão 6%); Graham `√(22,5 × LPA × VPA)`, só com LPA e VPA > 0; teto médio = média dos que existem; margem `(teto − cotação) ÷ teto`; DY `dpa ÷ cotação`; P/VP `cotação ÷ vpa`; P/L `cotação ÷ lpa` (`pl()`, null com prejuízo); `status()` → "Margem positiva" / "Sem margem"; `notaComparador()` (preço 35%, renda 20%, dividendo 20%, resiliência 25%); `resumoTeto()`.
  - `notaComparador` aceita `resiliencia` (opcional, 0–100): a parte "resiliência" usa a nota de Resiliência a crises quando existe; sem ela, a volatilidade (60% → 0, 15% → 100). Quem chama precisa passar `resiliencia: f.resiliencia` (`notaDe` em `src/components/teto/calculos.ts`, da 11).
- **`src/lib/resiliencia.ts`** (testes em `resiliencia.test.ts`; importado também pelo coletor, só caminhos relativos): nota 0–100 = média das partes que existem. Endividamento (dív. líq. ÷ EBITDA: ≤ 0 → 100, ≥ 4 → 0), cobertura de juros (≥ 8 → 100, ≤ 1 → 0), liquidez corrente (≥ 2 → 100, ≤ 0,8 → 0), estabilidade do lucro (`anos_lucro × 10`), dividendo sob estresse (dividendo do pior ano de lucro ÷ média dos 10 anos; ≥ 1 → 100). Cada parte tem uma frase. **Bancos e seguradoras** (`ehFinanceira`: lucro sem EBITDA, EBIT nem dívida líquida): endividamento, cobertura e liquidez ficam `null` com "Não se aplica a bancos e seguradoras" (liquidez corrente de banco não tem o sentido de uma empresa comum). Nunca pagou dividendo nos 10 anos: dividendo sob estresse `null`. `partesDaTela(fundamentos)` monta as partes da tela (nota gravada + frase dos campos); `faixaResiliencia()` dá o rótulo do medidor.
- **`src/components/acao/`** (tarefa 10): `PaginaAcao` (`/acao/[ticker]`): cotação ao vivo e tetos (de `useAcoes`), logo (`LogoAtivo`), gráfico `GraficoAcao` (`GraficoLinha` com `historico_diario`, 1M/6M/1A/5A, 1A por padrão, linha do teto médio), `Indicadores` (12 cartões com "?"), `Resiliencia` (`Medidor` + barras; parte sem nota em cinza com o motivo), dividendos e simulador (componentes da 11). `dados.ts` (`useDetalheAcao`: `ativos`, `fundamentos` inteiro e 5 anos de `historico_diario`, em páginas de 1000 linhas), `contas.ts` (cartões e recorte do período, com testes).
- **`src/components/teto/`**: `calculos.ts` (único lugar que chama `teto.ts`), `dados.ts` (`useAcoes` com Realtime e piscar, `useDividendos`, `useHistoricoAno`), `PaginaTeto` + `Simulador` + `TabelaTeto` (`/teto`), `PaginaAcao` + `GraficoPrecoTeto` + `Dividendos` (`/acao/[ticker]`), `Comparador` (`/comparar`, até 4 ações na URL), `simuladorSalvo.ts` (último simulador no localStorage).
- **`/teto` v2 (tarefa 11)**:
  - Contagem no topo: "N ações monitoradas · X com margem · Y sem margem" (`contagem()`; sem dado conta como sem margem, igual ao selo).
  - Logo em cada linha (`LogoAtivo`, `ativos.logo_url`; sem logo, iniciais).
  - **Colunas** (`opcoesTabela.ts` + `colunasSalvas.ts`): botão que liga/desliga cada coluna ("Ação" fica sempre), salvo no localStorage (`bullio-teto-colunas`, lido com `useSyncExternalStore`, padrão no servidor). Novas: P/L (cotação ÷ LPA, negativo com prejuízo), ROE, payout, liquidez média 2m, resiliência; ligadas por padrão só as da rodada 1. Sem dado, "–".
  - **Filtros** (`passaFiltros`): só com margem, DY mínimo (%) e resiliência mínima (0–100). Ação sem o dado pedido sai. **Sem filtro de setor**: não há coluna de setor no banco (pedido no `PENDENCIAS.md`).
  - **Nova ação** (`NovaAcao.tsx` → `POST /api/ativos`, `src/app/api/ativos/`): ver abaixo. A ação criada entra na tabela na hora (`useAcoes().acrescentar`); sem linha em `fundamentos`, a coluna do teto mostra "fundamentos em breve".
- **`/comparar` v2**: logo nos cartões e as linhas P/L, ROE, payout, liquidez 2m e resiliência embaixo da nota.
- **`LinhaAcao`** ganhou `logo_url`, `adicionada`, `semFundamentos`, `pl`, `roe`, `payout`, `liquidez2m`, `resiliencia` (só acréscimos; `roe` e `payout` em %, como no banco).
- **Coletor** `coletores/fundamentos/` (`npm run coletor:fundamentos`, ou `--uma-vez`): 1x por dia, um ativo por vez (pausa de 1 s). Todas as ações de `ativos` (inclusive as do usuário) + ETFs e índices da B3. Histórico diário do Yahoo (5 anos na 1ª vez), fundamentos, DRE e proventos da brapi, logo, Resiliência. Detalhes, campo a campo, e o que falta no plano grátis: `coletores/fundamentos/README.md`.

## Tabelas

Lê `ativos` (`tipo = 'acao'`), `cotacoes`, `fundamentos`, `dividendos`, `historico_diario`. O coletor escreve `fundamentos` (inclusive ROE, payout, lucro, dívida, EBITDA, liquidez, cobertura de juros, anos com lucro, `resiliencia`, `resiliencia_partes`), `dividendos`, `historico_diario` (ações, ETFs e índices da B3) e `ativos.logo_url`.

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

- **brapi grátis** (desde 08/12/2026): só PETR4, VALE3, ITUB4 e MGLU3 respondem (as outras dão 403) e sem módulos. Sem módulos não há ROE, dívida, EBITDA, DRE: **a Resiliência fica vazia em todas as ações com dados reais** (a tela mostra "Sem dado" com o motivo em cada parte) até haver plano pago. O histórico diário não depende da brapi (Yahoo).
- **LPA baixo da Vale** (0,52) é dado real (lucro do período), não erro: o Graham dela fica baixo.
- **MGLU3** tem LPA negativo (Graham `null`) e volatilidade de ~170% no banco, provavelmente por grupamento de ações no preço sem ajuste: conferir antes de usar na Resiliência.
- O gráfico da página da ação lê `historico_diario` (não mais `historico`). Os dados de exemplo têm 2 anos: "5A" mostra 2 anos no modo exemplo.
- As notas de Resiliência dos **dados de exemplo** são inventadas (`resilienciaExemplo` em `src/dados-exemplo/`), não saem de `resiliencia.ts`: barra e frase de uma parte podem não bater (ex.: MGLU3 sem dividendo com "dividendo sob estresse" 20). Pedido à Integração no `PENDENCIAS.md`.
- `src/components/teto/PaginaAcao.tsx`, `GraficoPrecoTeto.tsx`, `exemplo.ts` e `useHistoricoAno` ficaram sem uso (a rota usa `src/components/acao/`): a 11 pode apagar.
- Números grandes soltos podem usar `.num` (a vírgula larga da Schibsted foi resolvida com a fonte `bullio-digitos`).
- **brapi com o token atual** (08/12/2026) responde `quote/EGIE3` (a validação da "Nova ação" funciona); sem token, 401. Se o token parar de valer, a rota responde 404 "Não encontrei a ação" para tudo.
- O limite por IP fica na memória: reiniciar o servidor zera a contagem.
- Conferido em 08/12/2026: Bazin, Graham, teto médio, margem, DY e P/VP de PETR4, BBAS3 e TAEE11 na tela batem com a conta feita fora.
