# 09 — Panorama cripto v2

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `src/app/cripto/page.tsx` e `src/components/cripto/`. A tarefa 08 está, em paralelo, fazendo o coletor que enche as tabelas que esta tela lê; até lá, use os dados de exemplo da Integração.

## Objetivo
Quem abre `/cripto` entende em 5 segundos se o mercado cripto está bem ou mal, e por quê.

## Faça (de cima para baixo)
1. **Faixa de 4 cartões**: valor de mercado total (com variação 24h); dominância do Bitcoin (com Ethereum e o volume total 24h em texto menor); **medo e ganância** com o `Medidor` e, ao lado, "ontem" e "há 7 dias" com os rótulos (de `indicadores_historico`); **rede Bitcoin**: taxa em sat/vB e "próximo halving em ~N dias (mês/ano)".
2. **Cartões grandes das 5 maiores** (BTC e ETH numa linha, SOL, BNB e XRP na outra; 1 por linha no celular): logo, nome, preço em US$ e em R$, selo da variação 24h, mini gráfico de 7 dias (de `historico_diario` ou `historico`), e embaixo 7d, 30d e "máx: −X%" (distância da máxima histórica, de `cripto_detalhes`). O fundo do cartão tem um leve tom verde ou vermelho conforme a variação 24h (use `color-mix` com as cores de alta e queda, bem fraco). Clicar leva a `/cripto/[id]`.
3. **Bolhas** (as que já existem, soltas na tela), agora com controles numa linha acima delas:
   - `Bolhas · Lista` (a lista é a tabela atual, ordenável);
   - período `1h · 24h · 7d · 30d` (muda a variação mostrada, o tamanho e a cor);
   - `Tamanho: variação · valor de mercado`;
   - `Top 20 · Top 50 · Top 100` (por `rank`).
   Cada bolha mostra o logo, o símbolo e a variação; clicar leva a `/cripto/[id]`. Com 100 bolhas, as menores podem não ter texto, mas mostram o símbolo no tooltip. Guarde as escolhas no localStorage (try/catch).
4. **"Por que o cripto está assim"** continua logo abaixo das bolhas (a Integração já trocou para `NoticiasRecentes`).
5. Densidade: no notebook (1280×800) os cartões do topo e os das 5 maiores aparecem sem rolar.

## Pronto quando
A tela funciona com dados de exemplo e com os reais da 08 (quando houver), em 360/768/1280, claro e escuro, sem erro no console; as bolhas não se sobrepõem com Top 100. Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
