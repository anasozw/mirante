import { describe, expect, it } from "vitest";
import { historicoExemplo } from "@/dados-exemplo";
import { agruparHistorico } from "./useHistorico";

describe("agruparHistorico", () => {
  it("agrupa por ativo em ordem de horário", () => {
    const h = agruparHistorico([...historicoExemplo()].reverse());
    expect(h.IBOV).toHaveLength(24);
    expect(h.IBOV.at(-1)).toBe(128450.3);
  });

  it("amostra quando tem pontos demais", () => {
    const pontos = Array.from({ length: 1000 }, (_, i) => ({
      ativo_id: "X",
      ts: new Date(i * 60_000).toISOString(),
      preco: i,
    }));
    const h = agruparHistorico(pontos, 50);
    expect(h.X).toHaveLength(50);
    expect(h.X[0]).toBe(0);
    expect(h.X.at(-1)).toBe(999);
  });
});
