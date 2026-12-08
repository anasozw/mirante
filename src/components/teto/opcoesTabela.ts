/**
 * Colunas que se ligam/desligam e filtros da tabela do Preço-teto.
 * Funções puras (sem React, sem `@/lib/teto`), para testar sozinhas.
 */

/** Colunas que o botão "Colunas" liga e desliga ("Ação" fica sempre). */
export const COLUNAS_OPCIONAIS = [
  { chave: "teto", rotulo: "Teto (média)" },
  { chave: "cotacao", rotulo: "Cotação" },
  { chave: "margem", rotulo: "Margem" },
  { chave: "status", rotulo: "Status" },
  { chave: "bazin", rotulo: "Bazin 6%" },
  { chave: "graham", rotulo: "Graham" },
  { chave: "dy", rotulo: "DY" },
  { chave: "pvp", rotulo: "P/VP" },
  { chave: "pl", rotulo: "P/L" },
  { chave: "roe", rotulo: "ROE" },
  { chave: "payout", rotulo: "Payout" },
  { chave: "liquidez", rotulo: "Liquidez média 2m" },
  { chave: "resiliencia", rotulo: "Resiliência" },
] as const;

export type ChaveColuna = (typeof COLUNAS_OPCIONAIS)[number]["chave"];

const CHAVES = new Set<string>(COLUNAS_OPCIONAIS.map((c) => c.chave));

/** Ligadas na primeira visita: as da rodada 1. As novas ficam a um clique. */
export const COLUNAS_PADRAO: readonly ChaveColuna[] = ["teto", "cotacao", "margem", "status", "bazin", "graham", "dy", "pvp"];

/** Texto salvo no localStorage → colunas ligadas. Inválido ou vazio: o padrão. */
export function lerColunas(bruto: string | null): ChaveColuna[] {
  if (!bruto) return [...COLUNAS_PADRAO];
  try {
    const x: unknown = JSON.parse(bruto);
    if (!Array.isArray(x)) return [...COLUNAS_PADRAO];
    return COLUNAS_OPCIONAIS.map((c) => c.chave).filter((c) => x.includes(c) && CHAVES.has(c));
  } catch {
    return [...COLUNAS_PADRAO];
  }
}

/** Liga ou desliga uma coluna, mantendo a ordem da tabela. */
export function alternarColuna(ligadas: readonly ChaveColuna[], chave: ChaveColuna): ChaveColuna[] {
  const nova = new Set(ligadas);
  if (nova.has(chave)) nova.delete(chave);
  else nova.add(chave);
  return COLUNAS_OPCIONAIS.map((c) => c.chave).filter((c) => nova.has(c));
}

export type Filtros = {
  soMargem: boolean;
  /** DY mínimo em % (6 = 6%); `null` = sem filtro. */
  dyMin: number | null;
  /** Resiliência mínima 0–100; `null` = sem filtro. */
  resilienciaMin: number | null;
};

export const FILTROS_VAZIOS: Filtros = { soMargem: false, dyMin: null, resilienciaMin: null };

/** O que o filtro olha de cada ação (DY e margem em fração, como em `LinhaAcao`). */
type Filtravel = { margem: number | null; dy: number | null; resiliencia: number | null };

/** Ação sem o dado pedido (ex.: sem resiliência com "resiliência mínima") fica de fora. */
export function passaFiltros(l: Filtravel, f: Filtros): boolean {
  if (f.soMargem && !(l.margem !== null && l.margem > 0)) return false;
  if (f.dyMin !== null && !(l.dy !== null && l.dy * 100 >= f.dyMin)) return false;
  if (f.resilienciaMin !== null && !(l.resiliencia !== null && l.resiliencia >= f.resilienciaMin)) return false;
  return true;
}

/** Quantos filtros estão ligados (para o botão "Filtros · 2"). */
export function filtrosAtivos(f: Filtros): number {
  return Number(f.soMargem) + Number(f.dyMin !== null) + Number(f.resilienciaMin !== null);
}

/** Número digitado num campo de filtro: vazio ou inválido = sem filtro; limitado à faixa. */
export function numeroDoCampo(texto: string, min: number, max: number): number | null {
  const t = texto.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
}

/** "N ações monitoradas · X com margem · Y sem margem" (sem dado conta como sem margem, como o selo). */
export function contagem(linhas: readonly { margem: number | null }[]): { total: number; com: number; sem: number } {
  const com = linhas.filter((l) => l.margem !== null && l.margem > 0).length;
  return { total: linhas.length, com, sem: linhas.length - com };
}
