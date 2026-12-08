/**
 * Regras da rota "Nova ação" (`POST /api/ativos`), em funções puras para testar.
 * Nada aqui fala com a rede nem com o banco.
 */

/** Ações no total (seed + adicionadas). */
export const MAX_ACOES = 100;
/** Pedidos por IP por hora. */
export const MAX_POR_HORA = 10;
const HORA_MS = 60 * 60 * 1000;

/**
 * Ticker de ação da B3: 4 caracteres (o primeiro letra; "B3SA3" tem dígito) e o final
 * 3 (ON), 4 (PN), 5 a 8 (PNA…) ou 11 (unit). Maiúsculas, sem espaços, sem ".SA".
 */
const TICKER_B3 = /^[A-Z][A-Z0-9]{3}(3|4|5|6|7|8|11)$/;

/** Limpa o que o usuário digitou ("  egie3.sa " → "EGIE3"); `null` se não é ticker da B3. */
export function normalizarTicker(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const t = bruto.trim().toUpperCase().replace(/\.SA$/, "");
  return TICKER_B3.test(t) ? t : null;
}

/** Trecho de `GET /api/quote/{ticker}` da brapi que usamos. */
export type CotacaoBrapi = {
  symbol?: string;
  shortName?: string | null;
  longName?: string | null;
  currency?: string | null;
  regularMarketPrice?: number | null;
  regularMarketChangePercent?: number | null;
  logourl?: string | null;
};
export type RespostaQuoteBrapi = { results?: CotacaoBrapi[] };

/** Trecho de `GET /api/quote/list?search=` da brapi (tem o tipo: ação, fundo, BDR…). */
export type RespostaListaBrapi = { stocks?: { stock?: string; type?: string | null }[] };

export type AcaoValidada = {
  ticker: string;
  nome: string;
  preco: number;
  var_dia: number | null;
  logo_url: string | null;
};

const finito = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** Tira o "S.A." e espaços duplos do nome da empresa ("ENGIE Brasil Energia S.A." → "ENGIE Brasil Energia"). */
export function limparNome(nome: string): string {
  return nome
    .replace(/[\s,]+S\.?\s?A\.?$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Confere a resposta da brapi: o ticker pedido, em reais, com preço. Ex.: "AAPL" volta
 * da brapi em dólar e não passa. `null` = não é uma ação da B3 que a brapi conhece.
 */
export function validarCotacao(resp: RespostaQuoteBrapi, ticker: string): AcaoValidada | null {
  const r = resp.results?.find((x) => x.symbol?.toUpperCase().replace(/\.SA$/, "") === ticker);
  if (!r || r.currency !== "BRL" || !finito(r.regularMarketPrice) || r.regularMarketPrice <= 0) return null;
  const nome = limparNome(r.longName || r.shortName || ticker) || ticker;
  const logo = typeof r.logourl === "string" && /^https:\/\//.test(r.logourl) ? r.logourl : null;
  return {
    ticker,
    nome,
    preco: r.regularMarketPrice,
    var_dia: finito(r.regularMarketChangePercent) ? r.regularMarketChangePercent : null,
    logo_url: logo,
  };
}

/**
 * Pela lista da brapi, o ticker é de ação (e não fundo imobiliário, ETF ou BDR)?
 * `true` se a lista confirma, `false` se diz outro tipo, `null` se a lista não sabe.
 */
export function eAcaoNaLista(resp: RespostaListaBrapi, ticker: string): boolean | null {
  const item = resp.stocks?.find((s) => s.stock?.toUpperCase() === ticker);
  if (!item || !item.type) return null;
  return item.type === "stock";
}

/**
 * Limite de pedidos por chave (IP) numa janela de 1 hora. Fica na memória do servidor:
 * com várias instâncias, cada uma conta a sua (o limite de 100 ações segue valendo).
 */
export class LimitePorHora {
  private readonly pedidos = new Map<string, number[]>();

  constructor(
    private readonly maximo = MAX_POR_HORA,
    private readonly janelaMs = HORA_MS,
  ) {}

  /** Registra um pedido; `false` se a chave já fez `maximo` na última hora. */
  permitir(chave: string, agora = Date.now()): boolean {
    const recentes = (this.pedidos.get(chave) ?? []).filter((t) => agora - t < this.janelaMs);
    if (recentes.length >= this.maximo) {
      this.pedidos.set(chave, recentes);
      return false;
    }
    recentes.push(agora);
    this.pedidos.set(chave, recentes);
    // não deixa o mapa crescer para sempre
    if (this.pedidos.size > 5000) {
      for (const [k, v] of this.pedidos) if (v.every((t) => agora - t >= this.janelaMs)) this.pedidos.delete(k);
    }
    return true;
  }
}

/** IP do pedido pelos cabeçalhos do proxy (o primeiro do `x-forwarded-for`). */
export function ipDoPedido(cabecalhos: Headers): string {
  const encaminhado = cabecalhos.get("x-forwarded-for")?.split(",")[0]?.trim();
  return encaminhado || cabecalhos.get("x-real-ip")?.trim() || "desconhecido";
}
