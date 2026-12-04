/**
 * Contas do coletor de fundamentos, sem rede nem banco (testadas em calculos.test.ts).
 */
import type { TipoProvento } from "../../src/types/banco";

const DIA_MS = 86_400_000;
const ANO_MS = 365 * DIA_MS;

/** Provento já normalizado: data-com no fuso de Brasília (YYYY-MM-DD). */
export type Provento = {
  data_com: string;
  valor: number;
  tipo: TipoProvento;
};

/** Data no fuso de Brasília, no formato YYYY-MM-DD. */
export function dataBrasilia(d: Date): string {
  // en-CA formata como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Meio-dia de Brasília (15h UTC) da data YYYY-MM-DD, para comparar com "agora" sem erro de fuso. */
function instante(dataCom: string): number {
  return Date.parse(`${dataCom}T15:00:00Z`);
}

/** Rótulo da brapi ("DIVIDENDO", "JCP", "RENDIMENTO"...) → tipo do banco. */
export function tipoProvento(rotulo: string | null | undefined): TipoProvento {
  const r = (rotulo ?? "").toUpperCase();
  return r.includes("JCP") || r.includes("JUROS") ? "jcp" : "dividendo";
}

/**
 * Junta proventos com a mesma data-com e o mesmo tipo (a chave da tabela `dividendos`),
 * somando os valores. Ordena do mais recente para o mais antigo.
 */
export function juntarProventos(lista: Provento[]): Provento[] {
  const mapa = new Map<string, Provento>();
  for (const p of lista) {
    if (!Number.isFinite(p.valor) || p.valor <= 0) continue;
    const chave = `${p.data_com}|${p.tipo}`;
    const atual = mapa.get(chave);
    if (atual) atual.valor = arredondar(atual.valor + p.valor, 8);
    else mapa.set(chave, { ...p });
  }
  return [...mapa.values()].sort((a, b) => b.data_com.localeCompare(a.data_com));
}

/**
 * Dividendos por ação dos últimos 12 meses: soma dos proventos (dividendos e JCP)
 * com data-com entre um ano atrás e hoje. Proventos anunciados com data-com futura ficam de fora.
 */
export function dpa12m(proventos: Provento[], agora: Date): number {
  const fim = agora.getTime();
  const inicio = fim - ANO_MS;
  const soma = proventos
    .filter((p) => {
      const t = instante(p.data_com);
      return t > inicio && t <= fim;
    })
    .reduce((s, p) => s + p.valor, 0);
  return arredondar(soma, 6);
}

/**
 * Dos últimos 10 anos (janelas de 12 meses contadas a partir de hoje), em quantos houve
 * pelo menos um provento. Vai de 0 a 10.
 */
export function anosDividendos(proventos: Provento[], agora: Date): number {
  const fim = agora.getTime();
  const janelas = new Set<number>();
  for (const p of proventos) {
    if (p.valor <= 0) continue;
    const atras = fim - instante(p.data_com);
    if (atras < 0) continue; // data-com no futuro
    const janela = Math.floor(atras / ANO_MS);
    if (janela < 10) janelas.add(janela);
  }
  return janelas.size;
}

export type PontoPreco = {
  /** Unix em segundos (como vem da brapi). */
  date: number;
  close: number | null;
  adjustedClose?: number | null;
};

/** Mínimo de retornos diários para a volatilidade valer alguma coisa. */
export const MIN_RETORNOS = 20;

/**
 * Volatilidade anualizada em %: desvio padrão (amostral) dos retornos diários
 * do último ano × √252. Usa o preço ajustado (proventos e desdobramentos) quando existe.
 * Com menos de `MIN_RETORNOS` retornos devolve `null`.
 */
export function volatilidadeAnual(pontos: PontoPreco[], agora: Date): number | null {
  const inicio = agora.getTime() - ANO_MS;
  const precos = pontos
    .filter((p) => p.date * 1000 >= inicio)
    .sort((a, b) => a.date - b.date)
    .map((p) => p.adjustedClose ?? p.close)
    .filter((x): x is number => typeof x === "number" && Number.isFinite(x) && x > 0);

  const retornos: number[] = [];
  for (let i = 1; i < precos.length; i++) retornos.push(precos[i] / precos[i - 1] - 1);
  if (retornos.length < MIN_RETORNOS) return null;

  const media = retornos.reduce((s, r) => s + r, 0) / retornos.length;
  const variancia = retornos.reduce((s, r) => s + (r - media) ** 2, 0) / (retornos.length - 1);
  return arredondar(Math.sqrt(variancia) * Math.sqrt(252) * 100, 4);
}

function arredondar(x: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round(x * f) / f;
}
