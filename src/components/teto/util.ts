/**
 * Regras de tela da tarefa 05 que não são fórmula financeira
 * (filtro, ordenação, frase do simulador, URL do Comparar). Sem imports
 * de `@/lib/teto`, para testar sozinhas.
 */

export const MAX_COMPARAR = 4;

/** Rendimentos do simulador: 3% a 12%, passo 0,5. */
export const RENDIMENTO_MIN = 3;
export const RENDIMENTO_MAX = 12;
export const RENDIMENTO_PASSO = 0.5;

export function rendimentoValido(x: unknown): number | null {
  if (typeof x !== "number" || !Number.isFinite(x)) return null;
  if (x < RENDIMENTO_MIN || x > RENDIMENTO_MAX) return null;
  return Math.round(x / RENDIMENTO_PASSO) * RENDIMENTO_PASSO;
}

/** Frase de folga do simulador (margem em fração). */
export function fraseFolga(margem: number | null): string {
  if (margem === null) return "Sem dados suficientes para este modelo.";
  if (margem >= 0.15) return "Cotação bem abaixo do teto: tem folga.";
  if (margem >= 0) return "Cotação pouco abaixo do teto: folga pequena.";
  return "Cotação acima do teto: por este modelo, está cara.";
}

/** Busca por ticker ou nome, sem diferenciar maiúsculas nem acentos. */
export function normalizar(t: string): string {
  return t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function combina(busca: string, ...campos: string[]): boolean {
  const q = normalizar(busca);
  return q === "" || campos.some((c) => normalizar(c).includes(q));
}

export type Direcao = "asc" | "desc";

/** Ordena por um valor; ausentes (null) sempre no fim. Não muda a lista original. */
export function ordenarPor<T>(lista: readonly T[], valor: (x: T) => number | string | null, direcao: Direcao): T[] {
  const sinal = direcao === "asc" ? 1 : -1;
  return [...lista].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    if (typeof va === "string" || typeof vb === "string") return String(va).localeCompare(String(vb), "pt-BR") * sinal;
    return (va - vb) * sinal;
  });
}

/** Lê `?a=VALE3,PETR4`: maiúsculas, sem repetir, só tickers conhecidos, no máximo 4. */
export function lerEscolhidas(param: string | null, conhecidos: readonly string[]): string[] {
  if (!param) return [];
  const ok = new Set(conhecidos);
  const saida: string[] = [];
  for (const p of param.split(",")) {
    const t = p.trim().toUpperCase();
    if (t && ok.has(t) && !saida.includes(t)) saida.push(t);
    if (saida.length === MAX_COMPARAR) break;
  }
  return saida;
}

/** Marca/desmarca um ticker. Com 4 escolhidas, a mais antiga sai (como no protótipo). */
export function alternarEscolha(escolhidas: readonly string[], ticker: string): string[] {
  if (escolhidas.includes(ticker)) return escolhidas.filter((t) => t !== ticker);
  const nova = [...escolhidas, ticker];
  return nova.length > MAX_COMPARAR ? nova.slice(nova.length - MAX_COMPARAR) : nova;
}

/** Índices das maiores notas (empate: todas ganham o selo). Só com 2 ou mais cartões. */
export function vencedores(notas: readonly (number | null)[]): Set<number> {
  const validas = notas.filter((n): n is number => n !== null);
  if (validas.length < 2) return new Set();
  const max = Math.max(...validas);
  return new Set(notas.flatMap((n, i) => (n === max ? [i] : [])));
}
