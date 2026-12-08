/**
 * Busca na brapi.dev (rota v1 `/api/quote/{ticker}`) o que o preço-teto precisa:
 * LPA, VPA, histórico diário (volatilidade) e proventos.
 *
 * O plano grátis só aceita 1 ticker por pedido e histórico de até 3 meses, e pode
 * não incluir os módulos. Por isso há níveis de pedido, do mais completo ao mais simples:
 * se a brapi recusar um (400/403), o coletor desce para o próximo e lembra qual
 * funcionou, para não gastar a cota mensal tentando de novo a cada ação.
 */
import { ErroHttp, buscarJson, carregarAmbiente, comRetry, logarAviso } from "../comum";
import { dataBrasilia, tipoProvento, type PontoPreco, type Provento } from "./calculos";

const BASE = "https://brapi.dev/api/quote";
const ORIGEM = "fundamentos";

type RespostaBrapi = {
  results?: ResultadoBrapi[];
  error?: boolean;
  message?: string;
};

type ResultadoBrapi = {
  symbol: string;
  regularMarketPrice?: number | null;
  earningsPerShare?: number | null;
  defaultKeyStatistics?: {
    /** VPA. */
    bookValue?: number | null;
    /** LPA dos últimos 12 meses, pronto. */
    trailingEps?: number | null;
    /** Lucro líquido dos últimos 12 meses (atribuível aos acionistas), em R$. */
    netIncomeToCommon?: number | null;
    /** Número de ações. */
    sharesOutstanding?: number | null;
  } | null;
  historicalDataPrice?: PontoPreco[] | null;
  dividendsData?: {
    cashDividends?: ProventoBrapi[] | null;
  } | null;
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
  historico: PontoPreco[];
  proventos: Provento[];
  /** Nível de pedido usado (para o log). */
  nivel: string;
};

type Nivel = { nome: string; params: Record<string, string> };

const NIVEIS: Nivel[] = [
  {
    nome: "completo (1 ano + módulos)",
    params: { range: "1y", interval: "1d", dividends: "true", modules: "defaultKeyStatistics" },
  },
  {
    nome: "3 meses + módulos",
    params: { range: "3mo", interval: "1d", dividends: "true", modules: "defaultKeyStatistics" },
  },
  {
    nome: "3 meses, sem módulos (sem VPA)",
    params: { range: "3mo", interval: "1d", dividends: "true" },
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

async function pedir(ticker: string, nivel: Nivel): Promise<ResultadoBrapi> {
  const url = `${BASE}/${encodeURIComponent(ticker)}?${new URLSearchParams(nivel.params)}`;
  const resp = await comRetry(() => buscarJson<RespostaBrapi>(url, { headers: cabecalhos(), tempoLimiteMs: 30_000 }), {
    origem: ORIGEM,
  });
  const r = resp.results?.[0];
  if (!r) throw new Error(`brapi não devolveu ${ticker}${resp.message ? `: ${resp.message}` : ""}`);
  return r;
}

const recusaDoPlano = (erro: unknown) => erro instanceof ErroHttp && (erro.status === 400 || erro.status === 403);

export async function buscarBrapi(ticker: string): Promise<DadosBrapi> {
  for (;;) {
    const nivel = NIVEIS[nivelAtual];
    try {
      const r = await pedir(ticker, nivel);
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

export function converter(r: ResultadoBrapi, nivel: string): DadosBrapi {
  const stats = r.defaultKeyStatistics ?? null;
  const lpa = lpaDozeMeses(stats) ?? numero(r.earningsPerShare);
  const vpa = numero(stats?.bookValue);

  const proventos: Provento[] = [];
  for (const p of r.dividendsData?.cashDividends ?? []) {
    const valor = numero(p.rate);
    const quando = p.lastDatePrior ?? p.paymentDate;
    if (valor === null || valor <= 0 || !quando) continue;
    const data = new Date(quando);
    if (Number.isNaN(data.getTime())) continue;
    proventos.push({ data_com: dataBrasilia(data), valor, tipo: tipoProvento(p.label) });
  }

  return { lpa, vpa, historico: r.historicalDataPrice ?? [], proventos, nivel };
}
