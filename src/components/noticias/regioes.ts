/**
 * Regiões das notícias (`noticias.regiao`): ordem, rótulos e leitura/escrita do filtro na URL (`?reg=brasil,eua`).
 * Os rótulos ficam aqui até a Integração levá-los para `src/types/rotulos.ts` (pedido no PENDENCIAS.md).
 */
import type { Noticia, RegiaoNoticia } from "../../types/banco";

export const REGIOES_NOTICIA: readonly RegiaoNoticia[] = ["brasil", "eua", "china", "europa", "mundo"];

export const ROTULO_REGIAO: Record<RegiaoNoticia, string> = {
  brasil: "Brasil",
  eua: "EUA",
  china: "China",
  europa: "Europa",
  mundo: "Mundo",
};

export function eRegiao(x: unknown): x is RegiaoNoticia {
  return typeof x === "string" && (REGIOES_NOTICIA as readonly string[]).includes(x);
}

/**
 * Regiões de uma notícia. As gravadas antes da rodada 2 vêm com `regiao = []` (ou sem a coluna):
 * eram todas de portais brasileiros, então contam como Brasil.
 */
export function regioesDa(n: Pick<Noticia, "regiao">): RegiaoNoticia[] {
  const r = (n.regiao ?? []).filter(eRegiao);
  return r.length > 0 ? r : ["brasil"];
}

/** Parâmetro da URL. */
export const PARAM_REGIAO = "reg";

/** "brasil,eua" → ["brasil", "eua"] (na ordem padrão, sem repetir, ignorando o que não é região). */
export function lerRegioes(valor: string | null | undefined): RegiaoNoticia[] {
  const pedidas = new Set((valor ?? "").split(",").map((x) => x.trim().toLowerCase()));
  return REGIOES_NOTICIA.filter((r) => pedidas.has(r));
}

/** ["eua", "brasil"] → "brasil,eua"; vazio → "". */
export function escreverRegioes(regioes: readonly RegiaoNoticia[]): string {
  return REGIOES_NOTICIA.filter((r) => regioes.includes(r)).join(",");
}

/** Liga ou desliga uma região na lista. */
export function alternarRegiao(regioes: readonly RegiaoNoticia[], r: RegiaoNoticia): RegiaoNoticia[] {
  return regioes.includes(r) ? regioes.filter((x) => x !== r) : REGIOES_NOTICIA.filter((x) => x === r || regioes.includes(x));
}
