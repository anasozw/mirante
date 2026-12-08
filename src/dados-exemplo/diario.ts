import type { PontoDiario } from "@/types/banco";

/**
 * Fechamentos diários de exemplo (tabela `historico_diario`), 2 anos.
 * Série inventada e determinística (mesmo id → mesma série, no servidor e no navegador),
 * terminando no preço de exemplo do ativo. Marque como exemplo na tela.
 */

/** Gerador pseudoaleatório com semente (mulberry32). */
export function aleatorio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semente a partir de um texto (ex.: o id do ativo). */
export function semente(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

export type ParametrosSerie = {
  /** Preço do último dia. */
  preco: number;
  /** Desvio diário típico (0,02 = 2%). */
  vol: number;
  /** Cripto negocia todo dia; o resto só de segunda a sexta. */
  todoDia: boolean;
  /** Último dia da série, "AAAA-MM-DD". */
  fim: string;
  /** Quantos anos para trás. Padrão: 2. */
  anos?: number;
};

const DIA_MS = 86_400_000;

/** Série diária que termina em `preco` no dia `fim`. */
export function serieDiaria(ativo_id: string, { preco, vol, todoDia, fim, anos = 2 }: ParametrosSerie): PontoDiario[] {
  const sorteio = aleatorio(semente(ativo_id));
  const fimMs = Date.parse(`${fim}T00:00:00Z`);
  const inicioMs = fimMs - Math.round(anos * 365) * DIA_MS;
  const dias: string[] = [];
  for (let t = fimMs; t >= inicioMs; t -= DIA_MS) {
    const d = new Date(t);
    const semana = d.getUTCDay();
    if (!todoDia && (semana === 0 || semana === 6)) continue;
    dias.push(d.toISOString().slice(0, 10));
  }
  // anda de trás para a frente a partir do preço atual; leve tendência de alta no tempo
  const pontos: PontoDiario[] = [];
  let p = preco;
  for (const data of dias) {
    pontos.push({ ativo_id, data, fechamento: arredondar(p) });
    const choque = (sorteio() + sorteio() + sorteio() - 1.5) * 2 * vol; // ~normal, desvio ≈ vol
    p = p / (1 + choque + vol * 0.04);
  }
  return pontos.reverse();
}

function arredondar(v: number): number {
  const casas = v >= 100 ? 2 : v >= 1 ? 4 : 6;
  return Number(v.toFixed(casas));
}

/** Variação em % entre o fechamento de `dias` atrás (ou o mais próximo antes) e o último. */
export function variacaoNaSerie(serie: readonly PontoDiario[], dias: number): number | null {
  if (serie.length < 2) return null;
  const ultimo = serie[serie.length - 1];
  const alvo = Date.parse(`${ultimo.data}T00:00:00Z`) - dias * DIA_MS;
  let base: PontoDiario | undefined;
  for (const p of serie) {
    if (Date.parse(`${p.data}T00:00:00Z`) <= alvo) base = p;
    else break;
  }
  if (!base || base.fechamento === 0) return null;
  return Number((((ultimo.fechamento - base.fechamento) / base.fechamento) * 100).toFixed(2));
}
