import { buscarJson, comRetry } from "../comum";
import type { NovaLinha } from "../../src/types/banco";
import { variacao, type CotacaoFonte } from "./tipos";

/**
 * Ids do banco → código da série no SGS do Banco Central.
 * Hoje nenhum ativo do seed usa `fonte = 'bcb'`; isto fica pronto para,
 * por exemplo, trocar o câmbio pela PTAX.
 */
export const SERIE_BCB: Record<string, number> = {
  USDBRL: 1, // dólar, venda (PTAX)
  EURBRL: 21619, // euro, venda
  GBPBRL: 21623, // libra, venda
};

/** Selic meta (% a.a.). */
export const SERIE_SELIC = 432;

/** Resposta do SGS: `[{ "data": "03/12/2026", "valor": "5.6065" }]`. */
export type RespostaSgs = { data?: string; valor?: string }[];

/** Valores válidos da série, do mais antigo ao mais novo. */
export function valoresSgs(resp: RespostaSgs): number[] {
  return resp
    .map((p) => Number(p.valor))
    .filter((n) => Number.isFinite(n));
}

/** Converte a resposta do SGS (últimos 2 pontos) numa cotação, com variação contra o ponto anterior. */
export function mapearSgs(resp: RespostaSgs, id: string): CotacaoFonte | null {
  const valores = valoresSgs(resp);
  const preco = valores.at(-1);
  if (preco === undefined || preco <= 0) return null;
  const anterior = valores.length > 1 ? valores[valores.length - 2] : null;
  return { ativo_id: id, preco, var_dia: variacao(preco, anterior) };
}

/** Converte a resposta da série da Selic numa linha de `indicadores`. */
export function mapearSelic(resp: RespostaSgs): NovaLinha<"indicadores"> | null {
  const valor = valoresSgs(resp).at(-1);
  if (valor === undefined) return null;
  return { chave: "selic", valor, rotulo: "Selic meta (% a.a.)", atualizado_em: new Date().toISOString() };
}

const urlSgs = (serie: number, ultimos: number) =>
  `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/${ultimos}?formato=json`;

export async function buscarBcb(ids: string[]): Promise<CotacaoFonte[]> {
  const saida: CotacaoFonte[] = [];
  for (const id of ids) {
    const serie = SERIE_BCB[id];
    if (serie === undefined) throw new Error(`sem série do SGS para ${id}; adicione em SERIE_BCB`);
    const resp = await comRetry(() => buscarJson<RespostaSgs>(urlSgs(serie, 2)), { origem: "mercado/bcb" });
    const c = mapearSgs(resp, id);
    if (c) saida.push(c);
  }
  return saida;
}

export async function buscarSelic(): Promise<NovaLinha<"indicadores"> | null> {
  const resp = await comRetry(() => buscarJson<RespostaSgs>(urlSgs(SERIE_SELIC, 1)), { origem: "mercado/bcb" });
  return mapearSelic(resp);
}
