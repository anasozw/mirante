/**
 * Os temas das notícias agora ficam em `src/types/` (`TemaNoticia` em `banco.ts`,
 * `TEMAS_NOTICIA`, `ROTULO_TEMA`, `eTema` e `rotuloTema` em `rotulos.ts`).
 * Este arquivo só reexporta, para quem importa de `@/components/noticias`.
 * Sem `@/` aqui: o coletor (`coletores/noticias/`) importa `SEPARADOR_FONTES` daqui.
 */

export type { TemaNoticia } from "../../types/banco";
export { ROTULO_TEMA, TEMAS_NOTICIA as TEMAS, eTema, rotuloTema } from "../../types/rotulos";

/** Separador das fontes quando a mesma notícia veio de vários portais (ver `coletores/noticias/agrupar.ts`). */
export const SEPARADOR_FONTES = " · ";
