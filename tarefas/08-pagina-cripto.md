# 08 — Página da cripto e coletor cripto completo

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `coletores/cripto/`, `src/app/cripto/[id]/` e `src/components/cripto-moeda/`.

## Objetivo
Uma página por moeda (ex.: `/cripto/BTC`) que responda "como está esse ativo e por quê", e um coletor que traga tudo o que as telas de cripto precisam (inclusive as da tarefa 09).

## Coletor (`coletores/cripto/`)
1. **Top 100 por valor de mercado** (CoinGecko, endpoint de mercados, 1 chamada de 100 itens): criar em `ativos` as que faltam (`tipo='cripto'`, `grupo='cripto'`, `fonte='coingecko'`, `casas` pelo preço), atualizar `rank` e `logo_url` de todas. Uma moeda que sair do top 100 continua no banco, só com `rank` nulo.
2. `cotacoes` das 100: `preco`, `var_1h`, `var_dia` (24h), `var_7d`, `var_30d`, `var_1a`, `valor_mercado`, `volume_24h` (a CoinGecko devolve as variações com `price_change_percentage=1h,24h,7d,30d,1y`).
3. `cripto_detalhes` 1x por dia para o top 20: circulante, ofertas, FDV, ATH e ATL com datas, site. `descricao`: o resumo em inglês da CoinGecko vira um texto curto em português de 3 a 5 frases. Sem uma API de tradução configurada, guarde só as moedas que tiverem descrição escrita à mão em `coletores/cripto/descricoes.ts` (escreva as das 10 maiores, em linguagem simples, sem recomendação).
4. `historico_diario` das 20 maiores: na primeira vez, todo o histórico disponível (`market_chart` com `days=max`, `interval=daily`); depois, 1 ponto por dia.
5. Indicadores (em `indicadores` e um ponto por dia em `indicadores_historico`): `valor_mercado_total` e `var_valor_mercado_total` (24h), `dominancia_btc`, `dominancia_eth`, `volume_total_24h`, `medo_ganancia`; e a **rede Bitcoin** pela API pública do mempool.space: `btc_taxa_satvb` (taxa recomendada) e `btc_halving_dias` (dias estimados até o próximo halving, pela altura do bloco).
6. Respeitar o limite grátis da CoinGecko (agrupe chamadas, espere em 429). Testes dos mapeadores com respostas salvas em `__fixtures__/`.

## Página `/cripto/[id]`
- Topo: logo, nome e símbolo, uma frase do que é; à direita o preço em US$ grande, o preço em R$ (pelo `USDBRL`) e a variação de 24h; o preço pisca ao vivo.
- Controle `Segmentado` dentro da página: **Visão geral · Gráfico · O projeto · Notícias** (é controle interno da tela, não navegação entre seções).
- **Visão geral**: cartões com valor de mercado (e posição no ranking), volume 24h (e % do valor de mercado), em circulação (e % da oferta máxima), valor totalmente diluído, máxima histórica (data e "−X% desde então"), mínima histórica, variação 30 dias e 1 ano. "Em resumo" com a descrição. "Últimas notícias" com `NoticiasRecentes` filtrando pelo ativo (se o componente não filtrar por ativo, peça no PENDENCIAS.md e filtre aqui por enquanto).
- **Gráfico**: `GraficoLinha` com `historico_diario`; períodos 1M, 6M, 1A, 5A, Tudo; US$/R$; média móvel de 200 dias (liga/desliga); escala log (liga/desliga); arrastar para ver a variação de um intervalo. Variação do período no canto.
- **O projeto**: descrição completa, site oficial (link), oferta máxima e um aviso de que nada é recomendação.
- **Notícias**: todas as notícias das últimas 72 h que citam a moeda.
- Seletor rápido no topo com as 5 maiores (BTC, ETH, SOL, BNB, XRP) para pular de uma para outra.
- Ticker desconhecido: "Moeda não encontrada".
- Fora desta tarefa: "Entradas e saídas" das corretoras (os dados são pagos).

## Pronto quando
O coletor enche as tabelas sem passar do limite da API; `/cripto/BTC`, `/cripto/ETH` e uma moeda do rank 40 funcionam com dados reais e de exemplo, em celular e desktop, claro e escuro. Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
