# Padrões visuais

O protótipo `referencia/prototipo.html` vale para **layout e comportamento** (fonte Schibsted Grotesk, blocos retangulares com borda de 2px, claro e escuro), **não para as cores**.

## Marca e cores

- Cores da marca Bullio: preto `#0b0b0b` e dourado `#e8b931`. Nome do produto na interface: "Bullio". Logo e ícones em `public/marca/` (componente `Logo`).
- **Todo destaque** (aba ativa, botão ou chip escolhido, selos, barras, foco, bloco de resultado) é preto e dourado: use `bg-marca text-sobre-marca`, `bg-dourado text-preto`, `Selo` e `Barra` de `src/components/ui/`. O verde-esmeralda do protótipo **não** é usado como destaque.
- O rosa do protótipo **não** é usado. Onde ele aparecia (cartão em destaque do Panorama, veredito do simulador, fundo do Comparar), use `bg-realce text-sobre-realce` (dourado bem claro `#fbf3d9` com texto escuro no claro; cinza `#1a1a1a` com texto claro no escuro).
- Selos de status do Preço-teto: "Margem positiva" usa `bg-realce text-sobe` e "Sem margem" usa `bg-realce text-cai`.
- **Verde e vermelho só para alta e queda de preço**: `text-sobe`, `text-cai`, `Variacao`, `pisca-sobe`/`pisca-cai`. Gráficos de preço (`MiniGrafico`, `GraficoLinha`) pintam a linha de verde se o período subiu e de vermelho se caiu; linhas de referência (teto, média) são douradas tracejadas.
- Use as cores de `src/app/globals.css` (lista no `README.md`), **nunca hexadecimais soltos**. Base: `bg-fundo`, `text-tinta`, `text-mudo`, `border-linha`, `border-linha-fina`, `bg-cartao`, `bg-trilho`, `bg-suave`; marca: `bg-marca`, `text-sobre-marca`, `bg-dourado`, `text-preto`, `text-dourado-texto`; preço: `text-sobe`, `text-cai`; realce: `bg-realce`, `text-sobre-realce`. Em SVG: `fill-*`/`stroke-*` com os mesmos nomes.
- Claro e escuro: as cores já trocam sozinhas (`light-dark()` e `data-theme`). Confira toda tela nos dois.

## Números

- Número na tela (tabelas, cartões, preços): classe **`.num`**. Ela alinha os dígitos (fonte `public/fonts/bullio-digitos.woff2`, só 0–9) sem alargar a vírgula. **Não** use `tabular-nums` nem `font-variant-numeric` por conta própria: na Schibsted eles deixam "36 , 67".
- Formatação sempre com `src/lib/formato.ts` (ver `codigo.md`).

## Layout

- A navegação é um **menu lateral** (`src/components/ui/MenuLateral.tsx`, no `layout.tsx`). De 900px para cima ele fica fixo à esquerda (240px) e pode ser recolhido (240px ↔ 72px, só ícones com tooltip); abaixo disso vira uma barra no topo com uma gaveta.
- Cada página é renderizada **na área de conteúdo ao lado do menu**, não na tela inteira: não use `100vw`, `position: fixed` de tela cheia nem larguras calculadas a partir da janela; meça pelo container.
- Como o menu recolhe sem a janela mudar, componentes que dependem do tamanho (bolhas da Cripto, gráficos) observam o **próprio container com `ResizeObserver`**, não `window.resize`. `GraficoLinha` já faz isso.
- Páginas **não criam navegação própria entre seções** (nada de abas, menus ou barras de links para as outras telas): isso é só do menu lateral. Controles dentro da tela (filtros, `Segmentado`, ordenação) podem existir. Item novo de menu: em `ABAS` e `ICONES` de `src/components/ui/Navegacao.tsx` (dono: Integração).
- Toda seção é `<section className="faixa"><div className="miolo">…</div></section>`. `.miolo` é o container único da área de conteúdo (largura máxima e padding lateral, iguais aos do rodapé); não ponha padding lateral próprio nem outra largura máxima, senão a página desalinha do rodapé.
- Rodapé de todas as páginas (já no `layout.tsx`): "Nada aqui é recomendação de investimento."
- Confira cada tela em **360, 768 e 1280 px**, claro e escuro, sem rolagem horizontal (tabelas largas rolam dentro do próprio container).

## Componentes de `src/components/ui/`

Use antes de criar outro: `Bloco` (caixa com borda 2px), `Cabecalho` (título da página), `Chip`, `Segmentado`, `Tabela` (ordenação, célula que pisca), `Variacao`, `Selo`, `Barra`, `AvisoExemplo`, `AoVivo`, `EmConstrucao`, `Logo`, `GraficoLinha`, `Medidor`, `LogoAtivo`. Precisa de outro compartilhado? Peça no `PENDENCIAS.md`.

## Dados de exemplo

Todo dado de exemplo aparece marcado como exemplo na tela (`AvisoExemplo`, ou "(exemplo)" no texto).
