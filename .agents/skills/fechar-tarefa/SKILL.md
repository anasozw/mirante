---
name: fechar-tarefa
description: Checklist do Bullio antes de dizer que uma tarefa terminou e fazer o commit final. Use ao terminar uma tarefa de tarefas/ ou quando pedirem para fechar, concluir ou commitar a tarefa.
---

# Fechar tarefa

1. **Build, lint e testes** (todos precisam passar; mostre o resultado):
   - `npm run build`
   - `npm run lint`
   - `npm test`
   - se mexeu em `coletores/`: `npm --prefix coletores run typecheck`
2. **Só nas suas pastas**: `git status` e `git diff --stat` mostram só arquivos das pastas da sua tarefa (tabela em `.agents/AGENT.md`), mais `PENDENCIAS.md` e o README do seu módulo.
3. **Tela?** Conferida em 360, 768 e 1280 px, claro e escuro, sem rolagem horizontal; dados de exemplo marcados; regras de `.agents/standards/visual.md`. Se houver o MCP `navegador`, suba o `npm run dev`, abra a tela e clique nos controles principais de verdade (e confira o console); se houver `navegador-iphone`, repita no iPhone emulado.
4. **Coletor?** Rodado de verdade pelo menos uma rodada (com `--uma`/`--uma-vez` se existir) e o log conferido.
5. **README do módulo** em `.agents/architecture/<módulo>/README.md` atualizado: o que existe agora, tabelas lidas e escritas, intervalos, decisões e armadilhas que você descobriu.
6. **Pendências**: pedidos para outros donos anotados no fim do `PENDENCIAS.md` (`## [NN → dono] título`); as que você resolveu marcadas com `> Feito: ...`.
7. **Variáveis novas** em `.env.example` (vazias, com comentário). Nenhuma chave no diff.
8. **Commit** na sua branch, mensagem curta em português dizendo o que mudou. Não faça merge na `main`.
9. **Resumo final** para quem pediu, em três partes:
   - **O que fiz**
   - **O que ficou faltando** (e por quê)
   - **Como testar** (comandos e telas)
