import type { Database } from "../../src/types/banco";

type CotacaoInsert = Database["public"]["Tables"]["cotacoes"]["Insert"];

/** Colunas que o coletor grava em `cotacoes`. */
export type LinhaCotacao = Required<
  Pick<
    CotacaoInsert,
    "ativo_id" | "preco" | "var_dia" | "var_7d" | "valor_mercado" | "var_1h" | "var_30d" | "var_1a" | "volume_24h"
  >
>;

// ---------------------------------------------------------------- CoinGecko

export const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

/** Quantas moedas o coletor acompanha (top N por valor de mercado). */
export const TOP_N = 100;

/** Variações pedidas a `/coins/markets`. */
export const VARIACOES = "1h,24h,7d,30d,1y";

/** Item de `/coins/markets` (só os campos usados). */
export type MercadoCoinGecko = {
  id: string;
  symbol?: string;
  name?: string;
  image?: string | null;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank?: number | null;
  fully_diluted_valuation?: number | null;
  total_volume?: number | null;
  circulating_supply?: number | null;
  total_supply?: number | null;
  max_supply?: number | null;
  ath?: number | null;
  ath_date?: string | null;
  atl?: number | null;
  atl_date?: string | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
  price_change_percentage_1y_in_currency?: number | null;
};

/** Resposta de `/global` (só o que é usado). */
export type GlobalCoinGecko = {
  data: {
    market_cap_percentage: Record<string, number>;
    total_market_cap?: Record<string, number>;
    total_volume?: Record<string, number>;
    market_cap_change_percentage_24h_usd?: number | null;
  };
};

const paramsMercados = (extra: Record<string, string>) =>
  new URLSearchParams({
    vs_currency: "usd",
    price_change_percentage: VARIACOES,
    precision: "full",
    ...extra,
  });

/** Top N por valor de mercado, uma chamada só. */
export function urlTop(n = TOP_N): string {
  const p = paramsMercados({ order: "market_cap_desc", per_page: String(n), page: "1" });
  return `${COINGECKO_BASE}/coins/markets?${p.toString()}`;
}

/** Mercados de moedas escolhidas (as da lista fixa que saíram do top N). */
export function urlMercados(idsCoinGecko: readonly string[]): string {
  const p = paramsMercados({ ids: [...idsCoinGecko].sort().join(","), per_page: "250" });
  return `${COINGECKO_BASE}/coins/markets?${p.toString()}`;
}

export const urlGlobal = () => `${COINGECKO_BASE}/global`;

/** Cabeçalhos da CoinGecko; com chave "demo" (opcional) o limite é maior. */
export function cabecalhosCoinGecko(chave: string | undefined): Record<string, string> {
  const h: Record<string, string> = { accept: "application/json" };
  if (chave) h["x-cg-demo-api-key"] = chave;
  return h;
}

export const numeroOuNulo = (v: number | null | undefined): number | null =>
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
      var_1h: numeroOuNulo(m.price_change_percentage_1h_in_currency),
      var_30d: numeroOuNulo(m.price_change_percentage_30d_in_currency),
      var_1a: numeroOuNulo(m.price_change_percentage_1y_in_currency),
      volume_24h: numeroOuNulo(m.total_volume),
    });
  }
  return linhas;
}

const CAMPOS: readonly (keyof LinhaCotacao)[] = [
  "preco",
  "var_dia",
  "var_7d",
  "valor_mercado",
  "var_1h",
  "var_30d",
  "var_1a",
  "volume_24h",
];

/** Normaliza o que veio do banco (numeric pode vir como texto; coluna ausente vira null). */
export function linhaDoBanco(l: { ativo_id: string } & Partial<Record<keyof LinhaCotacao, unknown>>): LinhaCotacao {
  const n = (x: unknown) => (x === null || x === undefined || x === "" ? null : Number(x));
  return {
    ativo_id: l.ativo_id,
    preco: Number(l.preco),
    var_dia: n(l.var_dia),
    var_7d: n(l.var_7d),
    valor_mercado: n(l.valor_mercado),
    var_1h: n(l.var_1h),
    var_30d: n(l.var_30d),
    var_1a: n(l.var_1a),
    volume_24h: n(l.volume_24h),
  };
}

const mesma = (a: LinhaCotacao, b: LinhaCotacao) => CAMPOS.every((c) => a[c] === b[c]);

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

/** Chaves de `indicadores` que o coletor cripto grava. */
export type ChaveIndicadorCripto =
  | "valor_mercado_total"
  | "var_valor_mercado_total"
  | "dominancia_btc"
  | "dominancia_eth"
  | "volume_total_24h"
  | "medo_ganancia"
  | "btc_taxa_satvb"
  | "btc_halving_dias";

export type IndicadorLido = { chave: ChaveIndicadorCripto; valor: number; rotulo: string };

/** Indicadores do mercado cripto todo, de `/global`. Os que faltarem na resposta ficam de fora. */
export function indicadoresGlobais(global: GlobalCoinGecko): IndicadorLido[] {
  const d = global.data;
  const lista: [ChaveIndicadorCripto, number | null, string][] = [
    ["valor_mercado_total", numeroOuNulo(d?.total_market_cap?.usd), "Valor de mercado total (US$)"],
    ["var_valor_mercado_total", numeroOuNulo(d?.market_cap_change_percentage_24h_usd), "Variação do valor de mercado total em 24 h (%)"],
    ["dominancia_btc", numeroOuNulo(d?.market_cap_percentage?.btc), "Dominância do Bitcoin (%)"],
    ["dominancia_eth", numeroOuNulo(d?.market_cap_percentage?.eth), "Dominância do Ethereum (%)"],
    ["volume_total_24h", numeroOuNulo(d?.total_volume?.usd), "Volume total em 24 h (US$)"],
  ];
  return lista.filter((x): x is [ChaveIndicadorCripto, number, string] => x[1] !== null).map(([chave, valor, rotulo]) => ({ chave, valor, rotulo }));
}

// ---------------------------------------------------------------- Histórico

export const INTERVALO_HISTORICO_MS = 5 * 60_000;

/** Início da janela de 5 min em que `agora` cai (ISO). Um ponto por janela. */
export function tsHistorico(agora: Date): string {
  const ms = Math.floor(agora.getTime() / INTERVALO_HISTORICO_MS) * INTERVALO_HISTORICO_MS;
  return new Date(ms).toISOString();
}

/** Dia (UTC, "AAAA-MM-DD") de um instante. */
export function diaUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------- Medo e ganância

export const urlMedoGanancia = (dias = 1) => `https://api.alternative.me/fng/?limit=${dias}`;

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

const valorMedo = (texto: string): number | null => {
  const v = Number(texto);
  return Number.isFinite(v) && v >= 0 && v <= 100 ? v : null;
};

/** Valor (0–100) e rótulo em português, ou `null` se a resposta vier vazia/estranha. */
export function lerMedoGanancia(resp: RespostaMedoGanancia): { valor: number; rotulo: RotuloMedo } | null {
  const item = resp.data?.[0];
  if (!item) return null;
  const valor = valorMedo(item.value);
  if (valor === null) return null;
  return { valor, rotulo: rotuloMedoGanancia(item.value_classification ?? "", valor) };
}

/** Um ponto por dia (UTC) para `indicadores_historico`; itens inválidos ficam de fora. */
export function medoGananciaPorDia(resp: RespostaMedoGanancia): { data: string; valor: number }[] {
  const porDia = new Map<string, number>();
  for (const item of resp.data ?? []) {
    const valor = valorMedo(item.value);
    const ts = Number(item.timestamp);
    if (valor === null || !Number.isFinite(ts) || ts <= 0) continue;
    const data = diaUtc(ts * 1000);
    if (!porDia.has(data)) porDia.set(data, valor); // a resposta vem do mais novo ao mais velho
  }
  return [...porDia].map(([data, valor]) => ({ data, valor })).sort((a, b) => a.data.localeCompare(b.data));
}
