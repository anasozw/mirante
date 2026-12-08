---
name: implementar-etapa
description: Implementa só a próxima etapa pendente do tasks.md de uma feature do Bullio e para para a Ana revisar e testar. Use quando pedirem para implementar, continuar ou fazer a próxima etapa de uma feature planejada.
---

# Implementar etapa

Entrada: o nome da feature (`.agents/plans/<feature>/`). Recomendado rodar com Sonnet.

1. Leia `plan.md` e `tasks.md` da feature, `.agents/AGENT.md` e os READMEs/standards que ele manda ler para os arquivos da etapa.
2. Pegue a **primeira etapa com `[ ]`**. Se a anterior não estiver marcada `[x]`, pare e pergunte.
3. Implemente **só essa etapa**, seguindo o plano. Se o plano não responder algo, **pare e pergunte** em vez de decidir — e anote a resposta em "Decisões" no `plan.md`.
4. Rode testes, lint e build. Se for tela e houver o MCP `navegador`, abra a tela e confira; se houver `navegador-iphone`, confira também no iPhone emulado.
5. **Pare** e responda:
   - **O que mudou:** arquivos e, em 1 linha cada, o quê.
   - **Onde olhar no código:** os 2 ou 3 trechos mais importantes para a Ana ler.
   - **Como testar:** os passos de "Como a Ana valida" da etapa.
6. Espere a Ana. Com "aprovada": marque `[x]` no `tasks.md` e faça commit "Etapa N: <título>". Com correções: corrija e volte ao passo 4.

Nunca comece a etapa seguinte sem a aprovação da anterior.
