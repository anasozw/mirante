# 04 — Telas Panorama e Cripto

Leia `PLANO.md` e `CLAUDE.md`. Visual e comportamento: abas Panorama e Cripto de `referencia/prototipo.html`.

Só mexa em `src/app/page.tsx`, `src/app/cripto/`, `src/components/panorama/`, `src/components/cripto/`, `src/hooks/useCotacoes.ts`.

## Objetivo
As duas telas com preços que piscam quando mudam.

**Densidade:** Panorama e Cripto precisam ser densos. Quem abre entende o mercado em poucos segundos, sem rolar muito nem clicar. Prefira tabelas compactas lado a lado a blocos grandes; evite espaços vazios, cartões altos e informação escondida atrás de clique ou aba.

## Faça
1. `useCotacoes(filtro)`: carrega `ativos` + `cotacoes` e assina o **Realtime** de `cotacoes`. A cada mudança, guarda o preço anterior e devolve também `direcao` (`'sobe' | 'cai' | null`) por ativo, que volta para `null` depois de 1 s. Sem Supabase configurado, usa `src/dados-exemplo/` e simula variações a cada 2 s (como o protótipo).
2. Componente `PrecoVivo`: mostra o preço e pisca verde/vermelho conforme `direcao` (respeitar `prefers-reduced-motion`).
3. Panorama: 6 cartões (com mini gráfico de `historico` das últimas 24 h; cartão com variação acima de 2% fica destacado com `bg-realce`) e tabelas compactas por `grupo`, lado a lado (3 colunas no desktop largo, 2 no médio, 1 no celular), como no protótipo.
4. Cripto: bolhas (tamanho pela variação 24 h absoluta, cor pelo sinal, sem sobrepor, redesenha ao mudar o tamanho do container), cartão de medo e ganância com barra, dominância do BTC, tabela.
   - As bolhas ficam **soltas na tela**: sem caixa, borda ou fundo em volta. Cada bolha tem uma sombra leve e uma flutuação lenta (alguns px para cima e para baixo, durações diferentes para não moverem juntas). A flutuação é desligada com `prefers-reduced-motion`.
   - Redesenhe observando o container com `ResizeObserver` (o menu lateral recolhe e muda a largura sem a janela mudar).
5. Cripto: seção **"Por que o cripto está assim"**, logo abaixo das bolhas e do medo e ganância, antes da tabela.
   - As 5 notícias mais recentes com `tema = 'cripto'` das últimas 24 h (tabela `noticias`).
   - Cada item: barrinhas de impacto (3 barras, acesas conforme baixo/médio/alto, com `aria-label` "Impacto alto" etc.), título com link (abre a fonte), fonte, "há X min" (`haQuanto` de `formato.ts`) e um chip por ativo afetado com a variação 24 h **ao vivo** (vinda de `useCotacoes`, verde se ≥ 0, vermelho se < 0).
   - Sem Supabase, use as notícias de exemplo de `src/dados-exemplo/` (`noticiasExemplo()`), marcadas como exemplo na tela. Se faltarem notícias de cripto de exemplo, anote em `PENDENCIAS.md` para a Fundação (o protótipo tem 5 prontas).
   - Sem notícias nas últimas 24 h: mostre uma linha curta dizendo isso, sem esconder a seção.
   - Componente próprio em `src/components/cripto/` (ex.: `NoticiasCripto.tsx`). Não importe nada de `src/components/noticias/` (é da tarefa 06).
6. "Atualizado às HH:MM:SS" em cada tela.
7. Funciona bem em celular (360 px), com o menu lateral aberto e recolhido, e no modo escuro.

## Pronto quando
Com dados de exemplo, as duas telas ficam iguais ao protótipo e piscam; a Cripto mostra as bolhas soltas flutuando e a seção "Por que o cripto está assim" com os chips mudando de variação ao vivo. Num notebook (1280 × 800), o essencial de cada tela aparece sem rolar muito. Com o coletor rodando, piscam com dados reais.
