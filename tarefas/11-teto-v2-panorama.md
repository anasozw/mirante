# 11 — Preço-teto v2 e Panorama

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `coletores/mercado/`, `src/app/page.tsx`, `src/components/panorama/`, `src/app/teto/`, `src/app/comparar/`, `src/components/teto/`, `src/app/api/ativos/` e `src/hooks/useCotacoes.ts`.

## Panorama (`/`)
1. Os índices novos do seed (Russell 2000, S&P/TSX, Shenzhen, BSE Sensex): mapear os símbolos no Yahoo em `coletores/mercado/`.
2. **Bandeirinhas** ao lado de cada índice e moeda (SVG inline simples, sem emoji: podem ser retângulos com as cores principais de cada bandeira), num mapa id → país.
3. `historico_diario` dos ativos com `fonte='yahoo'` (índices de fora, moedas, commodities, DXY): na primeira vez 5 anos, depois 1 ponto por dia.
4. Topo: "Atualiza sozinho a cada X · última verificação HH:MM".
5. Os cartões do topo, ao clicar, abrem um gráfico do ativo (`GraficoLinha` com `historico_diario`, 1M/6M/1A/5A) num painel dentro da própria página.

## Preço-teto (`/teto`)
1. Logo da empresa em cada linha (`LogoAtivo`).
2. Contagem no topo: "N ações monitoradas · X com margem · Y sem margem".
3. **Colunas**: botão "Colunas" que liga/desliga cada coluna (lembrar no localStorage). Colunas novas disponíveis: P/L, ROE, payout, liquidez média 2m, resiliência (quando a 10 preencher; até lá, mostram "–").
4. **Filtros** num painel: só com margem, DY mínimo, setor (se não houver setor no banco, deixe fora e anote no PENDENCIAS.md), resiliência mínima.
5. **Nova ação**: botão que abre um campo de ticker. A rota `src/app/api/ativos/route.ts` (servidor, com a chave secreta) valida o ticker na brapi, cria o ativo com `adicionado_por_usuario = true`, grava a primeira cotação e devolve o ativo; o coletor de mercado passa a atualizar todas as ações de `ativos`, não uma lista fixa. Proteções: só tickers da B3 válidos, no máximo 100 ações no total, no máximo 10 por hora por IP. Os fundamentos dela aparecem quando o coletor de fundamentos rodar (mostre "fundamentos em breve").
6. **Comparar**: logos nos cartões e as mesmas colunas novas como linhas extras.

## Pronto quando
Panorama com os índices novos, bandeiras e gráfico ao clicar; Preço-teto com colunas, filtros e "Nova ação" funcionando com dados reais (teste adicionando `EGIE3`). Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
