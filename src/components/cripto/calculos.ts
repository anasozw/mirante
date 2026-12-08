/**
 * Contas da tela Panorama cripto (funções puras, testadas em `calculos.test.ts`).
 */
import type { Cotacao, IndicadorHistorico } from "@/types/banco";
import type { CotacaoViva } from "@/hooks/useCotacoes";

/** As 5 maiores dos cartões grandes, nesta ordem (BTC e ETH numa linha; SOL, BNB e XRP na outra). */
export const CINCO_MAIORES = ["BTC", "ETH", "SOL", "BNB", "XRP"] as const;

export type Periodo = "1h" | "24h" | "7d" | "30d";
export const PERIODOS: readonly Periodo[] = ["1h", "24h", "7d", "30d"];

/** Variação (%) da cotação no período escolhido. */
export function variacaoNoPeriodo(cotacao: Cotacao | null | undefined, periodo: Periodo): number | null {
  if (!cotacao) return null;
  const v =
    periodo === "1h"
      ? cotacao.var_1h
      : periodo === "24h"
        ? cotacao.var_dia
        : periodo === "7d"
          ? cotacao.var_7d
          : cotacao.var_30d;
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/**
 * As `n` maiores por `rank`. Se nenhuma tem rank (coletor da rodada 2 ainda não rodou),
 * ordena por valor de mercado. Quem tem rank nulo (saiu do top 100) fica de fora.
 */
export function maioresPorRank(itens: readonly CotacaoViva[], n: number): CotacaoViva[] {
  const comRank = itens.filter((i) => i.ativo.rank !== null && i.ativo.rank !== undefined);
  if (comRank.length > 0) {
    return comRank
      .filter((i) => (i.ativo.rank ?? Infinity) <= n)
      .sort((a, b) => (a.ativo.rank ?? 0) - (b.ativo.rank ?? 0))
      .slice(0, n);
  }
  return [...itens]
    .sort((a, b) => (b.cotacao?.valor_mercado ?? -1) - (a.cotacao?.valor_mercado ?? -1))
    .slice(0, n);
}

export type ResumoMercado = {
  /** US$. */
  valorTotal: number | null;
  /** %, 24 h. */
  varTotal: number | null;
  /** % do valor total. */
  dominanciaBtc: number | null;
  dominanciaEth: number | null;
  /** US$. */
  volumeTotal: number | null;
  /** `true` quando algum número foi estimado a partir das cotações (faltam os indicadores do coletor). */
  estimado: boolean;
};

type Indicadores = Readonly<Record<string, { valor: number } | undefined>>;

/**
 * Números da faixa do topo. Usa os indicadores do coletor (`valor_mercado_total`,
 * `var_valor_mercado_total`, `dominancia_eth`, `volume_total_24h`); o que faltar é estimado:
 * valor total = valor do BTC ÷ dominância do BTC; variação = das moedas listadas, ponderada;
 * volume = soma das listadas, na mesma proporção do valor total.
 */
export function resumoMercado(itens: readonly CotacaoViva[], ind: Indicadores): ResumoMercado {
  const valor = (k: string) => {
    const v = ind[k]?.valor;
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  let estimado = false;
  const porId = new Map(itens.map((i) => [i.ativo.id, i.cotacao]));
  const mercadoBtc = porId.get("BTC")?.valor_mercado ?? null;
  const mercadoEth = porId.get("ETH")?.valor_mercado ?? null;
  const dominanciaBtc = valor("dominancia_btc");

  let valorTotal = valor("valor_mercado_total");
  if (valorTotal === null && mercadoBtc && dominanciaBtc) {
    valorTotal = mercadoBtc / (dominanciaBtc / 100);
    estimado = true;
  }

  let somaAgora = 0;
  let somaAntes = 0;
  let somaVolume = 0;
  for (const { cotacao: c } of itens) {
    if (!c?.valor_mercado) continue;
    somaAgora += c.valor_mercado;
    somaAntes += c.var_dia != null ? c.valor_mercado / (1 + c.var_dia / 100) : c.valor_mercado;
    somaVolume += c.volume_24h ?? 0;
  }

  let varTotal = valor("var_valor_mercado_total");
  if (varTotal === null && somaAntes > 0) {
    varTotal = (somaAgora / somaAntes - 1) * 100;
    estimado = true;
  }

  let dominanciaEth = valor("dominancia_eth");
  if (dominanciaEth === null && mercadoEth && valorTotal) {
    dominanciaEth = (mercadoEth / valorTotal) * 100;
    estimado = true;
  }

  let volumeTotal = valor("volume_total_24h");
  if (volumeTotal === null && somaVolume > 0 && valorTotal && somaAgora > 0) {
    volumeTotal = somaVolume * (valorTotal / somaAgora);
    estimado = true;
  }

  return { valorTotal, varTotal, dominanciaBtc, dominanciaEth, volumeTotal, estimado };
}

const DIA_MS = 86_400_000;

function diaAntes(data: string, dias: number): string {
  return new Date(Date.parse(`${data}T00:00:00Z`) - dias * DIA_MS).toISOString().slice(0, 10);
}

/**
 * Medo e ganância de ontem e de 7 dias atrás, contando a partir do dia mais novo da série
 * (`indicadores_historico`). Dia que falta: `null`.
 */
export function medoPassado(serie: readonly IndicadorHistorico[]): { ontem: number | null; semana: number | null } {
  if (serie.length === 0) return { ontem: null, semana: null };
  const porData = new Map(serie.map((p) => [p.data, Number(p.valor)]));
  const ultima = serie.reduce((m, p) => (p.data > m ? p.data : m), serie[0].data);
  return {
    ontem: porData.get(diaAntes(ultima, 1)) ?? null,
    semana: porData.get(diaAntes(ultima, 7)) ?? null,
  };
}

/** Distância (%) do preço até a máxima histórica: −12 = 12% abaixo. */
export function distanciaDaMaxima(preco: number | null | undefined, ath: number | null | undefined): number | null {
  if (!preco || !ath) return null;
  return (preco / ath - 1) * 100;
}

/** Data ("AAAA-MM-DD") estimada do halving: `dias` depois de `desde` (ISO). */
export function dataHalving(desde: string, dias: number): string | null {
  const t = Date.parse(desde);
  if (!Number.isFinite(t) || !Number.isFinite(dias)) return null;
  return new Date(t + Math.round(dias) * DIA_MS).toISOString().slice(0, 10);
}

/** Pontos do mini gráfico: a série termina no preço atual (se ele mudou desde o último ponto). */
export function comPrecoAtual(pontos: readonly number[], preco: number | null | undefined): number[] {
  if (preco == null || !Number.isFinite(preco)) return [...pontos];
  return pontos.at(-1) === preco ? [...pontos] : [...pontos, preco];
}

export type ChaveLista = "rank" | "moeda" | "preco" | "var_1h" | "var_dia" | "var_7d" | "var_30d" | "valor_mercado";

/** Ordena a lista; quem não tem o valor vai sempre para o fim. */
export function ordenarLista(itens: readonly CotacaoViva[], chave: ChaveLista, direcao: "asc" | "desc"): CotacaoViva[] {
  if (chave === "moeda") {
    const s = direcao === "asc" ? 1 : -1;
    return [...itens].sort((a, b) => s * a.ativo.id.localeCompare(b.ativo.id));
  }
  const valor = (i: CotacaoViva): number | null => {
    const v = chave === "rank" ? i.ativo.rank : i.cotacao?.[chave];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };
  const s = direcao === "asc" ? 1 : -1;
  return [...itens].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1;
    return s * (va - vb);
  });
}

/** Faixas do índice de medo e ganância (0–100), como no protótipo. */
export function rotuloMedoGanancia(valor: number): string {
  if (valor < 25) return "Medo extremo";
  if (valor < 45) return "Medo";
  if (valor < 55) return "Neutro";
  if (valor < 75) return "Ganância";
  return "Ganância extrema";
}
