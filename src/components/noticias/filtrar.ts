import type { NivelImpacto, Noticia, RegiaoNoticia } from "@/types";
import { rotuloTema } from "@/types/rotulos";
import { ROTULO_REGIAO, regioesDa } from "./regioes";
import { nomesDasFontes } from "./temas";

export type Filtros = {
  busca: string;
  impacto: NivelImpacto | "todos";
  tema: string | "todos";
  /** Regiões escolhidas (vale qualquer uma delas); vazio = todas. */
  regioes: readonly RegiaoNoticia[];
};

export const FILTROS_INICIAIS: Filtros = { busca: "", impacto: "todos", tema: "todos", regioes: [] };

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Aplica busca (título, título original, fontes, tema, região e ativos; sem acento, sem caixa;
 * todas as palavras precisam aparecer), filtro por impacto, por tema e por região.
 */
export function filtrarNoticias(noticias: readonly Noticia[], { busca, impacto, tema, regioes }: Filtros): Noticia[] {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean);
  return noticias.filter((n) => {
    if (impacto !== "todos" && n.impacto !== impacto) return false;
    if (tema !== "todos" && n.tema !== tema) return false;
    const daNoticia = regioesDa(n);
    if (regioes.length > 0 && !daNoticia.some((r) => regioes.includes(r))) return false;
    if (termos.length === 0) return true;
    const texto = normalizar(
      [
        n.titulo,
        n.titulo_original ?? "",
        nomesDasFontes(n),
        rotuloTema(n.tema) ?? "",
        ...daNoticia.map((r) => ROTULO_REGIAO[r]),
        ...(n.ativos ?? []),
      ].join(" "),
    );
    return termos.every((t) => texto.includes(t));
  });
}

/** Notícias que citam o ativo (ex.: "BTC" na página da cripto). */
export function citamAtivo(noticias: readonly Noticia[], ativo: string): Noticia[] {
  const id = ativo.toUpperCase();
  return noticias.filter((n) => (n.ativos ?? []).includes(id));
}
