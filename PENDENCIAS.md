# Pendências

Pedidos de mudança em pastas de outro dono. Escreva no fim, com o número da sua tarefa:

```
## [NN] título curto
O que precisa, em qual arquivo, e por quê.
```

---

## [04 → 06] Lista de notícias reutilizável
A tarefa 04 tem a própria lista de notícias na Cripto ("Por que o cripto está assim", em `src/components/cripto/`), porque a 06 ainda não existe. Depois que a 06 terminar, ela pode oferecer em `src/components/noticias/` um componente de lista reutilizável (com barrinhas de impacto, fonte, "há X min" e chips de ativos), com filtro por tema e limite de itens. Aí a Integração (07) troca a lista da Cripto por ele. Até lá, as duas listas devem ter o mesmo visual (o do protótipo).

## [01] Variáveis do coletor de mercado no `.env.example`
Acrescentar em `.env.example`, na parte dos coletores (todas opcionais, com padrão no código; ver `coletores/mercado/README.md`):
```
# Coletor de mercado: intervalos em ms (padrões: 30000, 600000, 300000)
MERCADO_INTERVALO_MS=
MERCADO_B3_FORA_PREGAO_MS=
MERCADO_HISTORICO_MS=
```
