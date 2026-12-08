# Plano de venda (rascunho)

Objetivo: transformar o Bullio num produto pago (assinatura), depois de resolver os pontos abaixo. **Nenhum deles está resolvido**; nada aqui é parecer jurídico.

## Pontos em aberto

### (a) CVM: o que o Bullio pode dizer
- A análise de valores mobiliários específicos (dizer se uma ação está cara ou barata, recomendar compra) é atividade **privativa de analista credenciado** (Resolução CVM 20).
- Posição pretendida: o Bullio é uma **ferramenta de cálculo** com parâmetros escolhidos pelo usuário (rendimento desejado, modelo), não uma recomendação. O rodapé "Nada aqui é recomendação de investimento" já está em todas as páginas.
- **Rever com um advogado antes de cobrar**: textos como "Margem positiva" / "Sem margem", "Cotação acima do teto: por este modelo, está cara", "maior nota", a nota 0–100 do Comparar e a nota de Resiliência a crises. Talvez trocar por linguagem neutra ("teto acima da cotação") e deixar sempre visível qual fórmula e parâmetros geraram o número.

### (b) Licença dos dados
- **brapi**: uso comercial exige plano pago (Startup ou Pro). O plano grátis hoje só atende 4 ações e 1 ticker por requisição.
- **CoinGecko**: licença comercial só a partir do plano Basic (pago), com atribuição.
- **Yahoo Finance**: o endpoint usado (`v8/finance/chart`) não é API oficial nem tem licença para uso comercial. **Trocar antes de vender** (cotações da B3 e índices de fora por uma fonte licenciada).
- alternative.me (medo e ganância), SGS do Banco Central e RSS dos portais: conferir termos de cada um (RSS: só título, link e atribuição).
- Calcular o custo mensal das fontes pagas e colocar no preço.

### (c) Pagamento pela Kiwify
- Venda e cobrança na Kiwify; a liberação de acesso vem pelo **webhook** da Kiwify (compra aprovada, cancelamento, reembolso → liga ou desliga o acesso).
- Depende de **login** (rodada 3: Carteiras com login). Sem login não há o que liberar.
- Definir o que é grátis e o que é pago (ex.: Panorama e notícias grátis; preço-teto completo, Comparar, Carteiras e calendário pagos).

### (d) Lista de espera
- Antes do lançamento: página com o que o Bullio faz e um formulário de e-mail para a lista de espera (com consentimento, LGPD).
- Usar a lista para medir interesse e avisar do lançamento.

## Ordem sugerida
1. Conversa com advogado (CVM) e revisão dos textos.
2. Escolha e contratação das fontes de dados licenciadas.
3. Login e Carteiras (rodada 3), depois Kiwify + webhook.
4. Lista de espera aberta durante 2 e 3; lançamento.
