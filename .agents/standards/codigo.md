# Padrões de código

- **TypeScript estrito. Sem `any`.**
- Textos da interface em **português do Brasil**. Nomes de código podem ser em português (já usados no banco).
- **Números e datas**: sempre `src/lib/formato.ts`: `brl`, `usd`, `num`, `pct`, `compacto`, `hora()`, `dataBr()`, `haQuanto()`. **Nunca formate na mão.** Horários na tela com `hora()`/`dataBr()` (fuso de Brasília), para o servidor e o navegador mostrarem o mesmo. Datas `date` do banco ("AAAA-MM-DD"): passe a string para `dataBr()`.
- **Tipos do banco** vêm de `src/types/` (`Ativo`, `Cotacao`, `Fundamentos`, `Noticia`, `PontoDiario`, `CriptoDetalhes`…). Não redefina tipos de tabela em outro lugar. Mudou o SQL? A Integração muda `src/types/banco.ts` junto.
- **Temas de notícia**: `TemaNoticia` (`src/types/banco.ts`), `TEMAS_NOTICIA`, `ROTULO_TEMA` e `rotuloTema()` (`src/types/rotulos.ts`). Títulos de grupo: `ROTULO_GRUPO`.
- **Dados de exemplo**: de `src/dados-exemplo/` (`usarExemplo()` diz quando usar). Todo dado de exemplo precisa estar marcado como exemplo na tela. Séries inventadas devem ser determinísticas (nada de `Math.random()` no render).
- **Next 16 com Cache Components**: leia `node_modules/next/dist/docs/` antes de usar uma API; `params`/`searchParams` e dados que mudam dentro de `<Suspense>` (ou `"use cache"`); telas ao vivo em `"use client"`. Detalhes em `architecture/README.md`.
- **Sem ids fixos de DOM** (o Next mantém a página anterior montada): use `useId()`.
- **Hidratação**: o que o servidor desenha tem de sair igual no navegador. Arredonde números de `Math.sin`/`Math.cos` em atributos de SVG; não leia `Date.now()`, `localStorage` ou `window` durante o render.
- **Arquivos importados pelos coletores** (ex.: `src/types/`, `src/dados-exemplo/ativos.ts`, `src/components/noticias/temas.ts`) usam caminho relativo, não `@/`: o tsconfig dos coletores não conhece o alias.
- **Testes com Vitest** (`npm test` roda os do site e dos coletores). Ponha a lógica (contas, filtros, escalas) em funções puras e teste essas funções. Para fontes externas, salve respostas reais em `__fixtures__/`.
- Coletores: use `coletores/comum/` (`supabaseServico`, `logar`/`logarAviso`/`logarErro`, `comRetry`, `buscarJson`, `emLoop`, `aoEncerrar`). Uma fonte que falha vai para o log e não derruba o loop. Grave em `cotacoes` só o que mudou.
- Variável de ambiente nova: liste em `.env.example` (com comentário e o padrão).
- No macOS, dois arquivos que diferem só na caixa (`grafico.ts` e `Grafico.tsx`) colidem: dê nomes diferentes.

Antes de dizer que terminou: `npm run build`, `npm run lint` e `npm test` passam (skill `fechar-tarefa`).
