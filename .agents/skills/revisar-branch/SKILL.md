---
name: revisar-branch
description: Revisa a branch de uma tarefa do Bullio antes do merge na main. Use quando pedirem para revisar, conferir ou aprovar uma branch (ex. "revise tarefa-08-pagina-cripto").
---

# Revisar branch

Rode numa **sessão nova**, que não escreveu o código da branch (de preferência com Opus): o valor da revisão é ser um olhar de fora.

Entrada: o nome da branch (ex.: `tarefa-08-pagina-cripto`). Se não vier, pergunte.

1. **O que mudou**: `git fetch` se houver remoto; `git log --oneline main..BRANCH` e `git diff --stat main...BRANCH`.
2. **Pastas do dono**: descubra o número da tarefa pelo nome da branch e compare cada arquivo de `git diff --name-only main...BRANCH` com a tabela "Pastas e donos" de `.agents/AGENT.md`. Exceções permitidas: `PENDENCIAS.md` (só acréscimos no fim) e o README do próprio módulo em `.agents/architecture/`. Qualquer outro arquivo fora das pastas é **problema**.
3. **Testes, lint e build** na branch, sem mexer no worktree de quem fez: use o worktree da branch (`git worktree list`) ou crie um temporário (`git worktree add /tmp/rev-BRANCH BRANCH`, com `node_modules` copiado) e rode `npm test`, `npm run lint`, `npm run build` e, se mexeu em `coletores/`, `npm --prefix coletores run typecheck`. Apague o worktree temporário no fim.
4. **Merge de teste**: `git merge-tree --write-tree main BRANCH` (ou num worktree temporário) para ver se há conflito; conflito só no `PENDENCIAS.md` é normal.
5. **`PENDENCIAS.md`**: a branch anotou pedidos? Resolveu algum que era dela (com "> Feito: ...")?
6. **Regras** de `.agents/standards/`: procure no diff
   - hexadecimal solto em `className`/CSS (`#[0-9a-f]{3,6}`), `tabular-nums`, `font-variant-numeric`, `100vw`, `window.resize`, `position: fixed` de tela cheia;
   - número formatado na mão (`toFixed` para a tela, `toLocaleString`) em vez de `formato.ts`;
   - `any`, tipos de tabela redefinidos fora de `src/types/`;
   - ids fixos de DOM (`id="..."` literal);
   - chave, token ou `.env.local` no diff;
   - navegação própria entre seções na página;
   - verde/vermelho usados como destaque (fora de alta/queda de preço).
7. **Dados de exemplo marcados**: toda tela nova que usa `src/dados-exemplo/` mostra que é exemplo (`AvisoExemplo` ou "(exemplo)").
8. **README do módulo** em `.agents/architecture/<módulo>/README.md` foi atualizado com o que a tarefa mudou.

## Resposta

Uma tabela e a conclusão:

| Item | Resultado | Detalhe |
|---|---|---|
| Pastas do dono | ok / problema | arquivos fora, se houver |
| Testes | ok / problema | nº de testes, falhas |
| Lint | ok / problema | |
| Build | ok / problema | |
| Conflitos com a main | ok / problema | |
| PENDENCIAS.md | ok / problema | |
| Regras de standards | ok / problema | arquivo:linha |
| Dados de exemplo marcados | ok / problema | |
| README do módulo | ok / problema | |

**Pode juntar?** Sim / Não, e o que precisa mudar antes. Não faça o merge: só revise.
