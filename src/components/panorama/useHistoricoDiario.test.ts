import { describe, expect, it } from "vitest";
import { mesesAntes, recortarPeriodo } from "./useHistoricoDiario";

describe("mesesAntes", () => {
  it("volta N meses, ajustando o dia em mês curto", () => {
    expect(mesesAntes("2026-12-08", 1)).toBe("2026-11-08");
    expect(mesesAntes("2026-12-08", 60)).toBe("2021-12-08");
    expect(mesesAntes("2026-03-31", 1)).toBe("2026-02-28");
    expect(mesesAntes("2026-01-15", 6)).toBe("2025-07-15");
  });
});

describe("recortarPeriodo", () => {
  const serie = ["2021-12-01", "2025-12-08", "2026-06-08", "2026-11-07", "2026-11-08", "2026-12-08"].map((data) => ({ data }));

  it("conta a partir do último ponto", () => {
    expect(recortarPeriodo(serie, "1M").map((p) => p.data)).toEqual(["2026-11-08", "2026-12-08"]);
    expect(recortarPeriodo(serie, "6M")).toHaveLength(4);
    expect(recortarPeriodo(serie, "1A")).toHaveLength(5);
    expect(recortarPeriodo(serie, "5A")).toHaveLength(5);
    expect(recortarPeriodo([], "1A")).toEqual([]);
  });
});
