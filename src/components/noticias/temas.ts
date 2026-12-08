/**
 * Os temas das notícias agora ficam em `src/types/` (`TemaNoticia` em `banco.ts`,
 * `TEMAS_NOTICIA`, `ROTULO_TEMA`, `eTema` e `rotuloTema` em `rotulos.ts`).
 * Este arquivo só reexporta, para quem importa de `@/components/noticias`.
 * Sem `@/` aqui: o coletor (`coletores/noticias/`) importa `SEPARADOR_FONTES` daqui.
 */

import type { Noticia } from "../../types/banco";

export type { TemaNoticia } from "../../types/banco";
export { ROTULO_TEMA, TEMAS_NOTICIA as TEMAS, eTema, rotuloTema } from "../../types/rotulos";

/** Separador dos nomes dos portais na tela, e em `fonte` nas notícias gravadas antes da coluna `outras_fontes`. */
export const SEPARADOR_FONTES = " · ";

/**
 * Portal principal e os outros que deram o mesmo fato ("InfoMoney · g1").
 * `outras_fontes` pode faltar antes da migration 0002.
 */
export function nomesDasFontes(n: Pick<Noticia, "fonte" | "outras_fontes">): string {
  return [n.fonte, ...(n.outras_fontes ?? []).map((o) => o.fonte)].join(SEPARADOR_FONTES);
}
