import { describe, expect, it } from "vitest";
import { converter, lpaDozeMeses } from "./brapi";
import {
  anosDividendos,
  dataBrasilia,
  dpa12m,
  juntarProventos,
  tipoProvento,
  volatilidadeAnual,
  type PontoPreco,
  type Provento,
} from "./calculos";

const AGORA = new Date("2026-12-04T15:00:00Z");

const dividendo = (data_com: string, valor: number, tipo: Provento["tipo"] = "dividendo"): Provento => ({
  data_com,
  valor,
  tipo,
});

describe("dataBrasilia", () => {
  it("usa o fuso de Brasília", () => {
    // 03:00 UTC é meia-noite em Brasília: o dia é o mesmo
    expect(dataBrasilia(new Date("2026-12-07T03:00:00.000Z"))).toBe("2026-12-07");
    // 01:00 UTC ainda é o dia anterior em Brasília
    expect(dataBrasilia(new Date("2026-12-07T01:00:00.000Z"))).toBe("2026-12-06");
  });
});

describe("tipoProvento", () => {
  it("JCP vira jcp; o resto, dividendo", () => {
    expect(tipoProvento("JCP")).toBe("jcp");
    expect(tipoProvento("Juros sobre capital próprio")).toBe("jcp");
    expect(tipoProvento("DIVIDENDO")).toBe("dividendo");
    expect(tipoProvento("RENDIMENTO")).toBe("dividendo");
    expect(tipoProvento(null)).toBe("dividendo");
  });
});

describe("juntarProventos", () => {
  it("soma a mesma data-com e tipo, descarta zero e ordena do mais novo", () => {
    const r = juntarProventos([
      dividendo("2026-03-10", 0.3),
      dividendo("2026-06-10", 0.2),
      dividendo("2026-06-10", 0.1),
      dividendo("2026-06-10", 0.4, "jcp"),
      dividendo("2026-09-10", 0),
    ]);
    expect(r).toEqual([
      dividendo("2026-06-10", 0.3),
      dividendo("2026-06-10", 0.4, "jcp"),
      dividendo("2026-03-10", 0.3),
    ]);
  });
});

describe("dpa12m", () => {
  it("soma dividendos e JCP com data-com nos últimos 12 meses", () => {
    const lista = [
      dividendo("2026-11-20", 0.55),
      dividendo("2026-08-20", 0.55, "jcp"),
      dividendo("2026-05-20", 0.55),
      dividendo("2025-12-05", 0.55), // 364 dias atrás: entra
      dividendo("2025-12-03", 9), // mais de um ano: fica fora
      dividendo("2026-12-07", 9), // anunciado, data-com no futuro: fica fora
    ];
    expect(dpa12m(lista, AGORA)).toBeCloseTo(2.2, 10);
  });

  it("sem proventos dá 0", () => {
    expect(dpa12m([], AGORA)).toBe(0);
  });
});

describe("anosDividendos", () => {
  it("conta janelas de 12 meses com pagamento, até 10", () => {
    const lista = [
      dividendo("2026-11-01", 1), // janela 0
      dividendo("2026-01-01", 1), // janela 0 de novo
      dividendo("2025-06-01", 1), // janela 1
      dividendo("2022-06-01", 1), // janela 4
      dividendo("2017-06-01", 1), // janela 9
      dividendo("2016-06-01", 1), // janela 10: fora
      dividendo("2027-01-01", 1), // futuro: fora
    ];
    expect(anosDividendos(lista, AGORA)).toBe(4);
  });

  it("pagou todo ano: 10", () => {
    const lista = Array.from({ length: 15 }, (_, i) => dividendo(`${2026 - i}-06-15`, 1));
    expect(anosDividendos(lista, AGORA)).toBe(10);
  });

  it("nunca pagou: 0", () => {
    expect(anosDividendos([], AGORA)).toBe(0);
  });
});

describe("volatilidadeAnual", () => {
  const diaSeg = 86_400;
  const inicio = AGORA.getTime() / 1000 - 300 * diaSeg;
  const serie = (retornos: number[]): PontoPreco[] => {
    let p = 100;
    const pontos: PontoPreco[] = [{ date: inicio, close: p }];
    retornos.forEach((r, i) => {
      p *= 1 + r;
      pontos.push({ date: inicio + (i + 1) * diaSeg, close: p });
    });
    return pontos;
  };

  it("desvio padrão dos retornos diários × √252, em %", () => {
    // retornos alternando +1% e −1%: média 0, desvio amostral = 0,01 × √(n/(n−1))
    const n = 100;
    const retornos = Array.from({ length: n }, (_, i) => (i % 2 ? -0.01 : 0.01));
    const esperado = 0.01 * Math.sqrt(n / (n - 1)) * Math.sqrt(252) * 100;
    expect(volatilidadeAnual(serie(retornos), AGORA)).toBeCloseTo(esperado, 3);
  });

  it("preço constante: 0", () => {
    expect(volatilidadeAnual(serie(Array(30).fill(0)), AGORA)).toBe(0);
  });

  it("usa o preço ajustado quando existe e ignora a ordem de chegada", () => {
    const pontos = serie(Array.from({ length: 40 }, (_, i) => (i % 2 ? -0.02 : 0.02)));
    const comAjuste = pontos.map((p) => ({ ...p, close: 1, adjustedClose: p.close }));
    expect(volatilidadeAnual(comAjuste.reverse(), AGORA)).toBeCloseTo(volatilidadeAnual(pontos, AGORA) ?? -1, 6);
  });

  it("ignora pontos de mais de um ano e devolve null com poucos dados", () => {
    const antigos: PontoPreco[] = Array.from({ length: 50 }, (_, i) => ({
      date: AGORA.getTime() / 1000 - (400 + i) * diaSeg,
      close: 100 + (i % 2),
    }));
    expect(volatilidadeAnual(antigos, AGORA)).toBeNull();
    expect(volatilidadeAnual(serie([0.01, -0.01, 0.02]), AGORA)).toBeNull();
  });
});

describe("converter (resposta da brapi)", () => {
  it("lê LPA, VPA e proventos", () => {
    const d = converter(
      {
        symbol: "PETR4",
        earningsPerShare: 10.89,
        defaultKeyStatistics: { bookValue: 39.158, trailingEps: 10.8948 },
        historicalDataPrice: [{ date: 1764856800, close: 41.2, adjustedClose: 41.2 }],
        dividendsData: {
          cashDividends: [
            { rate: 0.47, label: "JCP", lastDatePrior: "2026-12-07T03:00:00.000Z", paymentDate: null },
            { rate: 0.3, label: "DIVIDENDO", lastDatePrior: null, paymentDate: "2026-08-21T03:00:00.000Z" },
            { rate: 0, label: "DIVIDENDO", lastDatePrior: "2026-05-01T03:00:00.000Z" },
            { rate: 0.2, label: "DIVIDENDO" },
          ],
        },
      },
      "teste",
    );
    expect(d.lpa).toBe(10.8948);
    expect(d.vpa).toBe(39.158);
    expect(d.historico).toHaveLength(1);
    expect(d.proventos).toEqual([
      { data_com: "2026-12-07", valor: 0.47, tipo: "jcp" },
      { data_com: "2026-08-21", valor: 0.3, tipo: "dividendo" },
    ]);
  });

  it("sem módulos: LPA do campo simples e VPA nulo", () => {
    const d = converter({ symbol: "MGLU3", earningsPerShare: -0.12 }, "teste");
    expect(d).toMatchObject({ lpa: -0.12, vpa: null, historico: [], proventos: [] });
  });
});

describe("lpaDozeMeses", () => {
  it("lucro de 12 meses ÷ ações (VALE3 em dez/2026: 2,188 bi ÷ 4,439 bi)", () => {
    const lpa = lpaDozeMeses({ netIncomeToCommon: 2_188_000_000, sharesOutstanding: 4_439_159_764, trailingEps: 9 });
    expect(lpa).toBeCloseTo(0.4929, 4);
  });

  it("sem lucro ou ações, usa o trailingEps", () => {
    expect(lpaDozeMeses({ trailingEps: 10.89, sharesOutstanding: 0 })).toBe(10.89);
    expect(lpaDozeMeses({ netIncomeToCommon: 1e9 })).toBeNull();
    expect(lpaDozeMeses(null)).toBeNull();
  });
});
