# Regras para todos os agentes do Mirante

Leia `PLANO.md` antes de começar. A sua tarefa está em `tarefas/`.

## Pastas e donos

Cada agente só cria ou edita arquivos nas pastas da sua tarefa. Se precisar de algo fora delas, **não edite**: escreva o pedido em `PENDENCIAS.md` (no fim do arquivo, com o número da sua tarefa) e siga com o resto.

| Pasta | Dono |
|---|---|
| `supabase/`, `src/types/`, `src/lib/supabase.ts`, `src/lib/formato.ts`, `src/components/ui/`, `src/app/layout.tsx`, `src/dados-exemplo/` | 00 Fundação |
| `coletores/mercado/` | 01 Coletor de mercado |
| `coletores/cripto/` | 02 Coletor cripto |
| `coletores/fundamentos/`, `src/lib/teto.ts`, `src/lib/teto.test.ts` | 03 Fundamentos e fórmulas |
| `src/app/page.tsx`, `src/app/cripto/`, `src/components/panorama/`, `src/components/cripto/`, `src/hooks/useCotacoes.ts` | 04 Telas Panorama e Cripto |
| `src/app/teto/`, `src/app/acao/`, `src/app/comparar/`, `src/components/teto/` | 05 Telas Preço-teto, Ação e Comparar |
| `coletores/noticias/`, `src/app/noticias/`, `src/components/noticias/` | 06 Notícias |

`coletores/comum/` (cliente Supabase com chave de serviço, log, retry) é da Fundação.

## Convenções

- TypeScript estrito. Sem `any`.
- Textos da interface em português do Brasil. Nomes de código podem ser em português (já usados no banco).
- Números no formato brasileiro: use `src/lib/formato.ts` (`brl`, `num`, `pct`). Nunca formate na mão.
- Tipos do banco vêm de `src/types/`. Não redefina tipos de tabela em outro lugar.
- Visual: siga `referencia/prototipo.html` (cores, fonte Schibsted Grotesk, blocos retangulares com borda de 2px, claro e escuro).
- Chaves e tokens só em `.env.local` (nunca no código, nunca em commit). Liste as variáveis novas em `.env.example`.
- Todo dado de exemplo deve estar marcado como exemplo na tela.
- Rodapé de todas as páginas: "Nada aqui é recomendação de investimento."

## Antes de dizer que terminou

- `npm run build` passa sem erro.
- `npm run lint` passa.
- Testes da sua parte passam (`npm test`).
- Você descreveu no fim do seu trabalho o que fez, o que ficou faltando e como testar.
