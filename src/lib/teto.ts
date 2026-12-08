/**
 * Fórmulas do preço-teto e da nota do comparador (PLANO.md, seção 5).
 * Funções puras: não acessam banco nem rede.
 *
 * Unidades: rendimento, margem e DY entram e saem **em fração** (0,06 = 6%).
 * Para mostrar, multiplique por 100: `pct(margem(teto, cotacao) * 100)`.
 * Exceção: `volatilidade_1a` vem do banco em % (28 = 28%), como está gravada.
 *
 * Dado faltando ou que não faz sentido (ex.: Graham com LPA negativo) dá `null`.
 * A tela mostra "–" nesses casos (`brl(null)` já faz isso).
 */

type Talvez = number | null | undefined;

/** Rendimento padrão do Bazin, em fração (6%). */
export const RENDIMENTO_PADRAO = 0.06;

/** Multiplicador do Graham: P/L 15 × P/VP 1,5. */
export const FATOR_GRAHAM = 22.5;

const ok = (x: Talvez): x is number => typeof x === "number" && Number.isFinite(x);
const positivo = (x: Talvez): x is number => ok(x) && x > 0;
const limitar = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/**
 * Bazin: `teto = dpa_12m ÷ rendimento`.
 * `bazin(2.2, 0.06)` → 36,67. `rendimento` em fração. Sem dividendo (DPA ≤ 0) não há teto: `null`.
 */
export function bazin(dpa: Talvez, rendimento: number = RENDIMENTO_PADRAO): number | null {
  if (!positivo(dpa) || !positivo(rendimento)) return null;
  return dpa / rendimento;
}

/**
 * Graham: `teto = √(22,5 × LPA × VPA)`. `null` se LPA ou VPA ≤ 0.
 */
export function graham(lpa: Talvez, vpa: Talvez): number | null {
  if (!positivo(lpa) || !positivo(vpa)) return null;
  return Math.sqrt(FATOR_GRAHAM * lpa * vpa);
}

/**
 * Média dos tetos disponíveis (ignora `null`). `null` se nenhum existir.
 * `tetoMedio(bazin(dpa), graham(lpa, vpa))`
 */
export function tetoMedio(...tetos: Talvez[]): number | null {
  const validos = tetos.filter(positivo);
  if (validos.length === 0) return null;
  return validos.reduce((s, t) => s + t, 0) / validos.length;
}

/**
 * Margem de segurança em fração: `(teto − cotação) ÷ teto`.
 * Positiva = cotação abaixo do teto.
 */
export function margem(teto: Talvez, cotacao: Talvez): number | null {
  if (!positivo(teto) || !ok(cotacao)) return null;
  return (teto - cotacao) / teto;
}

/** Dividend yield em fração: `dpa_12m ÷ cotação`. DPA 0 dá 0. */
export function dy(dpa: Talvez, cotacao: Talvez): number | null {
  if (!ok(dpa) || dpa < 0 || !positivo(cotacao)) return null;
  return dpa / cotacao;
}

/** P/VP: `cotação ÷ vpa`. `null` se VPA ≤ 0. */
export function pvp(cotacao: Talvez, vpa: Talvez): number | null {
  if (!ok(cotacao) || !positivo(vpa)) return null;
  return cotacao / vpa;
}

/** P/L: `cotação ÷ lpa`. `null` com LPA ≤ 0 (prejuízo: P/L não tem sentido). */
export function pl(cotacao: Talvez, lpa: Talvez): number | null {
  if (!ok(cotacao) || !positivo(lpa)) return null;
  return cotacao / lpa;
}

export type StatusTeto = "Margem positiva" | "Sem margem";

/** Texto do selo: margem > 0 é "Margem positiva"; zero, negativa ou sem dado, "Sem margem". */
export function status(m: Talvez): StatusTeto {
  return ok(m) && m > 0 ? "Margem positiva" : "Sem margem";
}

// ---------------------------------------------------------------- comparador

/** Pesos da nota do comparador (somam 1). */
export const PESOS_NOTA = { preco: 0.35, renda: 0.2, dividendo: 0.2, resiliencia: 0.25 } as const;

export type DadosNota = {
  cotacao: Talvez;
  dpa_12m: Talvez;
  /** Anos com pagamento, dos últimos 10. */
  anos_dividendos: Talvez;
  /** Volatilidade anualizada, em % (como no banco: 28 = 28%). Usada só sem `resiliencia`. */
  volatilidade_1a: Talvez;
  /** Nota de Resiliência a crises (0–100, `fundamentos.resiliencia`). Opcional. */
  resiliencia?: Talvez;
};

/** Cada parte vai de 0 a 100; `total` é a média ponderada, arredondada. */
export type NotaComparador = {
  preco: number;
  renda: number;
  dividendo: number;
  resiliencia: number;
  total: number;
};

/**
 * Nota 0–100 do comparador:
 * - preço (35%): margem do Bazin a 6%; −30% → 0, +30% → 100 (sem dividendo → 0)
 * - renda (20%): DY 0% → 0, 12% → 100
 * - dividendo (20%): anos_dividendos × 10
 * - resiliência (25%): a nota de Resiliência a crises quando existe;
 *   sem ela, a volatilidade (60% → 0, 15% → 100)
 *
 * Dado faltando conta 0 naquela parte.
 */
export function notaComparador(dados: DadosNota): NotaComparador {
  const m = margem(bazin(dados.dpa_12m, RENDIMENTO_PADRAO), dados.cotacao);
  const preco = m === null ? 0 : limitar(((m + 0.3) / 0.6) * 100, 0, 100);

  const rendimento = dy(dados.dpa_12m, dados.cotacao);
  const renda = rendimento === null ? 0 : limitar((rendimento / 0.12) * 100, 0, 100);

  const dividendo = ok(dados.anos_dividendos) ? limitar(dados.anos_dividendos * 10, 0, 100) : 0;

  const vol = dados.volatilidade_1a;
  const resiliencia = ok(dados.resiliencia)
    ? limitar(dados.resiliencia, 0, 100)
    : ok(vol)
      ? limitar(((60 - vol) / 45) * 100, 0, 100)
      : 0;

  const total = Math.round(
    preco * PESOS_NOTA.preco +
      renda * PESOS_NOTA.renda +
      dividendo * PESOS_NOTA.dividendo +
      resiliencia * PESOS_NOTA.resiliencia,
  );

  return { preco, renda, dividendo, resiliencia, total };
}

// ---------------------------------------------------------------- linha da tabela

export type DadosTeto = {
  cotacao: Talvez;
  dpa_12m: Talvez;
  lpa: Talvez;
  vpa: Talvez;
};

export type ResumoTeto = {
  bazin: number | null;
  graham: number | null;
  tetoMedio: number | null;
  margem: number | null;
  status: StatusTeto;
  dy: number | null;
  pvp: number | null;
};

/**
 * Tudo de uma linha da tabela do Preço-teto de uma vez.
 * O teto médio usa Bazin a 6% (ou o `rendimento` dado, em fração) e Graham.
 * Aceita uma linha de `Fundamentos` mais a cotação: `resumoTeto({ ...fund, cotacao: c.preco })`.
 */
export function resumoTeto(dados: DadosTeto, rendimento: number = RENDIMENTO_PADRAO): ResumoTeto {
  const b = bazin(dados.dpa_12m, rendimento);
  const g = graham(dados.lpa, dados.vpa);
  const t = tetoMedio(b, g);
  const m = margem(t, dados.cotacao);
  return {
    bazin: b,
    graham: g,
    tetoMedio: t,
    margem: m,
    status: status(m),
    dy: dy(dados.dpa_12m, dados.cotacao),
    pvp: pvp(dados.cotacao, dados.vpa),
  };
}
