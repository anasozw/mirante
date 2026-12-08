---
name: planejar-feature
description: Transforma o pré-plano da Ana em plan.md e tasks.md, fazendo perguntas até não sobrar dúvida. Use quando pedirem para planejar uma feature, revisar um pré-plano ou montar as etapas de uma feature nova.
---

# Planejar feature

Entrada: o nome da feature (pasta `.agents/plans/<feature>/`). Se não existir `pre-plano.md`, peça para a Ana copiar `.agents/plans/_modelo/pre-plano.md` e preencher **antes** — não escreva o pré-plano por ela.

**Não escreva código nem mexa fora de `.agents/plans/<feature>/` nesta skill.**

## 1. Ler
- `pre-plano.md` da feature.
- `.agents/AGENT.md`, `.agents/fluxo.md`, `.agents/architecture/README.md` e o README de cada módulo que a feature toca.
- O código e as tabelas que a feature vai mudar (só ler), para saber o que já existe.

## 2. Loop de perguntas
Faça perguntas em **rodadas de no máximo 5**, numeradas, uma ideia por pergunta, em linguagem simples. Para cada uma, diga por que importa e, quando houver, proponha uma resposta padrão ("se você não tiver preferência, eu faria X").
Procure, nesta ordem:
1. Regras que faltam ou se contradizem (casos de borda: falha, repetição, prazo, cancelamento, dado faltando).
2. Permissões não definidas (quem vê, quem faz, o que acontece com quem não pode).
3. Estados das telas (vazio, carregando, erro, sucesso, celular).
4. Dependências externas (APIs, planos pagos, chaves, limites) e o que fazer quando falham.
5. Impacto no que já existe (tabelas, telas, coletores, regras de `.agents/standards/`).

Depois de cada resposta, registre a decisão e mostre o contador: **"Dúvidas abertas: N"**. Repita até **0**. Não decida sozinha uma regra de negócio: pergunte.

## 3. `plan.md`
Escreva `.agents/plans/<feature>/plan.md` com:
- Objetivo (1 parágrafo)
- Regras de negócio (lista numerada, cada uma testável)
- Permissões (tabela)
- Telas e pontos de cada tela
- Banco: tabelas/colunas novas (SQL da migration) e quem lê/escreve
- Arquivos e pastas que vão mudar
- **Decisões** (cada pergunta do loop e a resposta da Ana)
- Fora do escopo
- Riscos e pendências externas

## 4. `tasks.md`
Divida o plano em **etapas pequenas** (de 3 a 8), cada uma testável sozinha, na ordem: banco → regras/coletor/API → telas → permissões e ajustes. Formato:

```
## [ ] Etapa N — título
**Faz:** o que muda, em 2 a 4 linhas.
**Arquivos:** caminhos.
**Como a Ana valida:** passos concretos (o que rodar, que tela abrir, o que clicar, o que deve aparecer).
**Pronto quando:** critério objetivo (inclui testes que passam).
```

## 5. Fechar
Mostre o resumo do plano e a lista de etapas e peça a aprovação da Ana. Commit só dos arquivos de `.agents/plans/<feature>/`, com a mensagem "Plano: <feature>".
