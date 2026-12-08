import { ativosExemplo } from "@/dados-exemplo";
import type { TipoAtivo } from "@/types";

const TIPO = new Map<string, TipoAtivo>(ativosExemplo.map((a) => [a.id, a.tipo]));

/**
 * Página de um ativo citado na notícia: ação → `/acao/PETR4`, cripto → `/cripto/BTC`,
 * o resto (índices, moedas, commodities, ETFs) → Panorama. Ativo fora da lista do seed
 * (adicionado pelo usuário) com cara de ticker da B3 vai para a página da ação.
 */
export function linkDoAtivo(id: string, tipo: TipoAtivo | undefined = TIPO.get(id)): string {
  const t = tipo ?? (/^[A-Z]{4}\d{1,2}$/.test(id) ? "acao" : undefined);
  if (t === "acao" || t === "fii") return `/acao/${encodeURIComponent(id)}`;
  if (t === "cripto") return `/cripto/${encodeURIComponent(id)}`;
  return "/";
}

/** Link de exemplo (`*.invalid`) não vai para lugar nenhum: fica sem link. */
export function linkReal(url: string): boolean {
  try {
    return !new URL(url).hostname.endsWith(".invalid");
  } catch {
    return false;
  }
}
