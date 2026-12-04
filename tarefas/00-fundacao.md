# 00 — Fundação (rodar primeiro, sozinho)

Leia `PLANO.md` e `CLAUDE.md`.

## Objetivo
Deixar o esqueleto pronto para os outros agentes trabalharem em paralelo sem se atrapalhar.

## Faça
1. Projeto Next.js (App Router) + TypeScript + Tailwind + ESLint + Vitest. Scripts: `dev`, `build`, `lint`, `test`.
2. `supabase/migrations/0001_inicial.sql` com o schema da seção 3 do PLANO, RLS (leitura pública, escrita só service role) e Realtime ligado em `cotacoes` e `noticias`.
3. `supabase/seed.sql` com a lista de ativos (todos os do protótipo: índices, moedas, commodities, ETFs, as 12 ações, as 12 criptos) com `grupo`, `casas` e `ordem`.
4. `src/types/banco.ts` — tipos de cada tabela (gerados ou escritos à mão, iguais ao SQL).
5. `src/lib/supabase.ts` — cliente do navegador (anon) e do servidor.
6. `src/lib/formato.ts` — `brl()`, `num(x, casas)`, `pct(x)` no formato pt-BR, com testes.
7. `src/dados-exemplo/` — os mesmos dados do protótipo, no formato dos tipos, e uma função `usarExemplo()` que diz se o app está sem Supabase configurado (aí as telas usam exemplo).
8. `src/app/layout.tsx` — fonte, cores (claro e escuro) e navegação com as abas: Panorama, Cripto, Preço-teto, Comparar, Notícias. Rodapé com o aviso de não recomendação.
9. `src/components/ui/` — peças básicas do protótipo: `Bloco` (caixa com borda 2px), `Chip`, `Segmentado`, `Variacao` (▲/▼ com cor), `Tabela`.
10. `coletores/comum/` — cliente Supabase com service role, `logar()`, `comRetry()`, `emLoop(fn, ms)`; e `coletores/package.json` com um script por coletor.
11. Cada página (`/`, `/cripto`, `/teto`, `/comparar`, `/noticias`, `/acao/[ticker]`) com um texto "em construção", para as rotas já existirem.
12. `.env.example`, `README.md` (como rodar) e `PENDENCIAS.md` vazio.

## Pronto quando
`npm run build` passa, `npm run dev` abre o site com as abas e o rodapé, e a migration roda num projeto Supabase novo.
