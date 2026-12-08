/**
 * Contas da página da moeda (sem React, para testar): períodos do gráfico, média móvel,
 * conversão para R$, escala log, cartões da visão geral e filtro de notícias.
 */
import type { PontoGrafico } from "@/components/ui/grafico";
import { compacto, VAZIO } from "@/lib/formato";
import type { Noticia } from "@/types/banco";

export const PERIODOS = ["1M", "6M", "1A", "5A", "TUDO"] as const;
export type Periodo = (typeof PERIODOS)[number];
export const ROTULO_PERIODO: Record<Periodo, string> = { "1M": "1M", "6M": "6M", "1A": "1A", "5A": "5A", TUDO: "Tudo" };

const DIA_MS = 86_400_000;
const DIAS_PERIODO: Record<Periodo, number | null> = { "1M": 30, "6M": 182, "1A": 365, "5A": 1826, TUDO: null };

/** As 5 maiores, no seletor rápido do topo. */
export const ATALHOS = ["BTC", "ETH", "SOL", "BNB", "XRP"] as const;

/** Janela da aba Notícias. */
export const JANELA_NOTICIAS_MS = 72 * 60 * 60 * 1000;

/** Pontos do período, contado a partir do último ponto. */
export function recortarPeriodo(pontos: readonly PontoGrafico[], periodo: Periodo): PontoGrafico[] {
  const dias = DIAS_PERIODO[periodo];
  if (dias === null || pontos.length === 0) return [...pontos];
  const inicio = pontos[pontos.length - 1].t - dias * DIA_MS;
  return pontos.filter((p) => p.t >= inicio);
}

/** Média móvel simples de `n` pontos; começa no n-ésimo ponto (antes não há média). */
export function mediaMovel(pontos: readonly PontoGrafico[], n = 200): PontoGrafico[] {
  if (n < 1 || pontos.length < n) return [];
  const saida: PontoGrafico[] = [];
  let soma = 0;
  for (let i = 0; i < pontos.length; i++) {
    soma += pontos[i].v;
    if (i >= n) soma -= pontos[i - n].v;
    if (i >= n - 1) saida.push({ t: pontos[i].t, v: soma / n });
  }
  return saida;
}

/**
 * Converte uma série em US$ para R$ com o câmbio de cada dia (o último conhecido até aquela
 * data). Sem câmbio daquele dia para trás, usa `taxaAtual`.
 */
export function converterParaBrl(
  pontos: readonly PontoGrafico[],
  cambio: readonly PontoGrafico[],
  taxaAtual: number,
): PontoGrafico[] {
  let j = -1;
  return pontos.map((p) => {
    while (j + 1 < cambio.length && cambio[j + 1].t <= p.t) j++;
    const taxa = j >= 0 ? cambio[j].v : taxaAtual;
    return { t: p.t, v: p.v * taxa };
  });
}

/**
 * Marcas do eixo em escala log: 1, 2 e 5 × 10ⁿ entre `min` e `max` (valores > 0).
 * Se sobrarem marcas demais, fica só com as potências de 10.
 */
export function marcasLog(min: number, max: number, maximo = 6): number[] {
  if (!(min > 0) || !(max >= min)) return [];
  const marcas: number[] = [];
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) {
    for (const m of [1, 2, 5]) {
      const v = Number((m * 10 ** e).toPrecision(12));
      if (v >= min && v <= max) marcas.push(v);
    }
  }
  if (marcas.length <= maximo) return marcas;
  const potencias = marcas.filter((v) => Number(v.toExponential().split("e")[0]) === 1);
  if (potencias.length <= maximo) return potencias;
  const passo = Math.ceil(potencias.length / maximo);
  return potencias.filter((_, i) => i % passo === 0);
}

/** Casas decimais de um preço em US$ (moedas baratas precisam de mais casas). */
export function casasPreco(v: number | null | undefined): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return 2;
  const a = Math.abs(v);
  if (a >= 1000) return 0;
  if (a >= 1) return 2;
  if (a >= 0.01) return 4;
  return 8;
}

/** "US$ 1,91 tri". */
export function usdCompacto(v: number | null | undefined, casas = 2): string {
  const t = compacto(v, casas);
  return t === VAZIO ? VAZIO : `US$ ${t}`;
}

/** Parte de um todo, em % (`null` sem os dois números ou com total ≤ 0). */
export function parte(valor: number | null | undefined, total: number | null | undefined): number | null {
  if (typeof valor !== "number" || typeof total !== "number" || !(total > 0)) return null;
  return (valor / total) * 100;
}

/** Variação do preço atual em relação a uma referência (máxima ou mínima histórica), em %. */
export function desde(preco: number | null | undefined, referencia: number | null | undefined): number | null {
  if (typeof preco !== "number" || typeof referencia !== "number" || !(referencia > 0)) return null;
  return (preco / referencia - 1) * 100;
}

/** Primeira frase de um texto (até o primeiro ponto seguido de espaço). */
export function primeiraFrase(texto: string | null | undefined): string | null {
  const t = texto?.trim();
  if (!t) return null;
  const m = t.match(/^.+?[.!?](?=\s|$)/);
  return (m ? m[0] : t).trim();
}

/** Notícias que citam o ativo (sem repetir), dentro da janela, das mais novas para as mais velhas. */
export function noticiasDoAtivo(noticias: readonly Noticia[], ativoId: string, agora: number, janelaMs = JANELA_NOTICIAS_MS): Noticia[] {
  const vistas = new Set<number>();
  return noticias
    .filter((n) => {
      if (vistas.has(n.id)) return false;
      vistas.add(n.id);
      return (n.ativos ?? []).includes(ativoId) && agora - Date.parse(n.publicada_em) <= janelaMs;
    })
    .sort((a, b) => Date.parse(b.publicada_em) - Date.parse(a.publicada_em));
}

/** Id da URL ("btc", "%20eth") → id do Bullio ("BTC"). */
export function idDaUrl(bruto: string): string {
  let id = bruto;
  try {
    id = decodeURIComponent(bruto);
  } catch {
    // fica como veio
  }
  return id.trim().toUpperCase();
}
