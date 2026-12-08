import { describe, expect, it } from "vitest";
import { REFERENCIA_EXEMPLO } from "@/dados-exemplo";
import type { Dividendo } from "@/types";
import {
  agruparPorDia,
  casasValor,
  diaDaSemana,
  dyPagamento,
  entre,
  filtrarProventos,
  hojeBrasilia,
  limitesGrade,
  mesDeslocado,
  semanasDoMes,
  somarDias,
  tituloMes,
  totaisPorMes,
} from "./contas";
import { dividendosCalendarioExemplo } from "./exemplo";
import { alternar, lerFavoritas } from "./favoritas";

const d = (ativo_id: string, data_com: string, valor: number, tipo = "dividendo"): Dividendo => ({
  ativo_id,
  data_com,
  valor,
  tipo,
});

describe("datas", () => {
  it("hoje em Brasília vira o dia certo perto da meia-noite UTC", () => {
    expect(hojeBrasilia(new Date("2026-12-08T02:30:00Z"))).toBe("2026-12-07");
    expect(hojeBrasilia(new Date("2026-12-08T03:30:00Z"))).toBe("2026-12-08");
    expect(hojeBrasilia(REFERENCIA_EXEMPLO)).toBe("2026-12-04");
  });

  it("soma dias atravessando mês e ano", () => {
    expect(somarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
    expect(somarDias("2026-12-08", 30)).toBe("2027-01-07");
  });

  it("anda meses para frente e para trás", () => {
    expect(mesDeslocado("2026-12-08", 0)).toEqual({ ano: 2026, mes: 12 });
    expect(mesDeslocado("2026-12-08", 1)).toEqual({ ano: 2027, mes: 1 });
    expect(mesDeslocado("2026-01-31", -1)).toEqual({ ano: 2025, mes: 12 });
    expect(mesDeslocado("2026-06-15", -18)).toEqual({ ano: 2024, mes: 12 });
    expect(tituloMes({ ano: 2026, mes: 3 })).toBe("março de 2026");
  });

  it("dia da semana", () => {
    expect(diaDaSemana("2026-12-08")).toBe("ter");
    expect(diaDaSemana("2026-12-06")).toBe("dom");
  });
});

describe("semanasDoMes", () => {
  it("dezembro/2026 começa numa terça e tem 5 semanas de domingo a sábado", () => {
    const s = semanasDoMes({ ano: 2026, mes: 12 });
    expect(s).toHaveLength(5);
    expect(s.every((w) => w.length === 7)).toBe(true);
    expect(s[0][0]).toEqual({ dia: "2026-11-29", doMes: false });
    expect(s[0][2]).toEqual({ dia: "2026-12-01", doMes: true });
    expect(s[4][4]).toEqual({ dia: "2026-12-31", doMes: true });
    expect(s[4][6]).toEqual({ dia: "2027-01-02", doMes: false });
    expect(s.flat().filter((c) => c.doMes)).toHaveLength(31);
    expect(limitesGrade({ ano: 2026, mes: 12 })).toEqual({ de: "2026-11-29", ate: "2027-01-02" });
  });

  it("fevereiro que começa no domingo cabe em 4 semanas", () => {
    const s = semanasDoMes({ ano: 2026, mes: 2 });
    expect(s).toHaveLength(4);
    expect(s[0][0]).toEqual({ dia: "2026-02-01", doMes: true });
  });
});

describe("proventos", () => {
  const lista = [
    d("PETR4", "2026-12-07", 1.21),
    d("ITUB4", "2026-12-30", 0.018182, "jcp"),
    d("BBDC4", "2026-12-07", 0.0189, "jcp"),
    d("BBDC4", "2025-12-01", 0.5, "dividendo"),
  ];

  it("agrupa por dia, em ordem de ticker", () => {
    const g = agruparPorDia(lista);
    expect([...g.keys()]).toEqual(["2025-12-01", "2026-12-07", "2026-12-30"]);
    expect(g.get("2026-12-07")!.map((x) => x.ativo_id)).toEqual(["BBDC4", "PETR4"]);
  });

  it("filtra por tipo, favoritas e intervalo", () => {
    expect(filtrarProventos(lista, { tipo: "jcp", favoritas: null })).toHaveLength(2);
    expect(filtrarProventos(lista, { tipo: "todos", favoritas: new Set(["BBDC4"]) })).toHaveLength(2);
    expect(filtrarProventos(lista, { tipo: "dividendo", favoritas: new Set(["BBDC4"]) })).toHaveLength(1);
    expect(filtrarProventos(lista, { tipo: "todos", favoritas: new Set() })).toHaveLength(0);
    expect(entre(lista, "2026-12-07", "2026-12-30")).toHaveLength(3);
  });

  it("DY do pagamento é valor ÷ cotação, em %", () => {
    expect(dyPagamento(1.21, 30.25)).toBeCloseTo(4, 6);
    expect(dyPagamento(1, 0)).toBeNull();
    expect(dyPagamento(1, null)).toBeNull();
    expect(dyPagamento(1, undefined)).toBeNull();
  });

  it("soma por mês do ano", () => {
    const t = totaisPorMes([...lista, d("PETR4", "2026-12-20", 0.79)], 2026);
    expect(t).toHaveLength(12);
    expect(t[11]).toBeCloseTo(1.21 + 0.018182 + 0.0189 + 0.79, 8);
    expect(t.slice(0, 11).every((x) => x === 0)).toBe(true);
    expect(totaisPorMes(lista, 2025)[11]).toBe(0.5);
  });

  it("casas: 4 para valores pequenos", () => {
    expect(casasValor(0.0182)).toBe(4);
    expect(casasValor(1.21)).toBe(2);
  });
});

describe("favoritas", () => {
  it("lê só tickers válidos, sem repetir", () => {
    expect(lerFavoritas(null)).toEqual([]);
    expect(lerFavoritas("lixo")).toEqual([]);
    expect(lerFavoritas('{"a":1}')).toEqual([]);
    expect(lerFavoritas('["PETR4","x",3,"PETR4","TAEE11"]')).toEqual(["PETR4", "TAEE11"]);
  });

  it("alterna", () => {
    expect(alternar(["PETR4"], "VALE3")).toEqual(["PETR4", "VALE3"]);
    expect(alternar(["PETR4", "VALE3"], "PETR4")).toEqual(["VALE3"]);
  });
});

describe("exemplo", () => {
  it("tem proventos no mês de referência e nos 30 dias seguintes, sem chave repetida", () => {
    const hoje = hojeBrasilia(REFERENCIA_EXEMPLO);
    expect(entre(dividendosCalendarioExemplo, "2026-12-01", "2026-12-31").length).toBeGreaterThan(3);
    expect(entre(dividendosCalendarioExemplo, hoje, somarDias(hoje, 30)).length).toBeGreaterThan(3);
    const chaves = dividendosCalendarioExemplo.map((x) => `${x.ativo_id}|${x.data_com}|${x.tipo}`);
    expect(new Set(chaves).size).toBe(chaves.length);
    expect(dividendosCalendarioExemplo.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.data_com))).toBe(true);
  });
});
