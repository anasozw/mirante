import { describe, expect, it, vi } from "vitest";
import n225 from "./__fixtures__/yahoo-diario-n225-1mo.json";
import {
  faixaPedido,
  mapearYahooDiario,
  pontosNovos,
  rodadaDiario,
  variacaoDias,
  type DependenciasDiario,
  type PontoDiarioNovo,
} from "./diario";
import { simboloYahoo } from "./yahoo";

vi.mock("../comum", async (original) => ({
  ...(await original<typeof import("../comum")>()),
  logar: () => {},
  logarAviso: () => {},
}));

const p = (data: string, fechamento: number): PontoDiarioNovo => ({ ativo_id: "X", data, fechamento });

describe("mapearYahooDiario", () => {
  it("converte as barras do Nikkei com a data do pregão em Tóquio, em ordem", () => {
    const pontos = mapearYahooDiario(n225, "N225");
    const r = n225.chart.result[0];
    expect(pontos.length).toBe(r.indicators.quote[0].close.filter((c) => c !== null).length);
    expect(pontos.every((x) => x.ativo_id === "N225" && x.fechamento > 0)).toBe(true);
    const datas = pontos.map((x) => x.data);
    expect([...datas].sort()).toEqual(datas);
    expect(new Set(datas).size).toBe(datas.length);
    // 1796688000 = 2026-12-08 00:00 UTC = 2026-12-08 9h em Tóquio
    expect(pontos.at(-1)).toEqual({ ativo_id: "N225", data: "2026-12-08", fechamento: 60012.328125 });
  });

  it("usa o fuso da bolsa: barras da noite em Toronto ficam no dia local, não no dia UTC", () => {
    // 2026-12-07 23:30 UTC (= 18h30 em Toronto, -5 h) e 2026-12-08 03:00 UTC (= 22h do dia 7): mesmo dia
    const resp = {
      chart: {
        result: [
          {
            meta: { gmtoffset: -18000 },
            timestamp: [1796686200, 1796698800],
            indicators: { quote: [{ close: [10, 11] }] },
          },
        ],
      },
    };
    expect(mapearYahooDiario(resp, "GSPTSE")).toEqual([{ ativo_id: "GSPTSE", data: "2026-12-07", fechamento: 11 }]);
  });

  it("pula fechamento nulo, zero ou ausente e resposta vazia", () => {
    const resp = {
      chart: { result: [{ timestamp: [1796601600, 1796688000], indicators: { quote: [{ close: [null, 0] }] } }] },
    };
    expect(mapearYahooDiario(resp, "X")).toEqual([]);
    expect(mapearYahooDiario({}, "X")).toEqual([]);
  });
});

describe("variacaoDias", () => {
  const serie = [p("2025-12-01", 100), p("2026-11-01", 110), p("2026-11-15", 120), p("2026-12-01", 132)];

  it("compara o último com o fechamento de N dias atrás (ou o mais próximo antes)", () => {
    expect(variacaoDias(serie, 30)).toBe(20); // base 2026-11-01
    expect(variacaoDias(serie, 365)).toBe(32); // base 2025-12-01
  });

  it("null quando a série não chega tão longe", () => {
    expect(variacaoDias(serie, 400)).toBeNull();
    expect(variacaoDias([p("2026-12-01", 1)], 30)).toBeNull();
    expect(variacaoDias([], 30)).toBeNull();
  });
});

describe("primeira carga e dias novos", () => {
  const serie = [p("2026-12-03", 1), p("2026-12-04", 2), p("2026-12-07", 3)];

  it("sem nada no banco pede 5 anos e grava tudo; com dados, 2 anos e só do último dia em diante", () => {
    expect(faixaPedido(null)).toBe("5y");
    expect(faixaPedido("2026-12-04")).toBe("2y");
    expect(pontosNovos(serie, null)).toHaveLength(3);
    expect(pontosNovos(serie, "2026-12-04").map((x) => x.data)).toEqual(["2026-12-04", "2026-12-07"]);
  });
});

describe("rodadaDiario", () => {
  function dependencias(ultimas: Record<string, string | null>, falha?: string) {
    const gravados: PontoDiarioNovo[] = [];
    const variacoes: string[] = [];
    const faixas: string[] = [];
    const dep: DependenciasDiario = {
      carregarIds: async () => Object.keys(ultimas),
      ultimaData: async (id) => ultimas[id],
      buscarSerie: async (id, faixa) => {
        if (id === falha) throw new Error("rede");
        faixas.push(`${id}:${faixa}`);
        return [p("2026-12-04", 1), p("2026-12-07", 2)].map((x) => ({ ...x, ativo_id: id }));
      },
      gravarPontos: async (linhas) => void gravados.push(...linhas),
      gravarVariacoes: async (id) => void variacoes.push(id),
    };
    return { dep, gravados, variacoes, faixas };
  }

  it("carrega 5 anos de quem não tem nada, só os dias novos dos outros, e segue quando um falha", async () => {
    const { dep, gravados, variacoes, faixas } = dependencias({ SPX: null, DAX: "2026-12-07", FTSE: null }, "FTSE");
    const total = await rodadaDiario(dep);
    expect(faixas).toEqual(["SPX:5y", "DAX:2y"]);
    expect(gravados.map((x) => `${x.ativo_id} ${x.data}`)).toEqual(["SPX 2026-12-04", "SPX 2026-12-07", "DAX 2026-12-07"]);
    expect(total).toBe(3);
    expect(variacoes).toEqual(["SPX", "DAX"]);
  });
});

describe("simboloYahoo de ações novas", () => {
  it("aceita tickers da B3 com dígito no meio (B3SA3) e recusa o resto", () => {
    expect(simboloYahoo("EGIE3")).toBe("EGIE3.SA");
    expect(simboloYahoo("B3SA3")).toBe("B3SA3.SA");
    expect(simboloYahoo("AAPL")).toBeUndefined();
  });
});
