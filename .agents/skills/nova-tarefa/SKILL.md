---
name: nova-tarefa
description: Escreve um arquivo de tarefa novo em tarefas/ para um agente do Bullio. Use quando pedirem para criar, escrever ou planejar uma tarefa nova.
---

# Nova tarefa

Arquivo: `tarefas/NN-nome-curto.md` (NN = próximo número livre em `tarefas/`).

Antes de escrever: leia `.agents/AGENT.md` (tabela de donos), `.agents/architecture/README.md` e o README do módulo envolvido, para não pedir algo que já existe nem dar a mesma pasta a dois donos.

## Modelo

```markdown
# NN — Título

Leia `.agents/AGENT.md` e o que ele mandar para o seu módulo. Só mexa em `pasta/`, `outra/pasta/`.

## Objetivo
Uma ou duas frases: o que a pessoa vai conseguir fazer quando a tarefa terminar.

## Faça
1. Passos concretos, cada um verificável (tela, componente, coluna, coletor).
2. Diga de onde vêm os dados (tabela, fonte) e o que usar quando não houver Supabase (dados de exemplo).
3. Cite componentes e funções que já existem e devem ser usados.

## Pronto quando
O que precisa funcionar (com dados reais e de exemplo), em 360/768/1280, claro e escuro. Build, lint e testes passam. README do seu módulo em `.agents/architecture/` atualizado. Commit na sua branch.
```

## Regras

- **Pastas do dono**: diga exatamente quais pastas a tarefa pode mexer e confira que nenhuma outra tarefa em paralelo tem a mesma pasta. Se precisar de algo compartilhado (`src/components/ui/`, `src/types/`, banco), isso é da Integração: faça antes ou mande pedir no `PENDENCIAS.md`.
- Atualize a tabela "Pastas e donos" em `.agents/AGENT.md` se a tarefa cria pastas novas.
- Mudança de banco: a migration é da Integração e a Ana aplica; a tarefa usa dados de exemplo até lá.
- Escreva em português, frases curtas, sem jargão desnecessário.
