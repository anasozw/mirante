# Fluxo de git

- **Uma branch por tarefa**: `tarefa-NN-nome` (ex.: `tarefa-08-pagina-cripto`). Sai da `main` atualizada.
- **Um worktree por branch** no Orca (`workspaces/mirante/<nome>`): cada agente trabalha no seu, sem trocar de branch no repositório principal.
- **Commit só na própria branch**, só com arquivos das pastas do dono (tabela em `AGENT.md`). Pedido fora delas vai no `PENDENCIAS.md`, que todos podem editar (só acrescentando no fim).
- Mensagem de commit curta, em português, dizendo o que mudou (ex.: "Página da cripto e coletor top 100").
- **Antes do commit final**: `npm run build`, `npm run lint` e `npm test` passam (skill `fechar-tarefa`).
- **Merge na `main` é da Integração**, na ordem combinada (as tarefas que criam o que as outras usam vão primeiro), com `git merge --no-ff`. Depois de cada merge: testes, lint e build. Conflito no `PENDENCIAS.md`: mantenha as anotações dos dois lados.
- Antes de juntar, a Integração roda a skill `revisar-branch`.
- **Push** da `main` só depois de testes, lint e build passarem.
- Migrations novas (`supabase/migrations/`) são commitadas pela Integração e aplicadas no Supabase pela Ana.
- Nada de `.env.local`, chaves ou tokens em commit (ver `standards/seguranca.md`).
