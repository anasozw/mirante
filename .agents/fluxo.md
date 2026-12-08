# Fluxo de trabalho do Bullio

Toda feature nova passa por 5 passos. Cada passo tem dono e modelo.

| # | Passo | Quem | Modelo | Sai |
|---|---|---|---|---|
| 1 | Pré-planejamento | **Ana, sem IA** | — | `plans/<feature>/pre-plano.md` |
| 2 | Planejamento | Ana + IA (loop de perguntas) | Opus, esforço alto | `plans/<feature>/plan.md` |
| 3 | Etapas | IA | Opus, esforço alto | `plans/<feature>/tasks.md` |
| 4 | Implementar + validar | IA implementa, **Ana revisa e testa** | Sonnet, esforço médio (alto em banco, login, pagamento) | uma etapa aprovada por vez |
| 5 | Revisão final | **Sessão nova** de IA, que não escreveu o código | Opus, esforço alto | tabela da skill `revisar-branch` |

**Por quê:** o modelo caro decide (é no plano que o resultado se define); o modelo barato só segue um mapa já pronto. Quanto mais completo o plano, mais barato e certo fica o caminho.

## 1. Pré-planejamento (Ana, sem IA)
Copie `plans/_modelo/pre-plano.md` para `plans/<feature>/pre-plano.md` e preencha. Foco no **quê** precisa acontecer, não no **como** vai ser codado.

## 2. Planejamento — skill `planejar-feature`
A IA lê o pré-plano, o `AGENT.md` e os READMEs dos módulos tocados, e **faz perguntas em rodadas** até não sobrar dúvida. Só então escreve `plan.md`. Nada de código nesse passo.

## 3. Etapas
No fim do `planejar-feature`, o plano vira `tasks.md`: etapas pequenas, cada uma com **"Como a Ana valida"** (o que abrir, o que clicar, o que deve aparecer). Ordem típica: banco e migrations → coletor/regras de negócio → telas → permissões e ajustes.

## 4. Implementar + validar — skill `implementar-etapa`
Uma etapa por vez: a IA implementa **só** a próxima etapa, para e mostra o que mudou e como testar. A Ana lê o diff, testa no `localhost` e responde "aprovada" ou o que corrigir. Só então a próxima.

## 5. Revisão final
Abra uma **sessão nova** (outro worktree ou `claude` limpo), com Opus, e rode `/revisar-branch <branch>`. Um olhar que não viu o código ser escrito pega o que quem escreveu deixa passar.

## Agentes paralelos
Use só quando as etapas forem de pastas diferentes e independentes. No plano Pro, no máximo 2 ou 3 ao mesmo tempo: paralelo é mais rápido, mas gasta mais limite.
