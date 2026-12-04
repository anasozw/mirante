/**
 * Temas das notícias (coluna `noticias.tema`).
 * Este arquivo não importa nada com `@/`: o coletor (`coletores/noticias/`) também o usa.
 */

export const TEMAS = ["juros", "cambio", "commodities", "empresas", "cripto", "politica"] as const;

export type TemaNoticia = (typeof TEMAS)[number];

export const ROTULO_TEMA: Record<TemaNoticia, string> = {
  juros: "Juros",
  cambio: "Câmbio",
  commodities: "Commodities",
  empresas: "Empresas",
  cripto: "Cripto",
  politica: "Política econômica",
};

export function eTema(x: unknown): x is TemaNoticia {
  return typeof x === "string" && (TEMAS as readonly string[]).includes(x);
}

/** Rótulo de um tema vindo do banco (texto livre): conhecido → rótulo; senão, o próprio texto. */
export function rotuloTema(tema: string | null | undefined): string | null {
  if (!tema) return null;
  return eTema(tema) ? ROTULO_TEMA[tema] : tema;
}

/** Separador das fontes quando a mesma notícia veio de vários portais (ver `coletores/noticias/agrupar.ts`). */
export const SEPARADOR_FONTES = " · ";
