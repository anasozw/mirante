/**
 * Matemática do `GraficoLinha` (sem React, para testar): escalas, marcas dos eixos,
 * ponto mais próximo do mouse e variação de um intervalo.
 */

/** Um ponto do gráfico: `t` em ms (UTC), `v` o valor. */
export type PontoGrafico = { t: number; v: number };

/** Fechamentos diários (`historico_diario`) → pontos. A data vira meia-noite UTC do dia. */
export function pontosDiarios(linhas: readonly { data: string; fechamento: number }[]): PontoGrafico[] {
  return linhas.map((l) => ({ t: Date.parse(`${l.data}T00:00:00Z`), v: Number(l.fechamento) }));
}

/** Pontos do dia (`historico`) → pontos. */
export function pontosHistorico(linhas: readonly { ts: string; preco: number }[]): PontoGrafico[] {
  return linhas.map((l) => ({ t: Date.parse(l.ts), v: Number(l.preco) }));
}

/** Função que leva `[d0, d1]` em `[r0, r1]`. Domínio de um ponto só: tudo no meio da faixa. */
export function escalaLinear(dominio: readonly [number, number], faixa: readonly [number, number]): (x: number) => number {
  const [d0, d1] = dominio;
  const [r0, r1] = faixa;
  if (d1 === d0) return () => (r0 + r1) / 2;
  const k = (r1 - r0) / (d1 - d0);
  return (x) => r0 + (x - d0) * k;
}

/** Menor e maior valor de várias listas (ignora não finitos). `null` se não houver nenhum. */
export function extremos(...listas: readonly (readonly number[])[]): [number, number] | null {
  let min = Infinity;
  let max = -Infinity;
  for (const l of listas)
    for (const v of l) {
      if (!Number.isFinite(v)) continue;
      if (v < min) min = v;
      if (v > max) max = v;
    }
  return min === Infinity ? null : [min, max];
}

/** Passo "redondo" (1, 2, 2,5 ou 5 × 10ⁿ) para ter mais ou menos `quantas` marcas. */
export function passoRedondo(amplitude: number, quantas: number): number {
  if (!(amplitude > 0) || quantas < 1) return 1;
  const bruto = amplitude / quantas;
  const base = 10 ** Math.floor(Math.log10(bruto));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * base >= bruto) return m * base;
  return 10 * base;
}

/**
 * Domínio do eixo dos valores, com folga em cima e embaixo, e as marcas (múltiplos do passo).
 * Valor único: abre ±1% em volta dele.
 */
export function eixoValores(min: number, max: number, quantas = 4): { dominio: [number, number]; marcas: number[] } {
  let a = min;
  let b = max;
  if (a === b) {
    const folga = Math.abs(a) * 0.01 || 1;
    a -= folga;
    b += folga;
  }
  const folga = (b - a) * 0.08;
  a -= folga;
  b += folga;
  const passo = passoRedondo(b - a, quantas);
  const marcas: number[] = [];
  for (let m = Math.ceil(a / passo) * passo; m <= b + passo * 1e-9; m += passo) {
    marcas.push(Number(m.toPrecision(12)));
  }
  return { dominio: [a, b], marcas };
}

const MIN = 60_000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

/** Diferença de Brasília para UTC (o Brasil não tem horário de verão desde 2019). */
export const DESLOCAMENTO_BRASILIA = -3 * HORA;

type Passo = { unidade: "hora" | "dia" | "mes" | "ano"; n: number; ms: number };

const PASSOS: Passo[] = [
  { unidade: "hora", n: 1, ms: HORA },
  { unidade: "hora", n: 3, ms: 3 * HORA },
  { unidade: "hora", n: 6, ms: 6 * HORA },
  { unidade: "hora", n: 12, ms: 12 * HORA },
  { unidade: "dia", n: 1, ms: DIA },
  { unidade: "dia", n: 2, ms: 2 * DIA },
  { unidade: "dia", n: 7, ms: 7 * DIA },
  { unidade: "dia", n: 14, ms: 14 * DIA },
  { unidade: "mes", n: 1, ms: 30.4 * DIA },
  { unidade: "mes", n: 2, ms: 61 * DIA },
  { unidade: "mes", n: 3, ms: 91 * DIA },
  { unidade: "mes", n: 6, ms: 183 * DIA },
  { unidade: "ano", n: 1, ms: 365 * DIA },
  { unidade: "ano", n: 2, ms: 730 * DIA },
  { unidade: "ano", n: 5, ms: 1826 * DIA },
  { unidade: "ano", n: 10, ms: 3652 * DIA },
];

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const dois = (n: number) => String(n).padStart(2, "0");

/** Marca do eixo das datas: posição `t` (ms) e texto. */
export type MarcaTempo = { t: number; texto: string };

/**
 * Marcas do eixo das datas entre `inicio` e `fim` (ms), no máximo `maximo`,
 * em datas "redondas" (hora cheia, dia, 1º do mês, 1º de janeiro).
 * `deslocamento`: fuso em ms (0 para datas de `historico_diario`; Brasília para horários).
 */
export function marcasTempo(inicio: number, fim: number, maximo: number, deslocamento = DESLOCAMENTO_BRASILIA): MarcaTempo[] {
  if (!(fim > inicio) || maximo < 1) return [];
  const span = fim - inicio;
  const passo = PASSOS.find((p) => span / p.ms <= maximo) ?? PASSOS[PASSOS.length - 1];
  // trabalha no "relógio local" (UTC + deslocamento) com as funções UTC
  const local0 = new Date(inicio + deslocamento);
  let c: Date;
  if (passo.unidade === "hora") {
    c = new Date(Date.UTC(local0.getUTCFullYear(), local0.getUTCMonth(), local0.getUTCDate(), local0.getUTCHours()));
    c.setUTCHours(Math.ceil(c.getUTCHours() / passo.n) * passo.n);
  } else if (passo.unidade === "dia") {
    c = new Date(Date.UTC(local0.getUTCFullYear(), local0.getUTCMonth(), local0.getUTCDate()));
  } else if (passo.unidade === "mes") {
    c = new Date(Date.UTC(local0.getUTCFullYear(), local0.getUTCMonth(), 1));
    c.setUTCMonth(Math.ceil(c.getUTCMonth() / passo.n) * passo.n);
  } else {
    c = new Date(Date.UTC(Math.ceil(local0.getUTCFullYear() / passo.n) * passo.n, 0, 1));
  }
  const marcas: MarcaTempo[] = [];
  for (let guarda = 0; guarda < 500; guarda++) {
    const t = c.getTime() - deslocamento;
    if (t > fim) break;
    if (t >= inicio) marcas.push({ t, texto: textoMarca(c, passo) });
    if (passo.unidade === "hora") c.setUTCHours(c.getUTCHours() + passo.n);
    else if (passo.unidade === "dia") c.setUTCDate(c.getUTCDate() + passo.n);
    else if (passo.unidade === "mes") c.setUTCMonth(c.getUTCMonth() + passo.n);
    else c.setUTCFullYear(c.getUTCFullYear() + passo.n);
  }
  return marcas;
}

function textoMarca(local: Date, passo: Passo): string {
  const h = local.getUTCHours();
  if (passo.unidade === "hora") {
    return h === 0 ? `${dois(local.getUTCDate())}/${dois(local.getUTCMonth() + 1)}` : `${h}h`;
  }
  if (passo.unidade === "dia") return `${dois(local.getUTCDate())}/${dois(local.getUTCMonth() + 1)}`;
  if (passo.unidade === "mes") {
    const m = local.getUTCMonth();
    return m === 0 ? String(local.getUTCFullYear()) : `${MESES[m]}/${String(local.getUTCFullYear()).slice(2)}`;
  }
  return String(local.getUTCFullYear());
}

/** Data de um ponto para o tooltip: "04/12/2026" (diário) ou "04/12/2026 14:05" (horário de Brasília). */
export function textoData(t: number, diario: boolean): string {
  const d = new Date(t + (diario ? 0 : DESLOCAMENTO_BRASILIA));
  const dia = `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  return diario ? dia : `${dia} ${dois(d.getUTCHours())}:${dois(d.getUTCMinutes())}`;
}

/** Índice do ponto com `t` mais perto de `alvo` (pontos em ordem de `t`). `-1` sem pontos. */
export function indiceMaisProximo(pontos: readonly PontoGrafico[], alvo: number): number {
  if (pontos.length === 0) return -1;
  let lo = 0;
  let hi = pontos.length - 1;
  while (hi - lo > 1) {
    const meio = (lo + hi) >> 1;
    if (pontos[meio].t <= alvo) lo = meio;
    else hi = meio;
  }
  return Math.abs(pontos[hi].t - alvo) < Math.abs(pontos[lo].t - alvo) ? hi : lo;
}

export type VariacaoIntervalo = {
  inicio: PontoGrafico;
  fim: PontoGrafico;
  /** fim − início, na unidade do valor. */
  diferenca: number;
  /** Em % (5 = 5%). `null` se o início é 0. */
  pct: number | null;
};

/** Variação entre dois pontos (em qualquer ordem: o mais antigo é o início). */
export function variacaoIntervalo(pontos: readonly PontoGrafico[], a: number, b: number): VariacaoIntervalo | null {
  const i = Math.min(a, b);
  const j = Math.max(a, b);
  const inicio = pontos[i];
  const fim = pontos[j];
  if (!inicio || !fim) return null;
  const diferenca = fim.v - inicio.v;
  return { inicio, fim, diferenca, pct: inicio.v === 0 ? null : (diferenca / inicio.v) * 100 };
}

/** Caminho SVG da linha ("M x,y L x,y ..."). */
export function caminhoLinha(pontos: readonly PontoGrafico[], x: (t: number) => number, y: (v: number) => number): string {
  return pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
}

/** Caminho da área sob a linha, fechando em `base` (y em px). */
export function caminhoArea(
  pontos: readonly PontoGrafico[],
  x: (t: number) => number,
  y: (v: number) => number,
  base: number,
): string {
  if (pontos.length === 0) return "";
  const primeiro = x(pontos[0].t).toFixed(1);
  const ultimo = x(pontos[pontos.length - 1].t).toFixed(1);
  return `${caminhoLinha(pontos, x, y)} L${ultimo},${base} L${primeiro},${base} Z`;
}
