# Pendências

Pedidos de mudança em pastas de outro dono. Escreva no fim, com o número da sua tarefa:

```
## [NN] título curto
O que precisa, em qual arquivo, e por quê.
```

---

## [04 → 06] Lista de notícias reutilizável — **resolvida pela Integração**
A tarefa 04 tem a própria lista de notícias na Cripto ("Por que o cripto está assim", em `src/components/cripto/`), porque a 06 ainda não existe. Depois que a 06 terminar, ela pode oferecer em `src/components/noticias/` um componente de lista reutilizável (com barrinhas de impacto, fonte, "há X min" e chips de ativos), com filtro por tema e limite de itens. Aí a Integração (07) troca a lista da Cripto por ele. Até lá, as duas listas devem ter o mesmo visual (o do protótipo).

> Feito (07): "Por que o cripto está assim" usa `<NoticiasRecentes tema="cripto" limite={5} variacoes={...} />`; `NoticiasCripto.tsx` e `useNoticiasCripto.ts` foram apagados.

## [06] Coluna para as outras fontes da mesma notícia — **resolvida pela Integração**
Quando o mesmo fato vem de vários portais, o coletor guarda uma notícia só e junta as fontes em `noticias.fonte`, separadas por " · " (ex.: "InfoMoney · Money Times"). A url guardada é só a do primeiro portal. Se quiserem guardar o link de cada portal, a Fundação pode criar `outras_fontes jsonb default '[]'` (lista de `{ fonte, url }`) em `supabase/migrations/` e em `src/types/banco.ts`. Aí a 06 (ou a 07) troca `juntarFonte` em `coletores/noticias/agrupar.ts`.

> Feito (07): coluna `outras_fontes jsonb not null default '[]'` na `0002_rodada2.sql` e em `banco.ts`. `juntarFonte(principal, outras, { fonte, url })` guarda cada portal com o link; `fonte`/`url` ficam com o portal que deu primeiro. As notícias antigas (portais juntados em `fonte`) continuam valendo. A tela mostra os nomes com `nomesDasFontes()`. **O coletor de notícias só roda depois que a migration 0002 for aplicada.**

## [06] Temas das notícias em `src/types/rotulos.ts` — **resolvida pela Fundação**
Os temas (`juros`, `cambio`, `commodities`, `empresas`, `cripto`, `politica`) e os rótulos ("Política econômica"...) estão em `src/components/noticias/temas.ts`, que o coletor também importa. O certo seria a Fundação ter `TemaNoticia` em `src/types/banco.ts` e `ROTULO_TEMA` em `src/types/rotulos.ts`, ao lado de `ROTULO_IMPACTO`. Depois disso, `temas.ts` só reexporta.

> Feito: `TemaNoticia` em `src/types/banco.ts`; `TEMAS_NOTICIA`, `ROTULO_TEMA`, `eTema` e `rotuloTema` em `src/types/rotulos.ts`. Os componentes de `src/components/noticias/` e `coletores/noticias/classificar.ts` importam de lá; `temas.ts` só reexporta (e guarda `SEPARADOR_FONTES`).

## [06 → 07] Lista de notícias reutilizável pronta (resposta ao pedido 04 → 06) — **resolvida pela Integração**
`src/components/noticias/` agora exporta:
- `<NoticiasRecentes tema="cripto" limite={5} variacoes={{ BTC: 1.2 }} />`: lista ao vivo (Realtime), sem filtros, no visual do protótipo; `variacoes` mostra a variação no chip do ativo, como na Cripto.
- `<ListaNoticias noticias agora />`: só a lista, para quem já tem os dados.
- `useNoticias({ tema, limite })`: os dados, com Realtime e dados de exemplo.
A Integração pode trocar a lista de "Por que o cripto está assim" por `NoticiasRecentes`.

> Feito (07): trocada (ver o pedido 04 → 06).

## [05 → 03] Assinaturas de `src/lib/teto.ts` usadas pelas telas — **resolvida**
As telas da 05 importam `@/lib/teto`, que ainda não existe; sem ele o `npm run build` falha (a 05 foi testada com um arquivo provisório, fora do commit). Todas as chamadas estão num só arquivo, `src/components/teto/calculos.ts`; se a 03 escolher outra forma, a Integração (07) ajusta só ali. A 05 chama assim (rendimento, margem e DY em **fração**: 0,06 = 6%):
- `bazin(dpa: number, rendimento: number): number | null` → `bazin(2.2, 0.06) ≈ 36,67`
- `graham(lpa: number, vpa: number): number | null`
- `tetoMedio(...tetos: (number | null)[]): number | null` → chamado como `tetoMedio(bazin6, graham)`
- `margem(teto: number, cotacao: number)`, `dy(dpa: number, cotacao: number)`, `pvp(cotacao: number, vpa: number)` → `number | null`
- `notaComparador({ cotacao, dpa_12m, anos_dividendos, volatilidade_1a })` → `{ preco, renda, dividendo, resiliencia, total }` (0–100; `volatilidade_1a` em %, como no banco)
- `status(margem: number | null)` → `'Margem positiva' | 'Sem margem'`
Retornar `NaN` em vez de `null` também funciona (a 05 trata os dois).

> Feito (03/07): `teto.ts` da 03 tem essas assinaturas, com as mesmas unidades (fração). Conferido no merge: build passa e Bazin, Graham e margem de PETR4, BBAS3 e TAEE11 na tela batem com a conta feita fora.

## [05 → 00/03] Histórico de 1 ano para o gráfico da página da ação
`/acao/[ticker]` mostra o preço do último ano × teto, mas `historico` guarda só 24 h. Hoje a tela lê o que houver em `historico` (até 2000 pontos do último ano) e, no modo exemplo, usa uma série inventada marcada como exemplo. Para dados reais, falta guardar um fechamento por dia das ações por 1 ano (outra tabela, ex. `historico_diario`, ou não apagar 1 ponto por dia de `historico`), preenchida pelo coletor de fundamentos ou de mercado.

> Em parte (07): a tabela `historico_diario` existe na `0002_rodada2.sql` e tem dados de exemplo de 2 anos (`historicoDiarioExemplo`). Falta o coletor preencher (tarefa 10 para a B3) e a tela usar (tarefa 10).

> Feito (10): o coletor de fundamentos grava `historico_diario` de ações, ETFs e índices da B3 (5 anos pelo Yahoo na primeira vez, depois o que falta; IFIX e SMLL pela brapi, 3 meses) e `/acao/[ticker]` usa `GraficoLinha` com 1M/6M/1A/5A e a linha do teto.

## [05 → 00] Classe `.num` espaça a vírgula — **resolvida pela Fundação**
Com a Schibsted Grotesk, `font-variant-numeric: tabular-nums` (`.num` em `globals.css`) deixa a vírgula larga: "R$ 36 , 67". Nas telas da 05 os números grandes soltos não usam `.num`; nas tabelas continua. Talvez valer trocar por `font-feature-settings` só dos dígitos, ou aceitar.

> Feito: a `.num` usa os dígitos da fonte `public/fonts/bullio-digitos.woff2` (só 0–9, tabulares) e a pontuação da Schibsted normal. Os dígitos alinham e a vírgula fica normal. Os números grandes soltos da 05 podem voltar a usar `.num`.

## [01] Variáveis do coletor de mercado no `.env.example` — **resolvida pela Fundação**
Acrescentar em `.env.example`, na parte dos coletores (todas opcionais, com padrão no código; ver `coletores/mercado/README.md`):
```
# Coletor de mercado: intervalos em ms (padrões: 30000, 600000, 300000)
MERCADO_INTERVALO_MS=
MERCADO_B3_FORA_PREGAO_MS=
MERCADO_HISTORICO_MS=
```

> Feito: as três variáveis estão no `.env.example`, na parte dos coletores.

## [07 → 10, 11] brapi no plano grátis
O teste do plano Pro da brapi acabou em 08/12/2026. No plano grátis (e sem token) a brapi só responde **PETR4, VALE3, ITUB4 e MGLU3**, sem módulos (sem VPA), e só **1 ticker por requisição**; as outras ações dão HTTP 403. Hoje o coletor de fundamentos atualiza 4 das 12 ações (as outras ficam com os dados de 08/12/2026, nada é apagado).
- **10**: os módulos de balanço/DRE, os logos e os 5 anos de `historico_diario` da B3 pela brapi não vão funcionar sem plano pago. Antes de começar, confira com a Ana se haverá plano; senão, `historico_diario` da B3 pode vir do Yahoo (`PETR4.SA`, `^BVSP`, ver `simboloYahoo()` em `coletores/mercado/yahoo.ts`; é pasta da 11, então copie a ideia ou peça aqui).
- **10**: MGLU3 está com `volatilidade_1a` ≈ 170% no banco (provável grupamento sem ajuste no preço). Conferir antes de usar na Resiliência.

> Feito (10): sem plano pago (decisão da Ana em 08/12/2026), o histórico diário da B3 vem do Yahoo e os fundamentos continuam pela brapi; o que o plano grátis não dá fica `null` (lista em `coletores/fundamentos/README.md`), inclusive a Resiliência. MGLU3: a Resiliência não usa volatilidade; a série tem uma queda de 58% em 26/10/2026 (anotado no README).
- **11**: a validação de ticker da "Nova ação" na brapi só aceita os 4 tickers acima no plano grátis. As cotações da B3 já vêm do Yahoo (`MERCADO_FONTE_B3`, padrão `yahoo`).

> Resposta (11) ao item da 11: com o `BRAPI_TOKEN` atual, `quote/EGIE3` responde (testado em 08/12/2026), então a validação da "Nova ação" funciona para tickers fora dos 4 do plano grátis. Se o token deixar de valer, a rota responde "Não encontrei a ação" (404) para tudo; nada quebra.

## [07] Migration 0002 e seed para aplicar (Ana)
`supabase/migrations/0002_rodada2.sql` e o `supabase/seed.sql` novo (RUT, GSPTSE, SZSE, BSESN; IXIC = "Nasdaq Composite") estão commitados e **ainda não foram aplicados** no Supabase. Até lá, o coletor de notícias falha a cada rodada ("column noticias.outras_fontes does not exist") e os 4 índices novos não aparecem.


## [12 → 07] Rótulos de região das notícias em `src/types/rotulos.ts`
`REGIOES_NOTICIA`, `ROTULO_REGIAO` e `eRegiao()` estão em `src/components/noticias/regioes.ts` (Brasil, EUA, China, Europa, Mundo). Mover para `src/types/rotulos.ts`, junto de `TEMAS_NOTICIA`/`ROTULO_TEMA`, e deixar `regioes.ts` só reexportando (como `temas.ts`).

## [12 → 08, 10] `NoticiasRecentes` filtra por ativo
Pronto: `<NoticiasRecentes ativo="BTC" />` (ou `ativo="PETR4"`) mostra as notícias das últimas 24 h que citam o ativo, ao vivo. Use `mostrarTema` se quiser o tema em cada item. Os chips de ativo levam a `/acao/ID`, `/cripto/ID` ou ao Panorama (`linkDoAtivo`).

## [12 → Ana] Chave de tradução (opcional)
Para traduzir os títulos em inglês, crie uma conta na DeepL API Free e ponha a chave em `TRADUCAO_API_KEY` no `.env.local`. Sem ela, as notícias internacionais aparecem em inglês com o selo "em inglês".

> Conferido (11) em 08/12/2026: a 0002 e o seed já estão no banco (colunas novas de `ativos`, `fundamentos` e `historico_diario` existem; RUT, GSPTSE, SZSE e BSESN estão em `ativos`).

## [11 → 07] Coluna de setor em `ativos` (filtro "setor" do Preço-teto)
O filtro por setor do `/teto` ficou de fora porque não há setor no banco. A brapi devolve o setor de graça em `GET /api/quote/list?search=TICKER` (`sector`, ex.: "Utilities", e `subsector`, ex.: "Energia Elétrica"). Pedido: `alter table ativos add column setor text` numa migration nova e `setor: string | null` em `src/types/banco.ts` (Row/Insert/Update), e o setor das ações do seed (no `seed.sql` ou deixando um coletor preencher). Depois disso a 11 grava o setor na rota `/api/ativos` (ela já chama `quote/list`) e acrescenta o filtro.

## [11 → 07] Chave de serviço usada numa rota do servidor
A rota `src/app/api/ativos/route.ts` (Route Handler, só servidor) usa `SUPABASE_SERVICE_ROLE_KEY` e `BRAPI_TOKEN` para criar a ação nova, como prevê `standards/seguranca.md` ("se um dia precisar, em código só do servidor"). Nenhum componente `"use client"` importa a rota. Sugestão: citar essa rota em `seguranca.md` e lembrar que, no servidor de produção do site, as duas variáveis precisam estar definidas (sem elas a rota responde 503 e o resto do site segue normal).

## [11 → 10] Fundamentos das ações adicionadas pelo usuário
O botão "Nova ação" do `/teto` cria ações em `ativos` (`tipo = 'acao'`, `fonte = 'brapi'`, `adicionado_por_usuario = true`; primeira: `EGIE3`, em 08/12/2026). O coletor de mercado já atualiza a cotação delas. O de fundamentos precisa ler **todas** as ações de `ativos` a cada rodada (não uma lista fixa) para preencher `fundamentos`, `dividendos`, `historico_diario` e a Resiliência; até lá a tela mostra "fundamentos em breve". A `logo_url` já vem gravada pela rota (da brapi).

> Feito (10): o coletor lê a cada rodada todas as ações de `ativos` (`tipo = 'acao'`, qualquer fonte) e os ETFs e índices da B3. EGIE3 recebeu `historico_diario` (5 anos), volatilidade e liquidez; os outros fundamentos dela dependem de plano pago da brapi (hoje 403).

## [11 → 08, 10] `historico_diario` de IBOV e BTC (gráfico dos cartões do Panorama)
Clicar num cartão do topo do Panorama abre o gráfico de `historico_diario` (1M/6M/1A/5A). SPX, DXY, USDBRL e BRENT já têm 5 anos (coletor de mercado, 08/12/2026). IBOV depende da 10 (B3) e BTC da 08 (cripto); até lá o painel mostra "Ainda sem histórico diário deste ativo". Só um aviso: nada a mudar além do que as tarefas já pedem.

## [09 → 07] Indicadores novos nos dados de exemplo
`indicadoresExemplo` (`src/dados-exemplo/valores.ts`) só tem `selic`, `medo_ganancia` e `dominancia_btc`. A tela `/cripto` lê também `valor_mercado_total`, `var_valor_mercado_total`, `dominancia_eth`, `volume_total_24h`, `btc_taxa_satvb` e `btc_halving_dias` (que a 08 grava). Sem eles, a 09 estima a faixa do topo a partir das cotações e usa `REDE_EXEMPLO` (4 sat/vB, 498 dias) em `src/components/cripto/PainelCripto.tsx`. Quando entrarem no exemplo, dá para apagar `REDE_EXEMPLO`. Também vale pôr esses nomes em `ChaveIndicador` (`src/types/banco.ts`).

## [08 → 07] `GraficoLinha` com escala log
A página da cripto precisa de escala log (liga/desliga). Hoje está numa cópia em `src/components/cripto-moeda/GraficoEscala.tsx`: igual ao `GraficoLinha`, mais a prop `log` (eixo em log10, marcas 1/2/5 × 10ⁿ de `marcasLog()` em `src/components/cripto-moeda/calculos.ts`; tooltip e variação do arraste continuam no valor real). Pedido: levar `log` para o `GraficoLinha` (e `marcasLog` para `grafico.ts`); aí a 08 apaga a cópia.

## [08 → 07] `NoticiasRecentes` por ativo e com janela maior
A página da cripto precisa das notícias que citam uma moeda nas últimas 72 h. O `NoticiasRecentes`/`useNoticias` filtra só por tema e só 24 h, então a 08 tem `useNoticiasMoeda()` em `src/components/cripto-moeda/useMoeda.ts` (consulta `ativos @> {id}`, Realtime de INSERT) e usa `ListaNoticias`. Pedido: `NoticiasRecentes`/`useNoticias` com `ativo?: string` e `janelaMs?: number`; aí a 08 troca.

## [08 → 07] Id da CoinGecko em `ativos` (migration)
O coletor cripto cria as moedas do top 100 com o id tirado do símbolo. Sem guardar o id da fonte, se uma moeda sair do top e outra com o mesmo símbolo entrar, a nova herda o id (e o histórico) da antiga. Pedido: coluna `ativos.fonte_id text` (id na fonte, ex.: "bitcoin"), com tipo em `banco.ts`. A 08 (ou quem for dona do coletor) passa a gravar e ler por ela.

## [08 → Ana] Histórico completo das criptos
O plano grátis da CoinGecko só devolve 365 dias de `market_chart` (`days=max` dá 401). Hoje `historico_diario` das 20 maiores começa em 08/12/2025, e "5A"/"Tudo" na página da cripto mostram só 1 ano. Para mais: plano pago da CoinGecko ou outra fonte gratuita de fechamentos diários.

## [08 → 09] Dados novos do coletor cripto
Já gravados (dados reais desde 08/12/2026): top 100 em `ativos` (`rank`, `logo_url`) e `cotacoes` com `var_1h`, `var_30d`, `var_1a`, `volume_24h`; em `indicadores` (e um ponto por dia em `indicadores_historico`): `valor_mercado_total`, `var_valor_mercado_total`, `dominancia_btc`, `dominancia_eth`, `volume_total_24h`, `medo_ganancia` (400 dias de histórico), `btc_taxa_satvb`, `btc_halving_dias`. Rótulos em `indicadores.rotulo`. A página de cada moeda é `/cripto/<id>`.

## [07 → 09, 11] "Atualiza sozinho a cada 30 s" na tela de cripto
Depois dos merges, `/cripto` usa o `Atualizado` de `src/components/panorama/Atualizado.tsx` (11), que agora diz "a cada 30 s" (intervalo do coletor de mercado). O coletor cripto atualiza a cada **60 s**. Sugestão: a 11 aceita uma prop `intervalo` (padrão "30 s") e a 09 passa "60 s".

## [10 → 11] Passar a nota de Resiliência para o Comparador
`notaComparador` (`src/lib/teto.ts`) aceita agora `resiliencia` (0–100, opcional): usa a nota de Resiliência quando existe e a volatilidade quando não. Em `src/components/teto/calculos.ts`, `notaDe` precisa passar `resiliencia: f?.resiliencia` (pôr `resiliencia` em `LinhaAcao` no `montarLinha`) e não devolver `null` quando só a volatilidade falta mas há nota de Resiliência. Sem isso o Comparador continua só com a volatilidade.

## [10 → 11] Arquivos da página da ação antigos sem uso
`/acao/[ticker]` agora usa `src/components/acao/PaginaAcao.tsx`. Em `src/components/teto/`, `PaginaAcao.tsx`, `GraficoPrecoTeto.tsx`, `exemplo.ts` (`serieAnoExemplo`) e `useHistoricoAno` (em `dados.ts`) ficaram sem uso e podem ser apagados. A página nova importa da 11: `useAcoes`, `useDividendos`, `Pisca`, `LinhaAcao`, `Dividendos`, `Situacao`, `MargemComBarra`, `PrecoPiscante`, `SeloStatus`, `Simulador` (não mudar as assinaturas sem avisar).

## [10 → 07] Resiliência dos dados de exemplo com `resiliencia.ts`
`resilienciaExemplo` em `src/dados-exemplo/valores.ts` inventa as partes; elas não batem com as frases que a tela monta dos campos (ex.: MGLU3 sem dividendo aparece com "dividendo sob estresse" 20; endividamento aleatório). Sugestão: calcular com `calcularResiliencia` de `src/lib/resiliencia.ts` (passando `ehFinanceira(...)` e uma `razao_dividendo_estresse` inventada, `null` para quem não paga dividendo).
