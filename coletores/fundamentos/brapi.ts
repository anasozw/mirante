/**
 * Busca na brapi.dev (rota v1 `/api/quote/{ticker}`) o que o preço-teto e a página da
 * ação precisam: LPA, VPA, indicadores (ROE, dívida, EBITDA, liquidez), DRE anual
 * (lucros de 10 anos, EBIT, despesa financeira), logo, histórico diário e proventos.
 *
 * O plano grátis só aceita 1 ticker por pedido e histórico de até 3 meses, e pode
 * não incluir os módulos. Por isso há níveis de pedido, do mais completo ao mais simples:
 * se a brapi recusar um (400/403), o coletor desce para o próximo e lembra qual
 * funcionou, para não gastar a cota mensal tentando de novo a cada ação.
 */
import { ErroHttp, buscarJson, carregarAmbiente, comRetry, logarAviso } from "../comum";
import { dataBrasilia, tipoProvento, type PontoPreco, type Provento } from "./calculos";
import type { LucroAno } from "../../src/lib/resiliencia";

const BASE = "https://brapi.dev/api/quote";
const ORIGEM = "fundamentos";

type RespostaBrapi = {
  results?: ResultadoBrapi[];
  error?: boolean;
  message?: string;
};

export type ResultadoBrapi = {
  symbol: string;
  regularMarketPrice?: number | null;
  earningsPerShare?: number | null;
  /** Valor de mercado, R$. */
  marketCap?: number | null;
  /** Logo (svg). Ticker sem logo próprio vem com o da brapi (`BRAPI.svg`). */
  logourl?: string | null;
  defaultKeyStatistics?: {
    /** VPA. */
    bookValue?: number | null;
    /** LPA dos últimos 12 meses, pronto. */
    trailingEps?: number | null;
    /** Lucro líquido dos últimos 12 meses (atribuível aos acionistas), em R$. */
    netIncomeToCommon?: number | null;
    /** Número de ações. */
    sharesOutstanding?: number | null;
    marketCap?: number | null;
  } | null;
  financialData?: {
    /** Fração (0,28 = 28%). */
    returnOnEquity?: number | null;
    /** R$, 12 meses. Bancos e seguradoras: null. */
    ebitda?: number | null;
    totalDebt?: number | null;
    totalCash?: number | null;
    /** Ativo circulante ÷ passivo circulante. */
    currentRatio?: number | null;
  } | null;
  /** DRE anual, do ano mais novo ao mais antigo. */
  incomeStatementHistory?: DreBrapi[] | null;
  historicalDataPrice?: PontoPreco[] | null;
  dividendsData?: {
    cashDividends?: ProventoBrapi[] | null;
  } | null;
};

type DreBrapi = {
  type?: string | null;
  /** "2025-12-31" */
  endDate?: string | null;
  ebit?: number | null;
  /** Negativa (despesa). */
  interestExpense?: number | null;
  /** Negativa (despesa). */
  financialExpenses?: number | null;
  netIncome?: number | null;
};

type ProventoBrapi = {
  rate?: number | null;
  label?: string | null;
  /** Data-com, ISO (ex.: "2026-12-07T03:00:00.000Z"). */
  lastDatePrior?: string | null;
  paymentDate?: string | null;
};

export type DadosBrapi = {
  lpa: number | null;
  vpa: number | null;
  /** %, 12 meses. */
  roe: number | null;
  lucro_liquido: number | null;
  patrimonio_liquido: number | null;
  valor_mercado: number | null;
  divida_liquida: number | null;
  ebitda: number | null;
  liquidez_corrente: number | null;
  /** EBIT ÷ despesa financeira do último ano da DRE. */
  cobertura_juros: number | null;
  /** Lucro líquido de cada ano da DRE (vazio sem o módulo). */
  lucros: LucroAno[];
  logo_url: string | null;
  historico: PontoPreco[];
  proventos: Provento[];
  /** Nível de pedido usado (para o log). */
  nivel: string;
};

type Nivel = { nome: string; params: (range: string) => Record<string, string> };

/** Módulos pedidos: indicadores, estatísticas e DRE anual. */
export const MODULOS = "defaultKeyStatistics,financialData,incomeStatementHistory";

const NIVEIS: Nivel[] = [
  {
    nome: "completo (histórico + módulos)",
    params: (range) => ({ range, interval: "1d", dividends: "true", modules: MODULOS }),
  },
  {
    nome: "3 meses + módulos",
    params: () => ({ range: "3mo", interval: "1d", dividends: "true", modules: MODULOS }),
  },
  {
    nome: "3 meses, sem módulos (sem VPA nem indicadores)",
    params: () => ({ range: "3mo", interval: "1d", dividends: "true" }),
  },
];

/** Índice do nível que a brapi aceitou por último. */
let nivelAtual = 0;

function numero(x: unknown): number | null {
  return typeof x === "number" && Number.isFinite(x) ? x : null;
}

function cabecalhos(): Record<string, string> {
  carregarAmbiente();
  const token = process.env.BRAPI_TOKEN;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Sem BRAPI_TOKEN, a brapi só responde PETR4, VALE3, ITUB4 e MGLU3. */
export function temToken(): boolean {
  carregarAmbiente();
  return Boolean(process.env.BRAPI_TOKEN);
}

async function pedir(ticker: string, params: Record<string, string>): Promise<ResultadoBrapi> {
  const url = `${BASE}/${encodeURIComponent(ticker)}?${new URLSearchParams(params)}`;
  const resp = await comRetry(() => buscarJson<RespostaBrapi>(url, { headers: cabecalhos(), tempoLimiteMs: 30_000 }), {
    origem: ORIGEM,
  });
  const r = resp.results?.[0];
  if (!r) throw new Error(`brapi não devolveu ${ticker}${resp.message ? `: ${resp.message}` : ""}`);
  return r;
}

const recusaDoPlano = (erro: unknown) => erro instanceof ErroHttp && (erro.status === 400 || erro.status === 403);

/**
 * Uma ação. `range`: quanto histórico pedir ("5y" na primeira vez, "1y" depois, que é o
 * que a volatilidade precisa). Se o plano recusar, desce de nível (3 meses, sem módulos).
 */
export async function buscarBrapi(ticker: string, range = "1y"): Promise<DadosBrapi> {
  for (;;) {
    const nivel = NIVEIS[nivelAtual];
    try {
      const r = await pedir(ticker, nivel.params(range));
      return converter(r, nivel.nome);
    } catch (erro) {
      if (recusaDoPlano(erro) && nivelAtual < NIVEIS.length - 1) {
        logarAviso(ORIGEM, `brapi recusou "${nivel.nome}" para ${ticker}; tentando um pedido mais simples`, erro);
        nivelAtual++;
        continue;
      }
      throw erro;
    }
  }
}

/**
 * LPA = lucro líquido dos últimos 12 meses ÷ número de ações.
 * Sem esses dois campos, usa o `trailingEps` da brapi (que é a mesma conta).
 * Nunca o lucro de um trimestre só.
 */
export function lpaDozeMeses(stats: ResultadoBrapi["defaultKeyStatistics"]): number | null {
  const lucro = numero(stats?.netIncomeToCommon);
  const acoes = numero(stats?.sharesOutstanding);
  if (lucro !== null && acoes !== null && acoes > 0) return lucro / acoes;
  return numero(stats?.trailingEps);
}

/** Ids do banco → símbolo na brapi (os outros usam o próprio id). */
const SIMBOLO_BRAPI: Record<string, string> = { IBOV: "^BVSP" };
export const simboloBrapi = (id: string) => SIMBOLO_BRAPI[id] ?? id;

/**
 * Só o histórico diário de um ETF ou índice da B3 (sem módulos nem proventos).
 * `range`: "5y" na primeira vez, "5d" depois.
 */
export async function buscarHistoricoBrapi(id: string, range: string): Promise<PontoPreco[]> {
  try {
    const r = await pedir(simboloBrapi(id), { range, interval: "1d" });
    return r.historicalDataPrice ?? [];
  } catch (erro) {
    // plano grátis: só até 3 meses
    if (!recusaDoPlano(erro) || range === "3mo") throw erro;
    const r = await pedir(simboloBrapi(id), { range: "3mo", interval: "1d" });
    return r.historicalDataPrice ?? [];
  }
}

/** Logo da brapi, menos o genérico que ela devolve para ticker sem logo. */
export function logoValido(url: string | null | undefined): string | null {
  if (!url || !/^https:\/\//.test(url)) return null;
  return /\/BRAPI\.(svg|png)$/i.test(url) ? null : url;
}

/** Endereço do logo na CDN de ícones da brapi (aberta, não gasta cota nem precisa de plano). */
export const urlIconeBrapi = (ticker: string) => `https://icons.brapi.dev/icons/${encodeURIComponent(ticker)}.svg`;

/**
 * Logo pela CDN da brapi, para a ação que a API recusou (plano grátis). Só se a imagem
 * existir (200 com svg); senão `null`.
 */
export async function buscarIconeBrapi(ticker: string): Promise<string | null> {
  const url = urlIconeBrapi(ticker);
  try {
    const resp = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10_000) });
    return resp.ok && (resp.headers.get("content-type") ?? "").includes("svg") ? url : null;
  } catch {
    return null;
  }
}

/** Lucro de cada ano da DRE anual (`endDate` → ano). */
export function lucrosAnuais(dre: DreBrapi[] | null | undefined): LucroAno[] {
  const saida: LucroAno[] = [];
  for (const d of dre ?? []) {
    if (d.type && d.type !== "yearly") continue;
    const ano = Number(d.endDate?.slice(0, 4));
    const lucro = numero(d.netIncome);
    if (Number.isInteger(ano) && lucro !== null) saida.push({ ano, lucro });
  }
  return saida;
}

/**
 * EBIT ÷ despesa financeira do ano mais recente da DRE. A despesa vem negativa: usa o
 * valor absoluto; `interestExpense` (só juros) quando existe, senão `financialExpenses`.
 * Sem EBIT ou sem despesa: `null`.
 */
export function coberturaJuros(dre: DreBrapi[] | null | undefined): number | null {
  const anual = (dre ?? [])
    .filter((d) => (!d.type || d.type === "yearly") && d.endDate)
    .sort((a, b) => (b.endDate ?? "").localeCompare(a.endDate ?? ""));
  const ultimo = anual[0];
  if (!ultimo) return null;
  const ebit = numero(ultimo.ebit);
  const despesa = Math.abs(numero(ultimo.interestExpense) ?? numero(ultimo.financialExpenses) ?? 0);
  if (ebit === null || despesa === 0) return null;
  return arredondar(ebit / despesa, 4);
}

function arredondar(x: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round(x * f) / f;
}

export function converter(r: ResultadoBrapi, nivel: string): DadosBrapi {
  const stats = r.defaultKeyStatistics ?? null;
  const fin = r.financialData ?? null;
  const lpa = lpaDozeMeses(stats) ?? numero(r.earningsPerShare);
  const vpa = numero(stats?.bookValue);
  const acoes = numero(stats?.sharesOutstanding);
  const lucro = numero(stats?.netIncomeToCommon);
  const patrimonio = vpa !== null && acoes !== null && acoes > 0 ? vpa * acoes : null;
  const roeFracao = numero(fin?.returnOnEquity);
  const divida = numero(fin?.totalDebt);
  const caixa = numero(fin?.totalCash);

  const proventos: Provento[] = [];
  for (const p of r.dividendsData?.cashDividends ?? []) {
    const valor = numero(p.rate);
    const quando = p.lastDatePrior ?? p.paymentDate;
    if (valor === null || valor <= 0 || !quando) continue;
    const data = new Date(quando);
    if (Number.isNaN(data.getTime())) continue;
    proventos.push({ data_com: dataBrasilia(data), valor, tipo: tipoProvento(p.label) });
  }

  return {
    lpa,
    vpa,
    roe: roeFracao !== null ? arredondar(roeFracao * 100, 4) : null,
    lucro_liquido: lucro,
    patrimonio_liquido: patrimonio === null ? null : Math.round(patrimonio),
    valor_mercado: numero(r.marketCap) ?? numero(stats?.marketCap),
    divida_liquida: divida !== null && caixa !== null ? divida - caixa : null,
    ebitda: numero(fin?.ebitda),
    liquidez_corrente: numero(fin?.currentRatio),
    cobertura_juros: coberturaJuros(r.incomeStatementHistory),
    lucros: lucrosAnuais(r.incomeStatementHistory),
    logo_url: logoValido(r.logourl),
    historico: r.historicalDataPrice ?? [],
    proventos,
    nivel,
  };
}
