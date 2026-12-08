import type { Dividendo, TipoProvento } from "@/types";

/**
 * Contas do calendário de proventos, em funções puras (testadas em `contas.test.ts`).
 * Dias são strings "AAAA-MM-DD", como `dividendos.data_com` chega do banco:
 * as contas usam `Date.UTC`, sem fuso, para não trocar de dia.
 */

/** Rótulo de cada tipo de provento. */
export const ROTULO_TIPO: Record<TipoProvento, string> = { dividendo: "Dividendo", jcp: "JCP" };

export function rotuloTipo(tipo: string): string {
  return tipo === "dividendo" || tipo === "jcp" ? ROTULO_TIPO[tipo] : tipo;
}

export const NOME_MES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

/** Cabeçalho da grade (semana começa no domingo, como nos calendários de parede). */
export const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;

const fmtDiaBrasilia = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Dia de hoje em Brasília, "AAAA-MM-DD". */
export function hojeBrasilia(agora: Date): string {
  return fmtDiaBrasilia.format(agora);
}

function partes(dia: string): [number, number, number] {
  const [a, m, d] = dia.split("-").map(Number);
  return [a, m, d];
}

function deUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** `isoDia(2026, 3, 5)` → "2026-03-05". Mês de 1 a 12; transborda (mês 13 = janeiro do ano seguinte). */
export function isoDia(ano: number, mes: number, dia: number): string {
  return deUtc(Date.UTC(ano, mes - 1, dia));
}

/** `somarDias("2026-12-30", 3)` → "2027-01-02". */
export function somarDias(dia: string, n: number): string {
  const [a, m, d] = partes(dia);
  return isoDia(a, m, d + n);
}

export type Mes = { ano: number; mes: number };

/** Mês de `dia` andando `deslocamento` meses (negativo volta). */
export function mesDeslocado(dia: string, deslocamento: number): Mes {
  const [a, m] = partes(dia);
  const total = a * 12 + (m - 1) + deslocamento;
  return { ano: Math.floor(total / 12), mes: (total % 12) + 1 };
}

/** "dezembro de 2026". */
export function tituloMes({ ano, mes }: Mes): string {
  return `${NOME_MES[mes - 1]} de ${ano}`;
}

export type Celula = { dia: string; doMes: boolean };

/**
 * Semanas da grade do mês (domingo a sábado), com os dias do mês anterior e do
 * seguinte que completam a primeira e a última semana (`doMes: false`).
 */
export function semanasDoMes({ ano, mes }: Mes): Celula[][] {
  const primeiro = isoDia(ano, mes, 1);
  const diaSemana = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
  const ultimo = isoDia(ano, mes + 1, 0);
  const semanas: Celula[][] = [];
  let dia = somarDias(primeiro, -diaSemana);
  while (dia <= ultimo) {
    const semana: Celula[] = [];
    for (let i = 0; i < 7; i++) {
      semana.push({ dia, doMes: dia >= primeiro && dia <= ultimo });
      dia = somarDias(dia, 1);
    }
    semanas.push(semana);
  }
  return semanas;
}

/** Primeiro e último dia que aparecem na grade do mês. */
export function limitesGrade(mes: Mes): { de: string; ate: string } {
  const semanas = semanasDoMes(mes);
  return { de: semanas[0][0].dia, ate: semanas[semanas.length - 1][6].dia };
}

/** Ordem: data com, depois ticker, depois tipo. */
export function ordenarProventos<T extends Dividendo>(lista: readonly T[]): T[] {
  return [...lista].sort(
    (a, b) =>
      a.data_com.localeCompare(b.data_com) || a.ativo_id.localeCompare(b.ativo_id) || a.tipo.localeCompare(b.tipo),
  );
}

/** Proventos agrupados pela data com, cada dia em ordem de ticker. */
export function agruparPorDia(lista: readonly Dividendo[]): Map<string, Dividendo[]> {
  const mapa = new Map<string, Dividendo[]>();
  for (const d of ordenarProventos(lista)) {
    const doDia = mapa.get(d.data_com);
    if (doDia) doDia.push(d);
    else mapa.set(d.data_com, [d]);
  }
  return mapa;
}

export type FiltroTipo = "todos" | TipoProvento;

export type Filtros = {
  tipo: FiltroTipo;
  /** Só estes tickers; `null` = todos. */
  favoritas: ReadonlySet<string> | null;
};

export function filtrarProventos(lista: readonly Dividendo[], { tipo, favoritas }: Filtros): Dividendo[] {
  return lista.filter((d) => (tipo === "todos" || d.tipo === tipo) && (!favoritas || favoritas.has(d.ativo_id)));
}

/** Proventos com data com entre `de` e `ate` (inclusive). */
export function entre(lista: readonly Dividendo[], de: string, ate: string): Dividendo[] {
  return lista.filter((d) => d.data_com >= de && d.data_com <= ate);
}

/** DY desse pagamento, em %: valor por ação ÷ cotação atual. Sem cotação: `null`. */
export function dyPagamento(valor: number, preco: number | null | undefined): number | null {
  if (typeof preco !== "number" || !Number.isFinite(preco) || preco <= 0) return null;
  return (valor / preco) * 100;
}

/** Soma por mês (índice 0 = janeiro) dos proventos de `ano`. */
export function totaisPorMes(lista: readonly Dividendo[], ano: number): number[] {
  const totais = Array.from({ length: 12 }, () => 0);
  const prefixo = `${ano}-`;
  for (const d of lista) {
    if (!d.data_com.startsWith(prefixo)) continue;
    totais[Number(d.data_com.slice(5, 7)) - 1] += d.valor;
  }
  return totais;
}

/** Casas do valor por ação: centavos não bastam para JCP de R$ 0,0182. */
export function casasValor(valor: number): number {
  return Math.abs(valor) < 0.1 ? 4 : 2;
}

/** "seg", "ter"... do dia. */
export function diaDaSemana(dia: string): string {
  const [a, m, d] = partes(dia);
  return DIAS_SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}

/** Número do dia no mês ("2026-12-07" → 7). */
export function numeroDia(dia: string): number {
  return partes(dia)[2];
}
