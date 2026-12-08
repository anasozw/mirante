import { describe, expect, it } from "vitest";
import { coberturaJuros, converter, logoValido, lpaDozeMeses, lucrosAnuais, type ResultadoBrapi } from "./brapi";
import petr4 from "./__fixtures__/brapi-PETR4.json";
import itub4 from "./__fixtures__/brapi-ITUB4.json";
import mglu3 from "./__fixtures__/brapi-MGLU3.json";
import { anosComLucro, calcularResiliencia, ehFinanceira, razaoDividendoEstresse } from "../../src/lib/resiliencia";
import {
  anosDividendos,
  dataBrasilia,
  dividendosPorAno,
  dpa12m,
  fechamentosDiarios,
  liquidezMedia2m,
  payout,
  periodoHistorico,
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

// ---------------------------------------------------------------- rodada 2 (respostas reais em __fixtures__)


const resultado = (j: unknown) => (j as { results: ResultadoBrapi[] }).results[0];
const HOJE = new Date("2026-12-08T18:00:00Z");

describe("converter com módulos (08/12/2026)", () => {
  it("PETR4: indicadores, DRE e logo", () => {
    const d = converter(resultado(petr4), "teste");
    expect(d.roe).toBeCloseTo(27.8228, 3);
    expect(d.ebitda).toBe(289_816_000_000);
    expect(d.divida_liquida).toBe(362_505_000_000 - 62_636_000_000);
    expect(d.liquidez_corrente).toBeCloseTo(0.898, 3);
    expect(d.cobertura_juros).toBeCloseTo(145_628 / 3_315, 3);
    expect(d.patrimonio_liquido).toBeGreaterThan(4e11);
    expect(d.valor_mercado).toBeGreaterThan(5e11);
    expect(d.logo_url).toBe("https://icons.brapi.dev/icons/PETR4.svg");
    expect(anosComLucro(d.lucros)).toBe(9); // prejuízo em 2016
  });

  it("ITUB4 (banco): sem EBITDA, EBIT nem dívida → financeira", () => {
    const d = converter(resultado(itub4), "teste");
    expect(d.ebitda).toBeNull();
    expect(d.cobertura_juros).toBeNull();
    expect(d.divida_liquida).toBeNull();
    expect(ehFinanceira(d)).toBe(true);
    expect(anosComLucro(d.lucros)).toBe(10);
  });

  it("MGLU3: lucro 12m negativo, cobertura < 1", () => {
    const d = converter(resultado(mglu3), "teste");
    expect(d.lucro_liquido).toBeLessThan(0);
    expect(d.cobertura_juros).toBeLessThan(1);
    expect(ehFinanceira(d)).toBe(false);
    const r = calcularResiliencia({
      ...d,
      anos_lucro: anosComLucro(d.lucros),
      razao_dividendo_estresse: razaoDividendoEstresse(d.lucros, dividendosPorAno(juntarProventos(d.proventos))),
      financeira: false,
    });
    expect(r.partes.cobertura_juros).toBe(0);
    expect(r.nota).not.toBeNull();
  });
});

describe("funções da DRE e do logo", () => {
  it("lucrosAnuais ignora trimestres e linhas sem lucro", () => {
    expect(
      lucrosAnuais([
        { type: "yearly", endDate: "2025-12-31", netIncome: 5 },
        { type: "quarterly", endDate: "2025-09-30", netIncome: 1 },
        { type: "yearly", endDate: "2024-12-31", netIncome: null },
      ]),
    ).toEqual([{ ano: 2025, lucro: 5 }]);
  });

  it("coberturaJuros usa o ano mais novo e a despesa em módulo", () => {
    expect(
      coberturaJuros([
        { endDate: "2024-12-31", ebit: 1, financialExpenses: -1 },
        { endDate: "2025-12-31", ebit: 10, financialExpenses: -4 },
      ]),
    ).toBe(2.5);
    expect(coberturaJuros([{ endDate: "2025-12-31", ebit: 10, interestExpense: -2, financialExpenses: -4 }])).toBe(5);
    expect(coberturaJuros([{ endDate: "2025-12-31", ebit: 10, financialExpenses: 0 }])).toBeNull();
    expect(coberturaJuros(null)).toBeNull();
  });

  it("logoValido recusa o logo genérico da brapi", () => {
    expect(logoValido("https://icons.brapi.dev/icons/BRAPI.svg")).toBeNull();
    expect(logoValido("http://x/a.svg")).toBeNull();
    expect(logoValido(null)).toBeNull();
  });
});

describe("histórico diário, liquidez e payout", () => {
  const pontos: PontoPreco[] = [
    { date: Date.parse("2026-12-08T03:00:00Z") / 1000, close: 40.41, volume: 100 },
    { date: Date.parse("2026-12-05T03:00:00Z") / 1000, close: 42, volume: 200 },
    { date: Date.parse("2026-12-04T03:00:00Z") / 1000, close: null },
    { date: Date.parse("2026-09-01T03:00:00Z") / 1000, close: 30, volume: 1000 },
  ];

  it("fechamentosDiarios: ordem de data, sem nulos, a partir do último gravado", () => {
    expect(fechamentosDiarios(pontos)).toEqual([
      { data: "2026-09-01", fechamento: 30 },
      { data: "2026-12-05", fechamento: 42 },
      { data: "2026-12-08", fechamento: 40.41 },
    ]);
    expect(fechamentosDiarios(pontos, "2026-12-05").map((p) => p.data)).toEqual(["2026-12-05", "2026-12-08"]);
  });

  it("liquidezMedia2m: média de preço × volume dos últimos 61 dias", () => {
    expect(liquidezMedia2m(pontos, HOJE)).toBe(Math.round((4041 + 8400) / 2));
    expect(liquidezMedia2m([], HOJE)).toBeNull();
  });

  it("payout: só com LPA positivo", () => {
    expect(payout(2, 4)).toBe(50);
    expect(payout(1, -0.5)).toBeNull();
    expect(payout(null, 2)).toBeNull();
  });

  it("periodoHistorico: 5 anos na primeira vez, depois só o buraco", () => {
    expect(periodoHistorico(null, HOJE)).toBe("5y");
    expect(periodoHistorico("2026-12-07", HOJE)).toBe("5d");
    expect(periodoHistorico("2026-11-20", HOJE)).toBe("1mo");
    expect(periodoHistorico("2026-10-01", HOJE)).toBe("3mo");
    expect(periodoHistorico("2026-03-01", HOJE)).toBe("1y");
    expect(periodoHistorico("2025-01-01", HOJE)).toBe("5y");
    expect(periodoHistorico("2026-12-07", HOJE, "1y")).toBe("1y");
  });

  it("dividendosPorAno soma pela data-com", () => {
    expect(
      dividendosPorAno([
        { data_com: "2025-03-01", valor: 1, tipo: "dividendo" },
        { data_com: "2025-09-01", valor: 0.5, tipo: "jcp" },
        { data_com: "2024-03-01", valor: 2, tipo: "dividendo" },
      ]),
    ).toEqual([
      { ano: 2025, valor: 1.5 },
      { ano: 2024, valor: 2 },
    ]);
  });
});
