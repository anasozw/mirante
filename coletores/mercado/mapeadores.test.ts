import { describe, expect, it } from "vitest";
import bcbDolar from "./__fixtures__/bcb-dolar.json";
import bcbSelic from "./__fixtures__/bcb-selic.json";
import brapiQuote from "./__fixtures__/brapi-quote.json";
import yahooBrl from "./__fixtures__/yahoo-chart-brl.json";
import yahooErro from "./__fixtures__/yahoo-chart-erro.json";
import yahooGspc from "./__fixtures__/yahoo-chart-gspc.json";
import yahooTio1d from "./__fixtures__/yahoo-chart-tio-1d.json";
import yahooTio1mo from "./__fixtures__/yahoo-chart-tio-1mo.json";
import { mapearSelic, mapearSgs } from "./bcb";
import { mapearBrapi } from "./brapi";
import { ativosExemplo } from "../../src/dados-exemplo/ativos";
import { mapearYahoo, mapearYahooBarras, simboloYahoo } from "./yahoo";

// dia em que as fixtures foram salvas
const DIA_FIXTURES = new Date("2026-12-04T16:30:00Z");

describe("mapearBrapi", () => {
  const ids = ["IBOV", "IFIX", "PETR4", "BOVA11"];

  it("converte todos os ativos pedidos, inclusive ^BVSP → IBOV e IFIX.SA → IFIX", () => {
    const r = mapearBrapi(brapiQuote, ids);
    expect(r.map((c) => c.ativo_id).sort()).toEqual([...ids].sort());
    const ibov = brapiQuote.results.find((x) => x.symbol === "^BVSP")!;
    expect(r.find((c) => c.ativo_id === "IBOV")).toEqual({
      ativo_id: "IBOV",
      preco: ibov.regularMarketPrice,
      var_dia: ibov.regularMarketChangePercent,
    });
  });

  it("ignora símbolos que não foram pedidos", () => {
    expect(mapearBrapi(brapiQuote, ["PETR4"]).map((c) => c.ativo_id)).toEqual(["PETR4"]);
  });

  it("ignora preço ausente e calcula a variação pelo fechamento anterior se faltar", () => {
    const r = mapearBrapi(
      {
        results: [
          { symbol: "VALE3", regularMarketPrice: null },
          { symbol: "ITUB4", regularMarketPrice: 110, regularMarketPreviousClose: 100 },
        ],
      },
      ["VALE3", "ITUB4"],
    );
    expect(r).toHaveLength(1);
    expect(r[0].ativo_id).toBe("ITUB4");
    expect(r[0].var_dia).toBeCloseTo(10);
  });

  it("resposta vazia vira lista vazia", () => {
    expect(mapearBrapi({}, ids)).toEqual([]);
  });
});

describe("mapearYahoo", () => {
  it("lê preço e variação do índice", () => {
    expect(mapearYahoo(yahooGspc, "SPX", DIA_FIXTURES)).toEqual({
      ativo_id: "SPX",
      preco: yahooGspc.chart.result[0].meta.regularMarketPrice,
      var_dia: yahooGspc.chart.result[0].meta.regularMarketChangePercent,
    });
  });

  it("lê moeda", () => {
    const c = mapearYahoo(yahooBrl, "USDBRL", DIA_FIXTURES);
    expect(c).toMatchObject({ ativo_id: "USDBRL" });
    expect(typeof c === "object" && c.preco).toBeGreaterThan(0);
  });

  it("calcula a variação pelo fechamento anterior se faltar", () => {
    const c = mapearYahoo({ chart: { result: [{ meta: { regularMarketPrice: 99, chartPreviousClose: 100 } }] } }, "X");
    expect(c).toMatchObject({ ativo_id: "X", preco: 99 });
    expect(typeof c === "object" && c.var_dia).toBeCloseTo(-1);
  });

  it("símbolo inexistente: sem preço", () => {
    expect(mapearYahoo(yahooErro, "X")).toBe("sem-preco");
  });

  it("minério (TIO=F): meta parado em 2021 é recusado", () => {
    expect(yahooTio1d.chart.result[0].meta.regularMarketChangePercent).toBeGreaterThan(20); // o erro original
    expect(mapearYahoo(yahooTio1d, "MINERIO", DIA_FIXTURES)).toBe("meta-velho");
  });

  it("minério: preço e variação pelas barras diárias", () => {
    const c = mapearYahooBarras(yahooTio1mo, "MINERIO", DIA_FIXTURES);
    const fech = yahooTio1mo.chart.result[0].indicators.quote[0].close.filter((x): x is number => x !== null);
    const [anterior, ultimo] = fech.slice(-2);
    expect(c?.preco).toBe(ultimo);
    expect(c?.var_dia).toBeCloseTo(((ultimo - anterior) / anterior) * 100);
    expect(Math.abs(c!.var_dia!)).toBeLessThan(5);
  });

  it("barras velhas demais: null", () => {
    expect(mapearYahooBarras(yahooTio1mo, "MINERIO", new Date("2027-02-01T00:00:00Z"))).toBeNull();
  });
});

describe("SGS do Banco Central", () => {
  it("cotação com variação contra o dia anterior", () => {
    const [ontem, hoje] = bcbDolar.map((p) => Number(p.valor));
    const c = mapearSgs(bcbDolar, "USDBRL");
    expect(c?.preco).toBe(hoje);
    expect(c?.var_dia).toBeCloseTo(((hoje - ontem) / ontem) * 100);
  });

  it("um ponto só: sem variação", () => {
    expect(mapearSgs([{ data: "01/12/2026", valor: "5.5" }], "USDBRL")).toEqual({
      ativo_id: "USDBRL",
      preco: 5.5,
      var_dia: null,
    });
  });

  it("Selic vira linha de indicadores", () => {
    const linha = mapearSelic(bcbSelic);
    expect(linha).toMatchObject({ chave: "selic", valor: Number(bcbSelic[0].valor), rotulo: "Selic meta (% a.a.)" });
  });

  it("resposta vazia: null", () => {
    expect(mapearSgs([], "USDBRL")).toBeNull();
    expect(mapearSelic([])).toBeNull();
  });
});

describe("simboloYahoo", () => {
  it("B3: índices pelo mapa, ações e ETFs com .SA", () => {
    expect(simboloYahoo("IBOV")).toBe("^BVSP");
    expect(simboloYahoo("IBXL")).toBe("^IBX50");
    expect(simboloYahoo("PETR4")).toBe("PETR4.SA");
    expect(simboloYahoo("BOVA11")).toBe("BOVA11.SA");
    expect(simboloYahoo("SPX")).toBe("^GSPC");
    expect(simboloYahoo("XYZ")).toBeUndefined();
  });

  it("todo ativo do seed do coletor de mercado tem símbolo no Yahoo (B3 inclusive)", () => {
    const doMercado = ativosExemplo.filter((a) => a.fonte === "yahoo" || a.fonte === "brapi");
    expect(doMercado.filter((a) => !simboloYahoo(a.id)).map((a) => a.id)).toEqual([]);
  });
});
