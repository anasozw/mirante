# 04 — Telas Panorama e Cripto

Leia `PLANO.md` e `CLAUDE.md`. Visual e comportamento: abas Panorama e Cripto de `referencia/prototipo.html`.

Só mexa em `src/app/page.tsx`, `src/app/cripto/`, `src/components/panorama/`, `src/components/cripto/`, `src/hooks/useCotacoes.ts`.

## Objetivo
As duas telas com preços que piscam quando mudam.

## Faça
1. `useCotacoes(filtro)`: carrega `ativos` + `cotacoes` e assina o **Realtime** de `cotacoes`. A cada mudança, guarda o preço anterior e devolve também `direcao` (`'sobe' | 'cai' | null`) por ativo, que volta para `null` depois de 1 s. Sem Supabase configurado, usa `src/dados-exemplo/` e simula variações a cada 2 s (como o protótipo).
2. Componente `PrecoVivo`: mostra o preço e pisca verde/vermelho conforme `direcao` (respeitar `prefers-reduced-motion`).
3. Panorama: 6 cartões (com mini gráfico de `historico` das últimas 24 h; cartão com variação acima de 2% fica destacado) e tabelas por `grupo`.
4. Cripto: bolhas (tamanho pela variação 24 h absoluta, cor pelo sinal, sem sobrepor, redesenha ao mudar o tamanho da tela), cartão de medo e ganância com barra, dominância do BTC, tabela.
5. "Atualizado às HH:MM:SS" em cada tela.
6. Funciona bem em celular (360 px) e no modo escuro.

## Pronto quando
Com dados de exemplo, as duas telas ficam iguais ao protótipo (no layout; cores da marca, ver `CLAUDE.md`) e piscam. Com o coletor rodando, piscam com dados reais.
