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
  /** Ações negociadas no dia. */
  volume?: number | null;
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

/** Ponto de `historico_diario`. */
export type FechamentoDia = { data: string; fechamento: number };

/**
 * Fechamentos por dia (data de Brasília) para `historico_diario`, do mais antigo ao mais novo.
 * Usa `close` (a brapi já ajusta desdobramentos e grupamentos; o `adjustedClose` também
 * desconta proventos e deixa o preço de anos atrás bem abaixo do que foi negociado).
 * Só os dias a partir de `desde` (inclusive: o último dia gravado é regravado, porque
 * pode ter sido gravado com o pregão ainda aberto). Dia repetido: fica o último ponto.
 */
export function fechamentosDiarios(pontos: readonly PontoPreco[], desde: string | null = null): FechamentoDia[] {
  const porDia = new Map<string, number>();
  for (const p of [...pontos].sort((a, b) => a.date - b.date)) {
    const v = p.close;
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0 || !Number.isFinite(p.date)) continue;
    const data = dataBrasilia(new Date(p.date * 1000));
    if (desde !== null && data < desde) continue;
    porDia.set(data, v);
  }
  return [...porDia.entries()].map(([data, fechamento]) => ({ data, fechamento }));
}

/**
 * Liquidez média diária dos últimos 2 meses (61 dias), em R$: média de fechamento × volume
 * dos pregões do período. `null` sem pregões com volume.
 */
export function liquidezMedia2m(pontos: readonly PontoPreco[], agora: Date): number | null {
  const inicio = agora.getTime() - 61 * DIA_MS;
  const valores = pontos
    .filter((p) => p.date * 1000 >= inicio && p.date * 1000 <= agora.getTime())
    .map((p) => (p.close ?? 0) * (p.volume ?? 0))
    .filter((v) => Number.isFinite(v) && v > 0);
  if (valores.length === 0) return null;
  return Math.round(valores.reduce((s, v) => s + v, 0) / valores.length);
}

/**
 * Quanto histórico pedir à brapi, pelo último dia já gravado em `historico_diario`:
 * nada gravado (primeira vez) ou mais de 1 ano parado → "5y"; senão o menor período que
 * cobre o buraco. `minimo` (ex.: "1y" para a volatilidade das ações) vale quando é maior.
 */
export function periodoHistorico(ultima: string | null, agora: Date, minimo: "5d" | "1y" = "5d"): string {
  if (ultima === null) return "5y";
  const dias = (agora.getTime() - Date.parse(`${ultima}T15:00:00Z`)) / DIA_MS;
  if (dias > 360) return "5y";
  if (minimo === "1y" || dias > 85) return "1y";
  if (dias > 25) return "3mo";
  if (dias > 4) return "1mo";
  return "5d";
}

/** Proventos somados por ano da data-com (para o dividendo sob estresse). */
export function dividendosPorAno(proventos: readonly Provento[]): { ano: number; valor: number }[] {
  const porAno = new Map<number, number>();
  for (const p of proventos) {
    const ano = Number(p.data_com.slice(0, 4));
    if (Number.isInteger(ano) && p.valor > 0) porAno.set(ano, (porAno.get(ano) ?? 0) + p.valor);
  }
  return [...porAno.entries()].map(([ano, valor]) => ({ ano, valor: arredondar(valor, 8) }));
}

/** Payout em %: DPA 12m ÷ LPA. `null` com LPA ≤ 0 (prejuízo) ou sem dado. */
export function payout(dpa: number | null, lpa: number | null): number | null {
  if (dpa === null || lpa === null || !Number.isFinite(dpa) || !Number.isFinite(lpa) || lpa <= 0) return null;
  return arredondar((dpa / lpa) * 100, 4);
}

function arredondar(x: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round(x * f) / f;
}
