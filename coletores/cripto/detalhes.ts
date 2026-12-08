/**
 * `cripto_detalhes` (uma vez por dia, top 20) e `historico_diario` (fechamento por dia, top 20).
 * Funções puras; quem busca e grava é o `index.ts`.
 */
import type { Database } from "../../src/types/banco";
import { COINGECKO_BASE, diaUtc, numeroOuNulo, type MercadoCoinGecko } from "./fontes";
import { descricaoEmPortugues } from "./descricoes";

type DetalhesInsert = Database["public"]["Tables"]["cripto_detalhes"]["Insert"];
type DiarioInsert = Database["public"]["Tables"]["historico_diario"]["Insert"];

/** Quantas moedas (do topo) ganham detalhes e histórico diário. */
export const TOP_DETALHES = 20;

/** Resposta de `/coins/{id}` (só o que é usado). */
export type MoedaCoinGecko = {
  id: string;
  links?: { homepage?: (string | null)[] };
  description?: { en?: string };
};

/** `/coins/{id}` sem os pedaços pesados (tickers, comunidade, desenvolvedores). */
export function urlMoeda(idCoinGecko: string): string {
  const p = new URLSearchParams({
    localization: "false",
    tickers: "false",
    market_data: "false",
    community_data: "false",
    developer_data: "false",
    sparkline: "false",
  });
  return `${COINGECKO_BASE}/coins/${encodeURIComponent(idCoinGecko)}?${p.toString()}`;
}

/** Primeiro site oficial que seja http(s), ou `null`. */
export function siteOficial(moeda: MoedaCoinGecko | null): string | null {
  for (const s of moeda?.links?.homepage ?? []) {
    if (!s) continue;
    try {
      const u = new URL(s.trim());
      if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    } catch {
      // ignora
    }
  }
  return null;
}

const soData = (iso: string | null | undefined): string | null =>
  iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : null;

/**
 * Linha de `cripto_detalhes`: oferta, FDV, máxima e mínima vêm de `/coins/markets` (já buscado
 * a cada minuto); o site vem de `/coins/{id}`. A descrição é a escrita à mão em `descricoes.ts`
 * (sem API de tradução, o texto em inglês da CoinGecko não é gravado).
 */
export function paraDetalhes(
  ativoId: string,
  mercado: MercadoCoinGecko,
  moeda: MoedaCoinGecko | null,
  agora: Date,
): DetalhesInsert {
  return {
    ativo_id: ativoId,
    circulante: numeroOuNulo(mercado.circulating_supply),
    oferta_total: numeroOuNulo(mercado.total_supply),
    oferta_max: numeroOuNulo(mercado.max_supply),
    fdv: numeroOuNulo(mercado.fully_diluted_valuation),
    ath: numeroOuNulo(mercado.ath),
    ath_data: soData(mercado.ath_date),
    atl: numeroOuNulo(mercado.atl),
    atl_data: soData(mercado.atl_date),
    descricao: descricaoEmPortugues(mercado.id),
    site: siteOficial(moeda),
    atualizado_em: agora.toISOString(),
  };
}

// ---------------------------------------------------------------- histórico diário

/** Resposta de `/coins/{id}/market_chart` (só os preços). */
export type GraficoCoinGecko = { prices: [number, number][] };

/** Histórico diário de uma moeda. `dias`: número ou "max" (o plano grátis só aceita até 365). */
export function urlGraficoDiario(idCoinGecko: string, dias: number | "max"): string {
  const p = new URLSearchParams({ vs_currency: "usd", days: String(dias), interval: "daily" });
  return `${COINGECKO_BASE}/coins/${encodeURIComponent(idCoinGecko)}/market_chart?${p.toString()}`;
}

/**
 * Dia de fechamento de um ponto da CoinGecko. Os pontos diários são de 00:00 UTC, ou seja,
 * o fechamento do dia **anterior**; o último ponto (agora) é o dia de hoje, ainda aberto.
 */
export function diaDoFechamento(ms: number): string {
  return diaUtc(ms - 1);
}

/** Pontos do `market_chart` → linhas de `historico_diario` (um por dia; se repetir, fica o último). */
export function paraHistoricoDiario(ativoId: string, grafico: GraficoCoinGecko): DiarioInsert[] {
  const porDia = new Map<string, number>();
  for (const par of grafico.prices ?? []) {
    const [ts, preco] = par;
    if (!Number.isFinite(ts) || typeof preco !== "number" || !Number.isFinite(preco) || preco <= 0) continue;
    porDia.set(diaDoFechamento(ts), preco);
  }
  return [...porDia]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([data, fechamento]) => ({ ativo_id: ativoId, data, fechamento }));
}

/** Ponto do dia de hoje (UTC), regravado ao longo do dia: o último vira o fechamento. */
export function pontoDeHoje(ativoId: string, preco: number, agora: Date): DiarioInsert {
  return { ativo_id: ativoId, data: diaUtc(agora.getTime()), fechamento: preco };
}

// ---------------------------------------------------------------- rede Bitcoin (mempool.space)

export const URL_MEMPOOL_TAXAS = "https://mempool.space/api/v1/fees/recommended";
export const URL_MEMPOOL_ALTURA = "https://mempool.space/api/blocks/tip/height";

export type TaxasMempool = {
  fastestFee: number;
  halfHourFee: number;
  hourFee: number;
  economyFee?: number;
  minimumFee?: number;
};

/** Taxa recomendada em sat/vB: a de "meia hora" do mempool.space (confirma em ~3 blocos). */
export function taxaRecomendada(t: TaxasMempool): number | null {
  return numeroOuNulo(t?.halfHourFee);
}

export const BLOCOS_POR_HALVING = 210_000;
export const MINUTOS_POR_BLOCO = 10;

/** Altura do próximo halving (múltiplo de 210.000 acima da altura atual). */
export function proximoHalving(altura: number): number {
  return (Math.floor(altura / BLOCOS_POR_HALVING) + 1) * BLOCOS_POR_HALVING;
}

/** Dias estimados até o próximo halving, a 10 min por bloco (arredonda para cima). */
export function diasAteHalving(altura: number): number | null {
  if (!Number.isInteger(altura) || altura < 0) return null;
  const blocos = proximoHalving(altura) - altura;
  return Math.ceil((blocos * MINUTOS_POR_BLOCO) / (60 * 24));
}

/** A resposta de altura é texto ("979289"). */
export function lerAltura(texto: string): number | null {
  const t = texto.trim();
  if (!/^\d+$/.test(t)) return null;
  return Number(t);
}
