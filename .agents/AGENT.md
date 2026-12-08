# Bullio · instruções para agentes

Bullio é um site de dados de mercado em português: cotações que piscam em tempo real, panorama cripto, preço-teto de ações (Bazin e Graham), comparador, notícias que movem o mercado e calendário de proventos. Next.js 16 + Supabase (Postgres + Realtime); coletores em Node buscam os dados nas fontes. Nada no site é recomendação de investimento.

## Mapa do repositório

| Caminho | O quê |
|---|---|
| `src/app/` | rotas (Panorama `/`, `/cripto`, `/teto`, `/acao/[ticker]`, `/comparar`, `/noticias`, `/calendario`), `layout.tsx` (menu lateral, rodapé), `globals.css` (cores e classes) |
| `src/components/` | componentes por tela (`panorama/`, `cripto/`, `teto/`, `noticias/`…) e os compartilhados em `ui/` |
| `src/lib/` | `formato.ts` (números e datas), `supabase.ts` (clientes só leitura), `teto.ts` (fórmulas) |
| `src/types/` | tipos do banco (`banco.ts`) e rótulos da tela (`rotulos.ts`) |
| `src/dados-exemplo/` | dados de exemplo no formato das tabelas e `usarExemplo()` |
| `src/hooks/` | `useCotacoes` (cotações ao vivo) |
| `coletores/` | um coletor por pasta (`mercado`, `cripto`, `fundamentos`, `noticias`) e `comum/` (cliente com chave de serviço, log, retry, loop) |
| `supabase/` | `migrations/` (esquema) e `seed.sql` (lista de ativos) |
| `public/` | `marca/` (logo e ícones), `fonts/` (dígitos da `.num`) |
| `tarefas/` | uma tarefa por arquivo (`NN-nome.md`); `PLANO.md` é o plano do produto; `referencia/prototipo.html`, o protótipo |

## Como o trabalho acontece

Features novas seguem [`fluxo.md`](fluxo.md): a Ana faz o pré-plano → skill `planejar-feature` (perguntas até 0 dúvidas, `plan.md` e `tasks.md`) → skill `implementar-etapa` (uma etapa por vez, a Ana revisa e testa) → `revisar-branch` numa sessão nova. Os planos ficam em `plans/<feature>/`.

## O que ler antes de mexer

1. **Sempre**: [`architecture/README.md`](architecture/README.md) e [`standards/codigo.md`](standards/codigo.md).
2. **Se mexer em tela**: [`standards/visual.md`](standards/visual.md).
3. **Só** o README do módulo da sua tarefa:

| Vai mexer em… | Leia… |
|---|---|
| Panorama, índices, moedas, commodities, ETFs, coletor de mercado, `useCotacoes` | [`architecture/mercado/README.md`](architecture/mercado/README.md) |
| Cripto (panorama, página da moeda, coletor cripto) | [`architecture/cripto/README.md`](architecture/cripto/README.md) |
| Preço-teto, página da ação, Comparar, coletor de fundamentos | [`architecture/acoes-teto/README.md`](architecture/acoes-teto/README.md) |
| Notícias (tela e coletor) | [`architecture/noticias/README.md`](architecture/noticias/README.md) |
| Calendário de proventos | [`architecture/calendario/README.md`](architecture/calendario/README.md) |

Chaves, tokens e `.env.local`: [`standards/seguranca.md`](standards/seguranca.md). Branches, worktrees e merge: [`gitflow/README.md`](gitflow/README.md). Plano de venda: [`plans/venda.md`](plans/venda.md).

## Pastas e donos (rodada 2)

Cada agente só cria ou edita arquivos nas pastas da sua tarefa.

| Pasta | Dono |
|---|---|
| `supabase/`, `src/types/`, `src/lib/supabase.ts`, `src/lib/formato.ts`, `src/components/ui/`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/manifest.ts`, `src/dados-exemplo/`, `public/`, `scripts/`, `coletores/comum/` | 07 Integração (ninguém mexe na rodada 2; pedidos no `PENDENCIAS.md`) |
| `coletores/cripto/`, `src/app/cripto/[id]/`, `src/components/cripto-moeda/` | 08 Página da cripto |
| `src/app/cripto/page.tsx`, `src/components/cripto/` | 09 Panorama cripto v2 |
| `coletores/fundamentos/`, `src/lib/teto.ts`, `src/lib/resiliencia.ts`, `src/app/acao/`, `src/components/acao/` | 10 Página da ação v2 |
| `coletores/mercado/`, `src/app/page.tsx`, `src/components/panorama/`, `src/app/teto/`, `src/app/comparar/`, `src/components/teto/`, `src/app/api/ativos/`, `src/hooks/useCotacoes.ts` | 11 Preço-teto v2 e Panorama |
| `coletores/noticias/`, `src/app/noticias/`, `src/components/noticias/` | 12 Notícias v2 |
| `src/app/calendario/`, `src/components/calendario/` | 13 Calendário de proventos |

Arquivos de documentação: cada tarefa atualiza o README do **seu** módulo em `.agents/architecture/`; o resto de `.agents/` é da Integração.

## Precisa de algo fora das suas pastas?

**Não edite.** Escreva o pedido no fim de `PENDENCIAS.md` e siga com o resto:

```
## [NN → dono] título curto
O que precisa, em qual arquivo, e por quê.
```

Quem resolve marca embaixo: `> Feito: ...`. A Integração junta os pedidos entre rodadas.

## Antes de dizer que terminou

Siga a skill [`fechar-tarefa`](skills/fechar-tarefa/SKILL.md): build, lint e testes passando, README do módulo atualizado, pendências anotadas e o resumo "o que fiz / o que falta / como testar".
