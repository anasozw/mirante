import type { NivelImpacto, Noticia } from "@/types";
import { rotuloTema } from "@/types/rotulos";
import { nomesDasFontes } from "./temas";

export type Filtros = {
  busca: string;
  impacto: NivelImpacto | "todos";
  tema: string | "todos";
};

export const FILTROS_INICIAIS: Filtros = { busca: "", impacto: "todos", tema: "todos" };

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Aplica busca (título, fonte, tema e ativos; sem acento, sem caixa; todas as palavras
 * precisam aparecer), filtro por impacto e por tema.
 */
export function filtrarNoticias(noticias: readonly Noticia[], { busca, impacto, tema }: Filtros): Noticia[] {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  return noticias.filter((n) => {
    if (impacto !== "todos" && n.impacto !== impacto) return false;
    if (tema !== "todos" && n.tema !== tema) return false;
    if (termos.length === 0) return true;
    const texto = normalizar([n.titulo, nomesDasFontes(n), rotuloTema(n.tema) ?? "", ...(n.ativos ?? [])].join(" "));
    return termos.every((t) => texto.includes(t));
  });
}
