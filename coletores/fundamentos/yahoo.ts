/**
 * Histórico diário da B3 pelo Yahoo Finance (`/v8/finance/chart`), grátis e com 5 anos:
 * a brapi grátis só dá 3 meses e só de 4 ações. Usado para `historico_diario`,
 * a volatilidade e a liquidez média das ações, ETFs e índices da B3.
 *
 * O mapa de símbolos copia a ideia de `coletores/mercado/yahoo.ts` (pasta de outra tarefa).
 */
import { buscarJson, comRetry } from "../comum";
import type { PontoPreco } from "./calculos";

const ORIGEM = "fundamentos";
const CABECALHOS = { "User-Agent": "Mozilla/5.0 (compatible; bullio-coletor)" };

/** Índices da B3 → símbolo no Yahoo. Ações e ETFs: "TICKER.SA". */
const INDICES: Record<string, string> = {
  IBOV: "^BVSP",
  IFIX: "IFIX.SA",
  SMLL: "SMLL.SA",
  IBXL: "^IBX50",
};

export const simboloYahooB3 = (id: string) => INDICES[id] ?? `${id}.SA`;

/** Trecho da resposta do chart que usamos. */
export type RespostaChart = {
  chart?: {
    result?:
      | {
          timestamp?: number[] | null;
          indicators?: { quote?: { close?: (number | null)[] | null; volume?: (number | null)[] | null }[] | null } | null;
        }[]
      | null;
  } | null;
};

/**
 * Pontos diários (data em segundos, fechamento, volume). O `close` do Yahoo já vem
 * ajustado por desdobramentos e grupamentos (não por proventos).
 */
export function converterChart(resp: RespostaChart): PontoPreco[] {
  const r = resp.chart?.result?.[0];
  const ts = r?.timestamp ?? [];
  const q = r?.indicators?.quote?.[0];
  const saida: PontoPreco[] = [];
  ts.forEach((date, i) => {
    const close = q?.close?.[i];
    if (typeof close !== "number" || !Number.isFinite(close) || close <= 0) return;
    const volume = q?.volume?.[i];
    saida.push({ date, close, volume: typeof volume === "number" ? volume : null });
  });
  return saida;
}

/** `range`: "5d", "1mo", "3mo", "1y" ou "5y". */
export async function buscarHistoricoYahoo(id: string, range: string): Promise<PontoPreco[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(simboloYahooB3(id))}?range=${range}&interval=1d`;
  const resp = await comRetry(() => buscarJson<RespostaChart>(url, { headers: CABECALHOS, tempoLimiteMs: 30_000 }), {
    origem: ORIGEM,
  });
  return converterChart(resp);
}
