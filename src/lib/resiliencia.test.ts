import { describe, expect, it } from "vitest";
import { fundamentosExemplo } from "@/dados-exemplo";
import type { Fundamentos } from "@/types";
import {
  NAO_SE_APLICA,
  anosComLucro,
  calcularResiliencia,
  ehFinanceira,
  faixaResiliencia,
  notaResiliencia,
  parteCoberturaJuros,
  parteDividendoEstresse,
  parteEndividamento,
  parteEstabilidadeLucro,
  parteLiquidez,
  partesDaTela,
  razaoDividendoEstresse,
} from "./resiliencia";

describe("parteEndividamento (dívida líquida ÷ EBITDA)", () => {
  it("≤ 0 vale 100: caixa maior que a dívida", () => {
    expect(parteEndividamento(0, 10).nota).toBe(100);
    expect(parteEndividamento(-5, 10)).toMatchObject({ nota: 100, frase: "Tem mais caixa do que dívida" });
    // caixa líquido nem precisa de EBITDA
    expect(parteEndividamento(-5, null).nota).toBe(100);
  });

  it("≥ 4 vale 0, linear no meio", () => {
    expect(parteEndividamento(40, 10).nota).toBe(0);
    expect(parteEndividamento(90, 10).nota).toBe(0);
    expect(parteEndividamento(20, 10).nota).toBe(50);
    expect(parteEndividamento(12, 10)).toMatchObject({ nota: 70, frase: "Dívida líquida de 1,2× o EBITDA" });
  });

  it("dívida com EBITDA zero ou negativo vale 0", () => {
    expect(parteEndividamento(10, 0).nota).toBe(0);
    expect(parteEndividamento(10, -3).nota).toBe(0);
  });

  it("sem dado: null", () => {
    expect(parteEndividamento(null, 10).nota).toBeNull();
    expect(parteEndividamento(10, null).nota).toBeNull();
    expect(parteEndividamento(Number.NaN, 10).nota).toBeNull();
  });

  it("bancos e seguradoras: null com o motivo", () => {
    expect(parteEndividamento(10, 5, true)).toMatchObject({ nota: null, frase: NAO_SE_APLICA, aplica: false });
  });
});

describe("parteCoberturaJuros (EBIT ÷ despesa financeira)", () => {
  it("≥ 8 vale 100, ≤ 1 vale 0, linear no meio", () => {
    expect(parteCoberturaJuros(8).nota).toBe(100);
    expect(parteCoberturaJuros(44).nota).toBe(100);
    expect(parteCoberturaJuros(1).nota).toBe(0);
    expect(parteCoberturaJuros(0.5).nota).toBe(0);
    expect(parteCoberturaJuros(4.5).nota).toBe(50);
    expect(parteCoberturaJuros(4.5).frase).toBe("O lucro operacional paga 4,5× os juros");
  });

  it("EBIT negativo vale 0", () => {
    expect(parteCoberturaJuros(-2).nota).toBe(0);
  });

  it("sem dado ou financeira: null", () => {
    expect(parteCoberturaJuros(null).nota).toBeNull();
    expect(parteCoberturaJuros(5, true)).toMatchObject({ nota: null, aplica: false });
  });
});

describe("parteLiquidez (liquidez corrente)", () => {
  it("≥ 2 vale 100, ≤ 0,8 vale 0, linear no meio", () => {
    expect(parteLiquidez(2).nota).toBe(100);
    expect(parteLiquidez(3).nota).toBe(100);
    expect(parteLiquidez(0.8).nota).toBe(0);
    expect(parteLiquidez(0.5).nota).toBe(0);
    expect(parteLiquidez(1.4).nota).toBe(50);
    expect(parteLiquidez(0.9).frase).toBe("Tem R$ 0,90 a receber no curto prazo para cada R$ 1 a pagar");
  });

  it("sem dado ou financeira: null", () => {
    expect(parteLiquidez(undefined).nota).toBeNull();
    expect(parteLiquidez(1.5, true).aplica).toBe(false);
  });
});

describe("parteEstabilidadeLucro", () => {
  it("anos com lucro × 10, entre 0 e 100", () => {
    expect(parteEstabilidadeLucro(8)).toMatchObject({ nota: 80, frase: "Teve lucro em 8 dos últimos 10 anos" });
    expect(parteEstabilidadeLucro(0).nota).toBe(0);
    expect(parteEstabilidadeLucro(10).nota).toBe(100);
    expect(parteEstabilidadeLucro(12).nota).toBe(100);
    expect(parteEstabilidadeLucro(null).nota).toBeNull();
  });
});

describe("parteDividendoEstresse", () => {
  it("≥ 1 vale 100, 0 vale 0, proporcional no meio", () => {
    expect(parteDividendoEstresse(1).nota).toBe(100);
    expect(parteDividendoEstresse(1.7).nota).toBe(100);
    expect(parteDividendoEstresse(0)).toMatchObject({ nota: 0, frase: "No pior ano de lucro, não pagou dividendo" });
    expect(parteDividendoEstresse(0.35)).toMatchObject({
      nota: 35,
      frase: "No pior ano de lucro, pagou 35% da média dos dividendos",
    });
  });

  it("sem dividendos nos 10 anos: null", () => {
    expect(parteDividendoEstresse(null).nota).toBeNull();
  });
});

describe("anosComLucro", () => {
  it("conta só os 10 anos mais recentes", () => {
    const lucros = Array.from({ length: 12 }, (_, i) => ({ ano: 2025 - i, lucro: i >= 8 ? -1 : 5 }));
    // 2025..2018 com lucro (8), 2017 e 2016 com prejuízo; 2015 e 2014 ficam de fora
    expect(anosComLucro(lucros)).toBe(8);
  });

  it("lucro zero não conta; sem balanços: null", () => {
    expect(anosComLucro([{ ano: 2025, lucro: 0 }, { ano: 2024, lucro: 1 }])).toBe(1);
    expect(anosComLucro([])).toBeNull();
  });
});

describe("razaoDividendoEstresse", () => {
  const lucros = [
    { ano: 2025, lucro: 100 },
    { ano: 2024, lucro: 30 },
    { ano: 2023, lucro: -50 }, // pior ano
    { ano: 2022, lucro: 80 },
  ];

  it("dividendo do pior ano ÷ média dos anos", () => {
    const divs = [
      { ano: 2025, valor: 4 },
      { ano: 2024, valor: 2 },
      { ano: 2023, valor: 1 },
      { ano: 2022, valor: 3 },
    ];
    // média 2,5; pior ano pagou 1
    expect(razaoDividendoEstresse(lucros, divs)).toBeCloseTo(0.4, 10);
  });

  it("ano sem provento conta 0 (na média e no pior ano)", () => {
    expect(razaoDividendoEstresse(lucros, [{ ano: 2025, valor: 4 }])).toBe(0);
  });

  it("soma vários proventos do mesmo ano e ignora anos fora da janela", () => {
    const divs = [
      { ano: 2023, valor: 1 },
      { ano: 2023, valor: 1 },
      { ano: 2025, valor: 2 },
      { ano: 2010, valor: 100 },
    ];
    // média (2 + 0 + 2 + 0) / 4 = 1; pior ano 2 → 2
    expect(razaoDividendoEstresse(lucros, divs)).toBe(2);
  });

  it("nunca pagou ou sem lucros: null", () => {
    expect(razaoDividendoEstresse(lucros, [])).toBeNull();
    expect(razaoDividendoEstresse([], [{ ano: 2025, valor: 1 }])).toBeNull();
  });
});

describe("ehFinanceira", () => {
  it("lucro sem EBITDA, EBIT nem dívida líquida = banco ou seguradora", () => {
    expect(ehFinanceira({ ebitda: null, cobertura_juros: null, divida_liquida: null, lucro_liquido: 4e10 })).toBe(true);
    expect(ehFinanceira({ ebitda: 1, cobertura_juros: null, divida_liquida: null, lucro_liquido: 4e10 })).toBe(false);
    expect(ehFinanceira({ ebitda: null, cobertura_juros: null, divida_liquida: -2, lucro_liquido: 4e10 })).toBe(false);
  });

  it("sem dado nenhum não é financeira", () => {
    expect(ehFinanceira({ ebitda: null, cobertura_juros: null, lucro_liquido: null })).toBe(false);
  });
});

describe("notaResiliencia e calcularResiliencia", () => {
  it("média só das partes com nota", () => {
    expect(
      notaResiliencia({
        endividamento: null,
        cobertura_juros: null,
        liquidez: null,
        estabilidade_lucro: 100,
        dividendo_estresse: 50,
      }),
    ).toBe(75);
    expect(
      notaResiliencia({
        endividamento: null,
        cobertura_juros: null,
        liquidez: null,
        estabilidade_lucro: null,
        dividendo_estresse: null,
      }),
    ).toBeNull();
  });

  it("empresa comum (PETR4 de 08/12/2026)", () => {
    const r = calcularResiliencia({
      divida_liquida: 362.505e9 - 62.636e9,
      ebitda: 289.816e9,
      cobertura_juros: 145.628 / 3.315,
      liquidez_corrente: 0.898,
      anos_lucro: 9,
      razao_dividendo_estresse: 0.2,
      financeira: false,
    });
    // dívida 1,03× → 74; cobertura 43,9× → 100; liquidez 0,9 → 8; lucro 90; dividendo 20
    expect(r.partes).toEqual({
      endividamento: 74,
      cobertura_juros: 100,
      liquidez: 8,
      estabilidade_lucro: 90,
      dividendo_estresse: 20,
    });
    expect(r.nota).toBe(58);
    expect(r.detalhes.map((d) => d.chave)).toEqual([
      "endividamento",
      "cobertura_juros",
      "liquidez",
      "estabilidade_lucro",
      "dividendo_estresse",
    ]);
  });

  it("banco: só lucro e dividendo entram", () => {
    const r = calcularResiliencia({
      divida_liquida: null,
      ebitda: null,
      cobertura_juros: null,
      liquidez_corrente: 1.08,
      anos_lucro: 10,
      razao_dividendo_estresse: 0.8,
      financeira: true,
    });
    expect(r.partes.endividamento).toBeNull();
    expect(r.partes.liquidez).toBeNull();
    expect(r.nota).toBe(90);
    expect(r.detalhes.filter((d) => !d.aplica)).toHaveLength(3);
  });

  it("lucro negativo e sem dividendos (MGLU3)", () => {
    const r = calcularResiliencia({
      divida_liquida: 3.1e9,
      ebitda: 3.0e9,
      cobertura_juros: 1918.683 / 2820.033,
      liquidez_corrente: 1.085,
      anos_lucro: 8,
      razao_dividendo_estresse: null,
      financeira: false,
    });
    expect(r.partes.cobertura_juros).toBe(0);
    expect(r.partes.dividendo_estresse).toBeNull();
    expect(r.nota).not.toBeNull();
  });
});

describe("partesDaTela", () => {
  const base: Fundamentos = {
    ativo_id: "XPTO3",
    dpa_12m: 1,
    lpa: 2,
    vpa: 10,
    anos_dividendos: 10,
    volatilidade_1a: 30,
    roe: 20,
    payout: 50,
    lucro_liquido: 1e9,
    patrimonio_liquido: 5e9,
    valor_mercado: 1e10,
    liquidez_media_2m: 1e8,
    divida_liquida: 2e9,
    ebitda: 1e9,
    liquidez_corrente: 1.4,
    cobertura_juros: 4.5,
    anos_lucro: 7,
    resiliencia: 40,
    resiliencia_partes: {
      endividamento: 50,
      cobertura_juros: 50,
      liquidez: 50,
      estabilidade_lucro: 70,
      dividendo_estresse: 35,
    },
    atualizado_em: "2026-12-08T12:00:00Z",
  };

  it("usa as notas gravadas e as frases dos campos", () => {
    const partes = partesDaTela(base);
    expect(partes.map((p) => p.nota)).toEqual([50, 50, 50, 70, 35]);
    expect(partes[0].frase).toBe("Dívida líquida de 2,0× o EBITDA");
    expect(partes[4].frase).toBe("No pior ano de lucro, pagou 35% da média dos dividendos");
  });

  it("sem partes gravadas, calcula o que dá", () => {
    const partes = partesDaTela({ ...base, resiliencia_partes: null });
    expect(partes.map((p) => p.nota)).toEqual([50, 50, 50, 70, null]);
  });

  it("banco: três partes não se aplicam, cinza com o motivo", () => {
    const banco = {
      ...base,
      divida_liquida: null,
      ebitda: null,
      cobertura_juros: null,
      liquidez_corrente: 1.08,
      resiliencia_partes: { ...base.resiliencia_partes!, endividamento: null, cobertura_juros: null, liquidez: null },
    };
    const partes = partesDaTela(banco);
    expect(partes.filter((p) => !p.aplica).map((p) => p.frase)).toEqual([NAO_SE_APLICA, NAO_SE_APLICA, NAO_SE_APLICA]);
  });

  it("funciona com todos os dados de exemplo", () => {
    for (const f of fundamentosExemplo) {
      const partes = partesDaTela(f);
      expect(partes).toHaveLength(5);
      for (const p of partes) {
        expect(p.frase.length).toBeGreaterThan(0);
        if (p.nota !== null) expect(p.nota).toBeGreaterThanOrEqual(0);
      }
    }
    const itau = partesDaTela(fundamentosExemplo.find((f) => f.ativo_id === "ITUB4")!);
    expect(itau[0].aplica).toBe(false);
  });
});

describe("faixaResiliencia", () => {
  it("dá nome às faixas", () => {
    expect(faixaResiliencia(85)).toBe("Muito resistente");
    expect(faixaResiliencia(60)).toBe("Resistente");
    expect(faixaResiliencia(45)).toBe("Moderada");
    expect(faixaResiliencia(20)).toBe("Frágil");
    expect(faixaResiliencia(5)).toBe("Muito frágil");
    expect(faixaResiliencia(null)).toBe("Sem dado");
  });
});
