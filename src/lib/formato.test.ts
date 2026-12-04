import { describe, expect, it } from "vitest";
import { VAZIO, brl, compacto, dataBr, haQuanto, hora, num, pct, usd } from "./formato";

describe("num", () => {
  it("usa ponto no milhar e vírgula no decimal", () => {
    expect(num(128450.3)).toBe("128.450,30");
    expect(num(1234567.891, 3)).toBe("1.234.567,891");
  });
  it("respeita as casas", () => {
    expect(num(5.4231, 4)).toBe("5,4231");
    expect(num(96300, 0)).toBe("96.300");
    expect(num(2.005, 1)).toBe("2,0");
  });
  it("não mostra -0", () => {
    expect(num(-0.001)).toBe("0,00");
    expect(num(-0)).toBe("0,00");
  });
  it("valor ausente vira traço", () => {
    expect(num(null)).toBe(VAZIO);
    expect(num(undefined)).toBe(VAZIO);
    expect(num(Number.NaN)).toBe(VAZIO);
    expect(num(Number.POSITIVE_INFINITY)).toBe(VAZIO);
  });
});

describe("brl", () => {
  it("formata reais", () => {
    expect(brl(36.6666)).toBe("R$ 36,67");
    expect(brl(1234.5)).toBe("R$ 1.234,50");
    expect(brl(0)).toBe("R$ 0,00");
  });
  it("negativo com sinal antes do símbolo", () => {
    expect(brl(-12.3)).toBe("-R$ 12,30");
  });
  it("ausente", () => {
    expect(brl(null)).toBe(VAZIO);
  });
});

describe("usd", () => {
  it("formata dólares", () => {
    expect(usd(96300, 0)).toBe("US$ 96.300");
    expect(usd(0.41, 4)).toBe("US$ 0,4100");
  });
});

describe("pct", () => {
  it("põe + nos positivos", () => {
    expect(pct(0.8)).toBe("+0,80%");
    expect(pct(22.4, 1)).toBe("+22,4%");
  });
  it("negativos e zero", () => {
    expect(pct(-1.1)).toBe("-1,10%");
    expect(pct(0)).toBe("0,00%");
    expect(pct(-0.001)).toBe("0,00%");
  });
  it("sem sinal", () => {
    expect(pct(57.8, 1, { sinal: false })).toBe("57,8%");
  });
  it("ausente", () => {
    expect(pct(null)).toBe(VAZIO);
  });
});

describe("compacto", () => {
  it("abrevia", () => {
    expect(compacto(1.905e12)).toBe("1,91 tri");
    expect(compacto(435e9, 0)).toBe("435 bi");
    expect(compacto(2_500_000, 1)).toBe("2,5 mi");
    expect(compacto(-3_000, 0)).toBe("-3 mil");
    expect(compacto(999)).toBe("999,00");
  });
});

describe("hora e data", () => {
  it("hora em Brasília", () => {
    expect(hora("2026-03-10T17:03:22Z")).toBe("14:03:22");
  });
  it("data de coluna date sem fuso", () => {
    expect(dataBr("2025-01-02")).toBe("02/01/2025");
  });
  it("data de timestamp em Brasília", () => {
    expect(dataBr("2026-03-10T02:00:00Z")).toBe("09/03/2026");
  });
  it("inválida", () => {
    expect(hora("xyz")).toBe(VAZIO);
  });
});

describe("haQuanto", () => {
  const agora = new Date("2026-03-10T12:00:00Z");
  it("escalas", () => {
    expect(haQuanto("2026-03-10T11:59:30Z", agora)).toBe("agora");
    expect(haQuanto("2026-03-10T11:55:00Z", agora)).toBe("há 5 min");
    expect(haQuanto("2026-03-10T09:00:00Z", agora)).toBe("há 3 h");
    expect(haQuanto("2026-03-09T11:00:00Z", agora)).toBe("há 1 dia");
    expect(haQuanto("2026-03-07T11:00:00Z", agora)).toBe("há 3 dias");
  });
});
