import { describe, expect, it } from "vitest";
import {
  caminhoArea,
  caminhoLinha,
  eixoValores,
  escalaLinear,
  extremos,
  indiceMaisProximo,
  marcasTempo,
  passoRedondo,
  pontosDiarios,
  pontosHistorico,
  textoData,
  variacaoIntervalo,
  type PontoGrafico,
} from "./grafico";

const t = (iso: string) => Date.parse(iso);

describe("escalas", () => {
  it("leva o domínio na faixa, inclusive invertida (eixo y)", () => {
    const x = escalaLinear([0, 10], [0, 200]);
    expect(x(0)).toBe(0);
    expect(x(5)).toBe(100);
    expect(x(10)).toBe(200);
    const y = escalaLinear([100, 200], [300, 0]);
    expect(y(100)).toBe(300);
    expect(y(150)).toBe(150);
    expect(y(200)).toBe(0);
  });

  it("domínio de um valor só: meio da faixa", () => {
    expect(escalaLinear([5, 5], [0, 100])(5)).toBe(50);
  });

  it("extremos ignoram NaN e listas vazias", () => {
    expect(extremos([3, 1, NaN], [], [7])).toEqual([1, 7]);
    expect(extremos([], [NaN])).toBeNull();
  });
});

describe("eixo dos valores", () => {
  it("passo redondo", () => {
    expect(passoRedondo(100, 4)).toBe(25);
    expect(passoRedondo(9, 4)).toBe(2.5);
    expect(passoRedondo(0.03, 3)).toBe(0.01);
    expect(passoRedondo(130_000, 4)).toBe(50_000);
  });

  it("domínio com folga e marcas dentro dele, múltiplos do passo", () => {
    const { dominio, marcas } = eixoValores(30, 42);
    expect(dominio[0]).toBeLessThan(30);
    expect(dominio[1]).toBeGreaterThan(42);
    expect(marcas.length).toBeGreaterThanOrEqual(3);
    for (const m of marcas) {
      expect(m).toBeGreaterThanOrEqual(dominio[0]);
      expect(m).toBeLessThanOrEqual(dominio[1]);
    }
    expect(marcas).toEqual([30, 35, 40]);
  });

  it("valor constante não quebra", () => {
    const { dominio, marcas } = eixoValores(50, 50);
    expect(dominio[0]).toBeLessThan(50);
    expect(dominio[1]).toBeGreaterThan(50);
    expect(marcas.length).toBeGreaterThan(0);
  });

  it("marcas sem lixo de ponto flutuante", () => {
    const { marcas } = eixoValores(0.1, 0.7);
    for (const m of marcas) expect(String(m).length).toBeLessThan(6);
  });
});

describe("eixo das datas", () => {
  it("2 anos de diário: marcas em meses, no 1º dia, ano novo vira o ano", () => {
    const marcas = marcasTempo(t("2024-12-04T00:00:00Z"), t("2026-12-04T00:00:00Z"), 6, 0);
    expect(marcas.length).toBeLessThanOrEqual(6);
    expect(marcas.length).toBeGreaterThanOrEqual(3);
    for (const m of marcas) expect(new Date(m.t).getUTCDate()).toBe(1);
    expect(marcas.map((m) => m.texto)).toContain("2026");
  });

  it("1 mês: marcas em dias, dd/mm", () => {
    const marcas = marcasTempo(t("2026-11-04T00:00:00Z"), t("2026-12-04T00:00:00Z"), 5, 0);
    expect(marcas.length).toBeLessThanOrEqual(5);
    for (const m of marcas) expect(m.texto).toMatch(/^\d{2}\/\d{2}$/);
  });

  it("um dia em horário de Brasília: horas cheias de Brasília", () => {
    const marcas = marcasTempo(t("2026-12-04T13:00:00Z"), t("2026-12-04T21:00:00Z"), 5);
    expect(marcas[0]).toEqual({ t: t("2026-12-04T15:00:00Z"), texto: "12h" });
    for (const m of marcas) expect(m.texto).toMatch(/^\d{1,2}h$/);
  });

  it("anos: muitos anos viram marcas de ano em ano ou mais", () => {
    const marcas = marcasTempo(t("2013-01-01T00:00:00Z"), t("2026-12-04T00:00:00Z"), 6, 0);
    expect(marcas.length).toBeLessThanOrEqual(6);
    for (const m of marcas) expect(m.texto).toMatch(/^\d{4}$/);
  });

  it("intervalo vazio: nenhuma marca", () => {
    expect(marcasTempo(10, 10, 5)).toEqual([]);
  });

  it("texto do tooltip", () => {
    expect(textoData(t("2026-12-04T00:00:00Z"), true)).toBe("04/12/2026");
    expect(textoData(t("2026-12-04T17:05:00Z"), false)).toBe("04/12/2026 14:05");
  });
});

describe("pontos", () => {
  const pontos: PontoGrafico[] = [
    { t: 0, v: 10 },
    { t: 100, v: 12 },
    { t: 200, v: 9 },
    { t: 300, v: 15 },
  ];

  it("ponto mais próximo", () => {
    expect(indiceMaisProximo(pontos, -50)).toBe(0);
    expect(indiceMaisProximo(pontos, 140)).toBe(1);
    expect(indiceMaisProximo(pontos, 160)).toBe(2);
    expect(indiceMaisProximo(pontos, 999)).toBe(3);
    expect(indiceMaisProximo([], 5)).toBe(-1);
  });

  it("variação do intervalo, em qualquer ordem", () => {
    const v = variacaoIntervalo(pontos, 3, 0)!;
    expect(v.inicio.v).toBe(10);
    expect(v.fim.v).toBe(15);
    expect(v.diferenca).toBe(5);
    expect(v.pct).toBeCloseTo(50);
    const queda = variacaoIntervalo(pontos, 1, 2)!;
    expect(queda.diferenca).toBe(-3);
    expect(queda.pct).toBeCloseTo(-25);
  });

  it("variação com início zero não divide por zero", () => {
    expect(variacaoIntervalo([{ t: 0, v: 0 }, { t: 1, v: 5 }], 0, 1)?.pct).toBeNull();
    expect(variacaoIntervalo(pontos, 0, 9)).toBeNull();
  });

  it("caminhos da linha e da área", () => {
    const x = (tt: number) => tt / 10;
    const y = (v: number) => 100 - v;
    expect(caminhoLinha(pontos.slice(0, 2), x, y)).toBe("M0.0,90.0 L10.0,88.0");
    expect(caminhoArea(pontos.slice(0, 2), x, y, 100)).toBe("M0.0,90.0 L10.0,88.0 L10.0,100 L0.0,100 Z");
  });

  it("converte linhas do banco", () => {
    expect(pontosDiarios([{ data: "2026-12-04", fechamento: 40 }])).toEqual([{ t: t("2026-12-04T00:00:00Z"), v: 40 }]);
    expect(pontosHistorico([{ ts: "2026-12-04T17:00:00Z", preco: 1 }])).toEqual([{ t: t("2026-12-04T17:00:00Z"), v: 1 }]);
  });
});
