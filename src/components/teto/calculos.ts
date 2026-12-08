import { bazin, dy, graham, margem, notaComparador, pvp, status, tetoMedio } from "@/lib/teto";
import type { Ativo, Cotacao, Fundamentos } from "@/types";

/**
 * Único ponto da tarefa 05 que chama as fórmulas de `src/lib/teto.ts` (tarefa 03).
 * Nada de fórmula aqui: só junta os dados de cada ação e chama as funções.
 * Convenção usada: rendimento, margem e DY em fração (0,06 = 6%).
 */

export type Modelo = "bazin" | "graham";

/** Rendimento padrão do Bazin (6%), em %. */
export const RENDIMENTO_PADRAO = 6;

/** Tudo que as telas mostram de uma ação. Percentuais em fração. */
export type LinhaAcao = {
  ticker: string;
  nome: string;
  logo_url: string | null;
  /** Adicionada pelo botão "Nova ação". */
  adicionada: boolean;
  /** Ainda sem linha em `fundamentos` (ação nova, antes do coletor rodar). */
  semFundamentos: boolean;
  casas: number;
  cotacao: number | null;
  varDia: number | null;
  atualizadoEm: string | null;
  dpa: number | null;
  lpa: number | null;
  vpa: number | null;
  anosDividendos: number | null;
  volatilidade: number | null;
  bazin6: number | null;
  graham: number | null;
  tetoMedio: number | null;
  margem: number | null;
  dy: number | null;
  pvp: number | null;
  /** Cotação ÷ LPA (negativo quando há prejuízo). */
  pl: number | null;
  /** Em %, como no banco. */
  roe: number | null;
  /** Em %, como no banco. */
  payout: number | null;
  /** R$ negociados por dia, média de 2 meses. */
  liquidez2m: number | null;
  /** Nota de Resiliência a crises, 0–100 (tarefa 10). */
  resiliencia: number | null;
  status: string;
};

/** Número válido ou null (as fórmulas podem devolver null, NaN ou Infinity). */
function fin(x: number | null | undefined): number | null {
  return typeof x === "number" && Number.isFinite(x) ? x : null;
}

/** Preço-teto de um modelo. `rendimento` em % (6 = 6%), só para o Bazin. */
export function tetoDoModelo(
  dados: { dpa: number | null; lpa: number | null; vpa: number | null },
  modelo: Modelo,
  rendimento = RENDIMENTO_PADRAO,
): number | null {
  if (modelo === "bazin") return dados.dpa === null ? null : fin(bazin(dados.dpa, rendimento / 100));
  return dados.lpa === null || dados.vpa === null ? null : fin(graham(dados.lpa, dados.vpa));
}

export function margemDe(teto: number | null, cotacao: number | null): number | null {
  return teto === null || cotacao === null ? null : fin(margem(teto, cotacao));
}

export function montarLinha(ativo: Ativo, cot: Cotacao | undefined, f: Fundamentos | undefined): LinhaAcao {
  const cotacao = fin(cot?.preco);
  const dpa = fin(f?.dpa_12m);
  const lpa = fin(f?.lpa);
  const vpa = fin(f?.vpa);
  const b6 = tetoDoModelo({ dpa, lpa, vpa }, "bazin");
  const g = tetoDoModelo({ dpa, lpa, vpa }, "graham");
  const medio = fin(tetoMedio(b6, g));
  const m = margemDe(medio, cotacao);
  return {
    ticker: ativo.id,
    nome: ativo.nome,
    logo_url: ativo.logo_url ?? null,
    adicionada: ativo.adicionado_por_usuario ?? false,
    semFundamentos: f === undefined,
    casas: ativo.casas,
    cotacao,
    varDia: fin(cot?.var_dia),
    atualizadoEm: cot?.atualizado_em ?? null,
    dpa,
    lpa,
    vpa,
    anosDividendos: fin(f?.anos_dividendos),
    volatilidade: fin(f?.volatilidade_1a),
    bazin6: b6,
    graham: g,
    tetoMedio: medio,
    margem: m,
    dy: dpa === null || cotacao === null ? null : fin(dy(dpa, cotacao)),
    pvp: vpa === null || cotacao === null ? null : fin(pvp(cotacao, vpa)),
    // P/L é só uma divisão (não há fórmula em teto.ts): LPA zero não tem P/L
    pl: lpa === null || lpa === 0 || cotacao === null ? null : fin(cotacao / lpa),
    roe: fin(f?.roe),
    payout: fin(f?.payout),
    liquidez2m: fin(f?.liquidez_media_2m),
    resiliencia: fin(f?.resiliencia),
    status: status(m),
  };
}

export type Nota = { preco: number; renda: number; dividendo: number; resiliencia: number; total: number };

/** Nota 0–100 do comparador; null se faltar cotação ou fundamentos. */
export function notaDe(l: LinhaAcao): Nota | null {
  if (l.cotacao === null || l.anosDividendos === null || l.volatilidade === null) return null;
  const dados = {
    cotacao: l.cotacao,
    dpa_12m: l.dpa ?? 0,
    anos_dividendos: l.anosDividendos,
    volatilidade_1a: l.volatilidade,
  };
  const n = notaComparador(dados);
  return {
    preco: fin(n.preco) ?? 0,
    renda: fin(n.renda) ?? 0,
    dividendo: fin(n.dividendo) ?? 0,
    resiliencia: fin(n.resiliencia) ?? 0,
    total: Math.round(fin(n.total) ?? 0),
  };
}
