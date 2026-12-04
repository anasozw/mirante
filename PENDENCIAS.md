# Pendências

Pedidos de mudança em pastas de outro dono. Escreva no fim, com o número da sua tarefa:

```
## [NN] título curto
O que precisa, em qual arquivo, e por quê.
```

---

## [04 → 06] Lista de notícias reutilizável
A tarefa 04 tem a própria lista de notícias na Cripto ("Por que o cripto está assim", em `src/components/cripto/`), porque a 06 ainda não existe. Depois que a 06 terminar, ela pode oferecer em `src/components/noticias/` um componente de lista reutilizável (com barrinhas de impacto, fonte, "há X min" e chips de ativos), com filtro por tema e limite de itens. Aí a Integração (07) troca a lista da Cripto por ele. Até lá, as duas listas devem ter o mesmo visual (o do protótipo).

## [05 → 03] Assinaturas de `src/lib/teto.ts` usadas pelas telas
As telas da 05 importam `@/lib/teto`, que ainda não existe; sem ele o `npm run build` falha (a 05 foi testada com um arquivo provisório, fora do commit). Todas as chamadas estão num só arquivo, `src/components/teto/calculos.ts`; se a 03 escolher outra forma, a Integração (07) ajusta só ali. A 05 chama assim (rendimento, margem e DY em **fração**: 0,06 = 6%):
- `bazin(dpa: number, rendimento: number): number | null` → `bazin(2.2, 0.06) ≈ 36,67`
- `graham(lpa: number, vpa: number): number | null`
- `tetoMedio(...tetos: (number | null)[]): number | null` → chamado como `tetoMedio(bazin6, graham)`
- `margem(teto: number, cotacao: number)`, `dy(dpa: number, cotacao: number)`, `pvp(cotacao: number, vpa: number)` → `number | null`
- `notaComparador({ cotacao, dpa_12m, anos_dividendos, volatilidade_1a })` → `{ preco, renda, dividendo, resiliencia, total }` (0–100; `volatilidade_1a` em %, como no banco)
- `status(margem: number | null)` → `'Margem positiva' | 'Sem margem'`
Retornar `NaN` em vez de `null` também funciona (a 05 trata os dois).

## [05 → 00/03] Histórico de 1 ano para o gráfico da página da ação
`/acao/[ticker]` mostra o preço do último ano × teto, mas `historico` guarda só 24 h. Hoje a tela lê o que houver em `historico` (até 2000 pontos do último ano) e, no modo exemplo, usa uma série inventada marcada como exemplo. Para dados reais, falta guardar um fechamento por dia das ações por 1 ano (outra tabela, ex. `historico_diario`, ou não apagar 1 ponto por dia de `historico`), preenchida pelo coletor de fundamentos ou de mercado.

## [05 → 00] Classe `.num` espaça a vírgula
Com a Schibsted Grotesk, `font-variant-numeric: tabular-nums` (`.num` em `globals.css`) deixa a vírgula larga: "R$ 36 , 67". Nas telas da 05 os números grandes soltos não usam `.num`; nas tabelas continua. Talvez valer trocar por `font-feature-settings` só dos dígitos, ou aceitar.
