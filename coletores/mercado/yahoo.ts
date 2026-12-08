import { buscarJson, comRetry, logar, logarAviso } from "../comum";
import { numeroOuNull, variacao, type CotacaoFonte } from "./tipos";

/** Ids do banco → símbolo no Yahoo Finance. */
export const SIMBOLO_YAHOO: Record<string, string> = {
  // B3 (quando MERCADO_FONTE_B3=yahoo, o padrão): índices; ações e ETFs usam "TICKER.SA"
  IBOV: "^BVSP",
  IFIX: "IFIX.SA",
  SMLL: "SMLL.SA",
  IBXL: "^IBX50",
  SPX: "^GSPC",
  IXIC: "^IXIC",
  DJI: "^DJI",
  VIX: "^VIX",
  RUT: "^RUT",
  GSPTSE: "^GSPTSE",
  FTSE: "^FTSE",
  DAX: "^GDAXI",
  CAC40: "^FCHI",
  STOXX50E: "^STOXX50E",
  IBEX: "^IBEX",
  SMI: "^SSMI",
  N225: "^N225",
  HSI: "^HSI",
  SSEC: "000001.SS",
  KOSPI: "^KS11",
  NIFTY50: "^NSEI",
  ASX200: "^AXJO",
  SZSE: "399001.SZ",
  BSESN: "^BSESN",
  DXY: "DX-Y.NYB",
  USDBRL: "BRL=X",
  EURBRL: "EURBRL=X",
  GBPBRL: "GBPBRL=X",
  EURUSD: "EURUSD=X",
  USDJPY: "JPY=X",
  BRENT: "BZ=F",
  WTI: "CL=F",
  OURO: "GC=F",
  PRATA: "SI=F",
  MINERIO: "TIO=F",
  SOJA: "ZS=F",
};

/**
 * Símbolo no Yahoo: o do mapa ou, para ação/ETF da B3 ("PETR4", "BOVA11", "B3SA3"), "PETR4.SA".
 * Ações novas (botão "Nova ação" do Preço-teto) entram por aqui, sem mexer no mapa.
 */
export function simboloYahoo(id: string): string | undefined {
  return SIMBOLO_YAHOO[id] ?? (/^[A-Z][A-Z0-9]{3}\d{1,2}$/.test(id) ? `${id}.SA` : undefined);
}

/** Trecho da resposta de `GET /v8/finance/chart/{símbolo}` que usamos. */
export type RespostaYahoo = {
  chart?: {
    result?:
      | {
          meta?: {
            symbol?: string;
            regularMarketPrice?: number | null;
            regularMarketChangePercent?: number | null;
            chartPreviousClose?: number | null;
            previousClose?: number | null;
            /** Hora do último negócio, em segundos Unix. */
            regularMarketTime?: number | null;
            /** Fuso da bolsa em segundos (ex.: -18000 em Toronto). */
            gmtoffset?: number | null;
          };
          timestamp?: number[] | null;
          indicators?: { quote?: { close?: (number | null)[] | null }[] | null } | null;
        }[]
      | null;
    error?: { code?: string; description?: string } | null;
  };
};

/**
 * O `meta` de alguns símbolos fica parado no tempo. Ex.: o TIO=F (minério de ferro)
 * traz em `regularMarketPrice` um negócio isolado de 2021, que dá uma variação falsa
 * (+21%), enquanto as barras diárias seguem atualizadas. `meta` mais velho que isto
 * é ignorado. 7 dias cobre fim de semana e feriados prolongados.
 */
export const META_VELHO_MS = 7 * 24 * 60 * 60 * 1000;

/** Resultado de `mapearYahoo`: cotação, sem preço, ou `meta` velho (use as barras). */
export type LeituraYahoo = CotacaoFonte | "sem-preco" | "meta-velho";

/** Converte a resposta do gráfico (`range=1d`) de um símbolo, a partir do `meta`. */
export function mapearYahoo(resp: RespostaYahoo, id: string, agora: Date = new Date()): LeituraYahoo {
  const meta = resp.chart?.result?.[0]?.meta;
  const preco = numeroOuNull(meta?.regularMarketPrice);
  if (!meta || preco === null || preco <= 0) return "sem-preco";
  const hora = numeroOuNull(meta.regularMarketTime);
  if (hora !== null && agora.getTime() - hora * 1000 > META_VELHO_MS) return "meta-velho";
  const anterior = numeroOuNull(meta.chartPreviousClose) ?? numeroOuNull(meta.previousClose);
  const var_dia = numeroOuNull(meta.regularMarketChangePercent) ?? variacao(preco, anterior);
  return { ativo_id: id, preco, var_dia };
}

/**
 * Converte as barras diárias (`range=1mo&interval=1d`): preço = último fechamento,
 * variação = contra o fechamento anterior. `null` se não houver barra recente.
 */
export function mapearYahooBarras(resp: RespostaYahoo, id: string, agora: Date = new Date()): CotacaoFonte | null {
  const r = resp.chart?.result?.[0];
  const horas = r?.timestamp ?? [];
  const fechamentos = r?.indicators?.quote?.[0]?.close ?? [];
  const validos: { hora: number; preco: number }[] = [];
  horas.forEach((hora, i) => {
    const preco = numeroOuNull(fechamentos[i]);
    if (preco !== null && preco > 0) validos.push({ hora, preco });
  });
  const ultimo = validos.at(-1);
  if (!ultimo || agora.getTime() - ultimo.hora * 1000 > META_VELHO_MS) return null;
  const anterior = validos.length > 1 ? validos[validos.length - 2].preco : null;
  return { ativo_id: id, preco: ultimo.preco, var_dia: variacao(ultimo.preco, anterior) };
}

const CABECALHOS = { "User-Agent": "Mozilla/5.0 (compatible; bullio-coletor)" };

/** Para avisar só uma vez por ativo, e não a cada 30 s. */
const avisadosMetaVelho = new Set<string>();

async function buscarUm(id: string): Promise<CotacaoFonte | null> {
  const simbolo = simboloYahoo(id);
  if (!simbolo) {
    logarAviso("mercado/yahoo", `sem símbolo do Yahoo para ${id}; adicione em SIMBOLO_YAHOO`);
    return null;
  }
  const buscar = (range: string) => {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(simbolo)}?range=${range}&interval=1d`;
    return comRetry(() => buscarJson<RespostaYahoo>(url, { headers: CABECALHOS }), {
      origem: "mercado/yahoo",
      tentativas: 2,
    });
  };
  const leitura = mapearYahoo(await buscar("1d"), id);
  if (leitura === "sem-preco") return null;
  if (leitura !== "meta-velho") return leitura;
  if (!avisadosMetaVelho.has(id)) {
    avisadosMetaVelho.add(id);
    logar("mercado/yahoo", `${id} (${simbolo}): preço do resumo está velho; uso o fechamento diário`);
  }
  return mapearYahooBarras(await buscar("1mo"), id);
}

/**
 * Uma requisição por símbolo, algumas em paralelo. Um símbolo que falha
 * vai para o log e não derruba os outros. Só lança se TODOS falharem.
 */
export async function buscarYahoo(ids: string[], paralelo = 4): Promise<CotacaoFonte[]> {
  const saida: CotacaoFonte[] = [];
  const falhas: string[] = [];
  let proximo = 0;
  let ultimoErro: unknown;

  async function trabalhador() {
    while (proximo < ids.length) {
      const id = ids[proximo++];
      try {
        const c = await buscarUm(id);
        if (c) saida.push(c);
        else falhas.push(id);
      } catch (erro) {
        falhas.push(id);
        ultimoErro = erro;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(paralelo, ids.length) }, trabalhador));
  if (falhas.length > 0) {
    logarAviso("mercado/yahoo", `sem cotação para ${falhas.join(", ")}`, ultimoErro);
  }
  if (ids.length > 0 && saida.length === 0) {
    throw ultimoErro instanceof Error ? ultimoErro : new Error("Yahoo não devolveu nenhuma cotação");
  }
  return saida;
}
