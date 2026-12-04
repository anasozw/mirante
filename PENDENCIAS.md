# Pendências

Pedidos de mudança em pastas de outro dono. Escreva no fim, com o número da sua tarefa:

```
## [NN] título curto
O que precisa, em qual arquivo, e por quê.
```

---

## [04 → 06] Lista de notícias reutilizável
A tarefa 04 tem a própria lista de notícias na Cripto ("Por que o cripto está assim", em `src/components/cripto/`), porque a 06 ainda não existe. Depois que a 06 terminar, ela pode oferecer em `src/components/noticias/` um componente de lista reutilizável (com barrinhas de impacto, fonte, "há X min" e chips de ativos), com filtro por tema e limite de itens. Aí a Integração (07) troca a lista da Cripto por ele. Até lá, as duas listas devem ter o mesmo visual (o do protótipo).

## [06] Coluna para as outras fontes da mesma notícia
Quando o mesmo fato vem de vários portais, o coletor guarda uma notícia só e junta as fontes em `noticias.fonte`, separadas por " · " (ex.: "InfoMoney · Money Times"). A url guardada é só a do primeiro portal. Se quiserem guardar o link de cada portal, a Fundação pode criar `outras_fontes jsonb default '[]'` (lista de `{ fonte, url }`) em `supabase/migrations/` e em `src/types/banco.ts`. Aí a 06 (ou a 07) troca `juntarFonte` em `coletores/noticias/agrupar.ts`.

## [06] Temas das notícias em `src/types/rotulos.ts` — **resolvida pela Fundação**
Os temas (`juros`, `cambio`, `commodities`, `empresas`, `cripto`, `politica`) e os rótulos ("Política econômica"...) estão em `src/components/noticias/temas.ts`, que o coletor também importa. O certo seria a Fundação ter `TemaNoticia` em `src/types/banco.ts` e `ROTULO_TEMA` em `src/types/rotulos.ts`, ao lado de `ROTULO_IMPACTO`. Depois disso, `temas.ts` só reexporta.

> Feito: `TemaNoticia` em `src/types/banco.ts`; `TEMAS_NOTICIA`, `ROTULO_TEMA`, `eTema` e `rotuloTema` em `src/types/rotulos.ts`. Os componentes de `src/components/noticias/` e `coletores/noticias/classificar.ts` importam de lá; `temas.ts` só reexporta (e guarda `SEPARADOR_FONTES`).

## [06 → 07] Lista de notícias reutilizável pronta (resposta ao pedido 04 → 06)
`src/components/noticias/` agora exporta:
- `<NoticiasRecentes tema="cripto" limite={5} variacoes={{ BTC: 1.2 }} />`: lista ao vivo (Realtime), sem filtros, no visual do protótipo; `variacoes` mostra a variação no chip do ativo, como na Cripto.
- `<ListaNoticias noticias agora />`: só a lista, para quem já tem os dados.
- `useNoticias({ tema, limite })`: os dados, com Realtime e dados de exemplo.
A Integração pode trocar a lista de "Por que o cripto está assim" por `NoticiasRecentes`.
