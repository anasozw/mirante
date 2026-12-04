/**
 * Formatação de números e horários no padrão brasileiro.
 * Use sempre estas funções na interface; nunca formate na mão.
 *
 * Valores ausentes (`null`, `undefined`, `NaN`, `Infinity`) viram `VAZIO` ("–").
 */

export const VAZIO = "–";

type Talvez = number | null | undefined;

const FUSO = "America/Sao_Paulo";

const formatadores = new Map<number, Intl.NumberFormat>();
function formatador(casas: number): Intl.NumberFormat {
  let f = formatadores.get(casas);
  if (!f) {
    f = new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    });
    formatadores.set(casas, f);
  }
  return f;
}

function valido(x: Talvez): x is number {
  return typeof x === "number" && Number.isFinite(x);
}

/** Evita "-0,00": se o número arredondado é zero, usa 0. */
function semMenosZero(x: number, casas: number): number {
  const fator = 10 ** casas;
  return Math.round(Math.abs(x) * fator) === 0 ? 0 : x;
}

/** `num(1234.5)` → "1.234,50"; `num(5.4231, 4)` → "5,4231". */
export function num(x: Talvez, casas = 2): string {
  if (!valido(x)) return VAZIO;
  return formatador(casas).format(semMenosZero(x, casas));
}

/** `brl(36.666)` → "R$ 36,67". */
export function brl(x: Talvez, casas = 2): string {
  if (!valido(x)) return VAZIO;
  const v = semMenosZero(x, casas);
  return v < 0 ? `-R$ ${num(-v, casas)}` : `R$ ${num(v, casas)}`;
}

/** `usd(96300, 0)` → "US$ 96.300". */
export function usd(x: Talvez, casas = 2): string {
  if (!valido(x)) return VAZIO;
  const v = semMenosZero(x, casas);
  return v < 0 ? `-US$ ${num(-v, casas)}` : `US$ ${num(v, casas)}`;
}

/**
 * Percentual com sinal. Recebe o número já em % (0.8 = 0,8%).
 * `pct(0.8)` → "+0,80%"; `pct(-1.1, 1)` → "-1,1%"; `pct(0)` → "0,00%".
 * Use `{ sinal: false }` para não mostrar o "+".
 */
export function pct(x: Talvez, casas = 2, opcoes: { sinal?: boolean } = {}): string {
  if (!valido(x)) return VAZIO;
  const v = semMenosZero(x, casas);
  const mais = (opcoes.sinal ?? true) && v > 0 ? "+" : "";
  return `${mais}${num(v, casas)}%`;
}

/**
 * Número grande abreviado: mil, mi, bi, tri.
 * `compacto(1.905e12)` → "1,91 tri"; `compacto(435e9, 0)` → "435 bi".
 */
export function compacto(x: Talvez, casas = 2): string {
  if (!valido(x)) return VAZIO;
  const abs = Math.abs(x);
  const escalas: [number, string][] = [
    [1e12, "tri"],
    [1e9, "bi"],
    [1e6, "mi"],
    [1e3, "mil"],
  ];
  for (const [base, sufixo] of escalas) {
    if (abs >= base) return `${num(x / base, casas)} ${sufixo}`;
  }
  return num(x, casas);
}

function data(d: Date | string | number): Date {
  return d instanceof Date ? d : new Date(d);
}

const fmtHora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZone: FUSO,
});

const fmtData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: FUSO,
});

/** Horário de Brasília, "HH:MM:SS". Para "Atualizado às 14:03:22". */
export function hora(d: Date | string | number): string {
  const x = data(d);
  return Number.isNaN(x.getTime()) ? VAZIO : fmtHora.format(x);
}

/**
 * Data "DD/MM/AAAA" (horário de Brasília).
 * Para colunas `date` do banco (ex.: "2025-03-14"), passe a string: ela é lida como dia, sem fuso.
 */
export function dataBr(d: Date | string | number): string {
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [a, m, dia] = d.split("-");
    return `${dia}/${m}/${a}`;
  }
  const x = data(d);
  return Number.isNaN(x.getTime()) ? VAZIO : fmtData.format(x);
}

/**
 * Tempo relativo curto: "agora", "há 5 min", "há 3 h", "há 2 dias".
 * `agora` é parâmetro para facilitar teste.
 */
export function haQuanto(d: Date | string | number, agora: Date | number = Date.now()): string {
  const x = data(d).getTime();
  if (Number.isNaN(x)) return VAZIO;
  const seg = Math.max(0, (data(agora).getTime() - x) / 1000);
  if (seg < 60) return "agora";
  const min = Math.floor(seg / 60);
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const dias = Math.floor(h / 24);
  return dias === 1 ? "há 1 dia" : `há ${dias} dias`;
}
