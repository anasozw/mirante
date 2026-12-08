import { describe, expect, it } from "vitest";
import chart from "./__fixtures__/yahoo-PETR4.json";
import { fechamentosDiarios } from "./calculos";
import { converterChart, simboloYahooB3, type RespostaChart } from "./yahoo";

describe("yahoo (histórico diário da B3)", () => {
  it("símbolos: índices pelo mapa, ações e ETFs com .SA", () => {
    expect(simboloYahooB3("IBOV")).toBe("^BVSP");
    expect(simboloYahooB3("IBXL")).toBe("^IBX50");
    expect(simboloYahooB3("PETR4")).toBe("PETR4.SA");
    expect(simboloYahooB3("BOVA11")).toBe("BOVA11.SA");
  });

  it("converte a resposta real (PETR4, 08/12/2026) em um fechamento por dia", () => {
    const pontos = converterChart(chart as RespostaChart);
    expect(pontos).toHaveLength(30);
    const dias = fechamentosDiarios(pontos);
    expect(dias).toHaveLength(30);
    expect(dias.at(-1)!.data).toBe("2026-12-08");
    expect(pontos.every((p) => (p.close ?? 0) > 0)).toBe(true);
  });

  it("ignora fechamento nulo e resposta vazia", () => {
    const r: RespostaChart = {
      chart: { result: [{ timestamp: [1, 2], indicators: { quote: [{ close: [null, 10], volume: [5, 6] }] } }] },
    };
    expect(converterChart(r)).toEqual([{ date: 2, close: 10, volume: 6 }]);
    expect(converterChart({})).toEqual([]);
  });
});
