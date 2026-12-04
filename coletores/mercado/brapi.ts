import { buscarJson, comRetry } from "../comum";
import { numeroOuNull, variacao, type CotacaoFonte } from "./tipos";

/**
 * Ids do banco → símbolo na brapi. Quem não está aqui usa o próprio id
 * (ações e ETFs: o ticker da B3 é o id).
 */
export const SIMBOLO_BRAPI: Record<string, string> = {
  IBOV: "^BVSP",
};

export const simboloBrapi = (id: string) => SIMBOLO_BRAPI[id] ?? id;

/** Trecho da resposta de `GET /api/quote/{tickers}` que usamos. */
export type RespostaBrapi = {
  results?: {
    symbol?: string;
    regularMarketPrice?: number | null;
    regularMarketChangePercent?: number | null;
    regularMarketPreviousClose?: number | null;
  }[];
};

/** A brapi às vezes devolve o símbolo com ".SA" (ex.: pediu IFIX, veio IFIX.SA). */
const normalizar = (s: string) => s.toUpperCase().replace(/\.SA$/, "");

/** Converte a resposta da brapi; ignora símbolos sem preço ou que não pedimos. */
export function mapearBrapi(resp: RespostaBrapi, ids: string[]): CotacaoFonte[] {
  const porSimbolo = new Map(ids.map((id) => [normalizar(simboloBrapi(id)), id]));
  const saida: CotacaoFonte[] = [];
  for (const r of resp.results ?? []) {
    if (!r.symbol) continue;
    const id = porSimbolo.get(normalizar(r.symbol));
    const preco = numeroOuNull(r.regularMarketPrice);
    if (!id || preco === null || preco <= 0) continue;
    const var_dia =
      numeroOuNull(r.regularMarketChangePercent) ?? variacao(preco, numeroOuNull(r.regularMarketPreviousClose));
    saida.push({ ativo_id: id, preco, var_dia });
  }
  return saida;
}

/** Busca vários tickers por requisição (em lotes), com retry. */
export async function buscarBrapi(ids: string[], token: string, porLote = 20): Promise<CotacaoFonte[]> {
  const saida: CotacaoFonte[] = [];
  for (let i = 0; i < ids.length; i += porLote) {
    const lote = ids.slice(i, i + porLote);
    const simbolos = lote.map((id) => encodeURIComponent(simboloBrapi(id))).join(",");
    const url = `https://brapi.dev/api/quote/${simbolos}`;
    const resp = await comRetry(
      () => buscarJson<RespostaBrapi>(url, { headers: { Authorization: `Bearer ${token}` } }),
      { origem: "mercado/brapi" },
    );
    saida.push(...mapearBrapi(resp, lote));
  }
  return saida;
}
