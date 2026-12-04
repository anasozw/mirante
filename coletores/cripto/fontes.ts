import type { Database } from "../../src/types/banco";

type CotacaoInsert = Database["public"]["Tables"]["cotacoes"]["Insert"];

/** Linha que o coletor grava em `cotacoes`. */
export type LinhaCotacao = Required<Pick<CotacaoInsert, "ativo_id" | "preco" | "var_dia" | "var_7d" | "valor_mercado">>;

// ---------------------------------------------------------------- CoinGecko

export const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

/** Item de `/coins/markets` (só os campos usados). */
export type MercadoCoinGecko = {
  id: string;
  current_price: number | null;
  market_cap: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
};

/** Resposta de `/global` (só o que é usado). */
export type GlobalCoinGecko = {
  data: { market_cap_percentage: Record<string, number> };
};

/** URL de mercados: uma chamada só para todas as moedas, em US$, com 24 h e 7 d. */
export function urlMercados(idsCoinGecko: readonly string[]): string {
  const p = new URLSearchParams({
    vs_currency: "usd",
    ids: [...idsCoinGecko].sort().join(","),
    price_change_percentage: "24h,7d",
    per_page: "250",
    precision: "full",
  });
  return `${COINGECKO_BASE}/coins/markets?${p.toString()}`;
}

export const urlGlobal = () => `${COINGECKO_BASE}/global`;

/** Cabeçalhos da CoinGecko; com chave "demo" (opcional) o limite é maior. */
export function cabecalhosCoinGecko(chave: string | undefined): Record<string, string> {
  const h: Record<string, string> = { accept: "application/json" };
  if (chave) h["x-cg-demo-api-key"] = chave;
  return h;
}

const numeroOuNulo = (v: number | null | undefined): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/**
 * Converte a resposta de mercados em linhas de `cotacoes`.
 * `porCoinGecko`: id da CoinGecko → id do Bullio. Moedas sem preço ou fora do mapa ficam de fora.
 */
export function paraCotacoes(mercados: readonly MercadoCoinGecko[], porCoinGecko: ReadonlyMap<string, string>): LinhaCotacao[] {
  const linhas: LinhaCotacao[] = [];
  for (const m of mercados) {
    const ativo_id = porCoinGecko.get(m.id);
    const preco = numeroOuNulo(m.current_price);
    if (!ativo_id || preco === null) continue;
    linhas.push({
      ativo_id,
      preco,
      var_dia: numeroOuNulo(m.price_change_percentage_24h_in_currency ?? m.price_change_percentage_24h),
      var_7d: numeroOuNulo(m.price_change_percentage_7d_in_currency),
      valor_mercado: numeroOuNulo(m.market_cap),
    });
  }
  return linhas;
}

const mesma = (a: LinhaCotacao, b: LinhaCotacao) =>
  a.preco === b.preco && a.var_dia === b.var_dia && a.var_7d === b.var_7d && a.valor_mercado === b.valor_mercado;

/** Só as linhas que mudaram desde a última gravação (`anteriores`: ativo_id → linha). */
export function soMudancas(linhas: readonly LinhaCotacao[], anteriores: ReadonlyMap<string, LinhaCotacao>): LinhaCotacao[] {
  return linhas.filter((l) => {
    const antes = anteriores.get(l.ativo_id);
    return !antes || !mesma(antes, l);
  });
}

/** Dominância do BTC em % (ex.: 57,8), ou `null` se a resposta não trouxer. */
export function dominanciaBtc(global: GlobalCoinGecko): number | null {
  return numeroOuNulo(global.data?.market_cap_percentage?.btc);
}

// ---------------------------------------------------------------- Histórico

export const INTERVALO_HISTORICO_MS = 5 * 60_000;

/** Início da janela de 5 min em que `agora` cai (ISO). Um ponto por janela. */
export function tsHistorico(agora: Date): string {
  const ms = Math.floor(agora.getTime() / INTERVALO_HISTORICO_MS) * INTERVALO_HISTORICO_MS;
  return new Date(ms).toISOString();
}

// ---------------------------------------------------------------- Medo e ganância

export const URL_MEDO_GANANCIA = "https://api.alternative.me/fng/?limit=1";

export type RespostaMedoGanancia = {
  data: { value: string; value_classification: string; timestamp: string }[];
};

export type RotuloMedo = "Medo extremo" | "Medo" | "Neutro" | "Ganância" | "Ganância extrema";

const TRADUCAO: Record<string, RotuloMedo> = {
  "extreme fear": "Medo extremo",
  fear: "Medo",
  neutral: "Neutro",
  greed: "Ganância",
  "extreme greed": "Ganância extrema",
};

/** Rótulo pela faixa do alternative.me: 0–24, 25–44, 45–55, 56–75, 76–100. */
export function rotuloPorValor(valor: number): RotuloMedo {
  if (valor < 25) return "Medo extremo";
  if (valor < 45) return "Medo";
  if (valor <= 55) return "Neutro";
  if (valor <= 75) return "Ganância";
  return "Ganância extrema";
}

/** Traduz a classificação da fonte; se vier algo desconhecido, usa a faixa do valor. */
export function rotuloMedoGanancia(classificacao: string, valor: number): RotuloMedo {
  return TRADUCAO[classificacao.trim().toLowerCase()] ?? rotuloPorValor(valor);
}

/** Valor (0–100) e rótulo em português, ou `null` se a resposta vier vazia/estranha. */
export function lerMedoGanancia(resp: RespostaMedoGanancia): { valor: number; rotulo: RotuloMedo } | null {
  const item = resp.data?.[0];
  if (!item) return null;
  const valor = Number(item.value);
  if (!Number.isFinite(valor) || valor < 0 || valor > 100) return null;
  return { valor, rotulo: rotuloMedoGanancia(item.value_classification ?? "", valor) };
}
