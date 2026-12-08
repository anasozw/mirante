import { describe, expect, it } from "vitest";
import { cotacoesExemplo, fundamentosExemplo } from "@/dados-exemplo";
import {
  bazin,
  dy,
  graham,
  margem,
  notaComparador,
  pl,
  pvp,
  resumoTeto,
  status,
  tetoMedio,
} from "./teto";

// Números do protótipo (referencia/prototipo.html), conferidos rodando as fórmulas dele.

describe("bazin", () => {
  it("BBAS3 com DPA 2,20 a 6% dá teto 36,67", () => {
    expect(bazin(2.2, 0.06)).toBeCloseTo(36.67, 2);
  });

  it("usa 6% (0,06) por padrão", () => {
    expect(bazin(4.8)).toBeCloseTo(80, 10);
  });

  it("rendimento maior dá teto menor", () => {
    expect(bazin(2.2, 0.12)).toBeCloseTo(18.33, 2);
    expect(bazin(2.2, 0.03)).toBeCloseTo(73.33, 2);
  });

  it("sem dividendo não tem teto", () => {
    expect(bazin(0, 0.06)).toBeNull();
    expect(bazin(-1, 0.06)).toBeNull();
    expect(bazin(null, 0.06)).toBeNull();
    expect(bazin(undefined)).toBeNull();
  });

  it("rendimento zero ou negativo não tem teto", () => {
    expect(bazin(2.2, 0)).toBeNull();
    expect(bazin(2.2, -0.06)).toBeNull();
  });
});

describe("graham", () => {
  it("BBAS3: √(22,5 × 5,10 × 31,0) = 59,64", () => {
    expect(graham(5.1, 31)).toBeCloseTo(59.6427, 4);
  });

  it("VALE3: 84,79", () => {
    expect(graham(7.1, 45)).toBeCloseTo(84.7865, 4);
  });

  it("LPA ou VPA negativo ou zero dá null", () => {
    expect(graham(-2, 31)).toBeNull();
    expect(graham(5.1, -1)).toBeNull();
    expect(graham(0, 31)).toBeNull();
    expect(graham(5.1, 0)).toBeNull();
    expect(graham(-2, -3)).toBeNull(); // o produto é positivo, mas não vale
    expect(graham(null, 31)).toBeNull();
  });
});

describe("tetoMedio", () => {
  it("média dos dois modelos", () => {
    expect(tetoMedio(bazin(2.2), graham(5.1, 31))).toBeCloseTo(48.1547, 4);
  });

  it("sem dividendo, fica só o Graham (MGLU3)", () => {
    expect(tetoMedio(bazin(0), graham(0.1, 13.2))).toBeCloseTo(5.4498, 4);
  });

  it("sem Graham, fica só o Bazin", () => {
    expect(tetoMedio(bazin(2.2), graham(-1, 31))).toBeCloseTo(36.6667, 4);
  });

  it("nenhum modelo: null", () => {
    expect(tetoMedio(null, null)).toBeNull();
    expect(tetoMedio()).toBeNull();
  });
});

describe("margem, dy, pvp", () => {
  it("margem em fração: BBAS3 a 24,10 com teto médio 48,15", () => {
    expect(margem(48.1546763614399, 24.1)).toBeCloseTo(0.499529, 6);
  });

  it("cotação acima do teto dá margem negativa", () => {
    expect(margem(5.449770637375485, 9.4)).toBeCloseTo(-0.724843, 6);
  });

  it("cotação igual ao teto dá zero", () => {
    expect(margem(30, 30)).toBe(0);
  });

  it("margem sem teto: null", () => {
    expect(margem(null, 10)).toBeNull();
    expect(margem(0, 10)).toBeNull();
    expect(margem(10, null)).toBeNull();
  });

  it("dy em fração", () => {
    expect(dy(2.2, 24.1)).toBeCloseTo(0.091286, 6);
    expect(dy(0, 9.4)).toBe(0);
    expect(dy(2.2, 0)).toBeNull();
    expect(dy(null, 10)).toBeNull();
  });

  it("pvp", () => {
    expect(pvp(24.1, 31)).toBeCloseTo(0.7774, 4);
    expect(pvp(24.1, 0)).toBeNull();
    expect(pvp(24.1, -5)).toBeNull();
  });
});

describe("status", () => {
  it("margem positiva só acima de zero", () => {
    expect(status(0.4995)).toBe("Margem positiva");
    expect(status(0.0001)).toBe("Margem positiva");
    expect(status(0)).toBe("Sem margem");
    expect(status(-0.725)).toBe("Sem margem");
    expect(status(null)).toBe("Sem margem");
  });
});

describe("notaComparador", () => {
  it("BBAS3: 100 / 76,07 / 100 / 71,11 → 88", () => {
    const n = notaComparador({ cotacao: 24.1, dpa_12m: 2.2, anos_dividendos: 10, volatilidade_1a: 28 });
    expect(n.preco).toBe(100);
    expect(n.renda).toBeCloseTo(76.0719, 4);
    expect(n.dividendo).toBe(100);
    expect(n.resiliencia).toBeCloseTo(71.1111, 4);
    expect(n.total).toBe(88);
  });

  it("VALE3 → 82 (preço 95,42)", () => {
    const n = notaComparador({ cotacao: 58.2, dpa_12m: 4.8, anos_dividendos: 9, volatilidade_1a: 30 });
    expect(n.preco).toBeCloseTo(95.4167, 4);
    expect(n.total).toBe(82);
  });

  it("PETR4 → 83, TAEE11 → 95", () => {
    expect(notaComparador({ cotacao: 36.5, dpa_12m: 4.3, anos_dividendos: 7, volatilidade_1a: 34 }).total).toBe(83);
    expect(notaComparador({ cotacao: 35.4, dpa_12m: 3.4, anos_dividendos: 10, volatilidade_1a: 16 }).total).toBe(95);
  });

  it("MGLU3 sem dividendo: preço e renda zerados → 5", () => {
    const n = notaComparador({ cotacao: 9.4, dpa_12m: 0, anos_dividendos: 2, volatilidade_1a: 58 });
    expect(n).toEqual({ preco: 0, renda: 0, dividendo: 20, resiliencia: expect.closeTo(4.4444, 4), total: 5 });
  });

  it("limita cada parte entre 0 e 100", () => {
    const n = notaComparador({ cotacao: 1, dpa_12m: 5, anos_dividendos: 15, volatilidade_1a: 5 });
    expect(n).toEqual({ preco: 100, renda: 100, dividendo: 100, resiliencia: 100, total: 100 });
    const ruim = notaComparador({ cotacao: 100, dpa_12m: 0.1, anos_dividendos: 0, volatilidade_1a: 90 });
    expect(ruim).toEqual({ preco: 0, renda: expect.closeTo(0.8333, 4), dividendo: 0, resiliencia: 0, total: 0 });
  });

  it("dado faltando conta zero", () => {
    expect(
      notaComparador({ cotacao: null, dpa_12m: null, anos_dividendos: null, volatilidade_1a: null }),
    ).toEqual({ preco: 0, renda: 0, dividendo: 0, resiliencia: 0, total: 0 });
  });

  it("usa a nota de Resiliência a crises quando existe, no lugar da volatilidade", () => {
    const base = { cotacao: 24.1, dpa_12m: 2.2, anos_dividendos: 10, volatilidade_1a: 28 };
    const n = notaComparador({ ...base, resiliencia: 40 });
    expect(n.resiliencia).toBe(40);
    // 100×0,35 + 76,07×0,2 + 100×0,2 + 40×0,25 = 80,21
    expect(n.total).toBe(80);
    // nota 0 é nota (não cai na volatilidade)
    expect(notaComparador({ ...base, resiliencia: 0 }).resiliencia).toBe(0);
  });

  it("sem nota de Resiliência (null, undefined ou NaN), volta para a volatilidade", () => {
    const base = { cotacao: 24.1, dpa_12m: 2.2, anos_dividendos: 10, volatilidade_1a: 28 };
    for (const resiliencia of [null, undefined, Number.NaN]) {
      expect(notaComparador({ ...base, resiliencia }).resiliencia).toBeCloseTo(71.1111, 4);
    }
    expect(notaComparador({ ...base, volatilidade_1a: null, resiliencia: null }).resiliencia).toBe(0);
  });

  it("limita a nota de Resiliência entre 0 e 100", () => {
    const base = { cotacao: 24.1, dpa_12m: 2.2, anos_dividendos: 10, volatilidade_1a: 28 };
    expect(notaComparador({ ...base, resiliencia: 130 }).resiliencia).toBe(100);
    expect(notaComparador({ ...base, resiliencia: -5 }).resiliencia).toBe(0);
  });
});

describe("resumoTeto", () => {
  it("aceita outro rendimento para o Bazin", () => {
    expect(resumoTeto({ cotacao: 24.1, dpa_12m: 2.2, lpa: null, vpa: null }, 0.1).bazin).toBeCloseTo(22, 10);
  });

  it("monta a linha da tabela do BBAS3", () => {
    const r = resumoTeto({ cotacao: 24.1, dpa_12m: 2.2, lpa: 5.1, vpa: 31 });
    expect(r.bazin).toBeCloseTo(36.6667, 4);
    expect(r.graham).toBeCloseTo(59.6427, 4);
    expect(r.tetoMedio).toBeCloseTo(48.1547, 4);
    expect(r.margem).toBeCloseTo(0.499529, 6);
    expect(r.status).toBe("Margem positiva");
    expect(r.dy).toBeCloseTo(0.091286, 6);
    expect(r.pvp).toBeCloseTo(0.7774, 4);
  });

  it("LPA negativo e sem dividendo: nada de teto", () => {
    const r = resumoTeto({ cotacao: 10, dpa_12m: 0, lpa: -1.2, vpa: 8 });
    expect(r).toMatchObject({ bazin: null, graham: null, tetoMedio: null, margem: null, status: "Sem margem", dy: 0 });
  });

  it("funciona com os dados de exemplo da Fundação", () => {
    for (const f of fundamentosExemplo) {
      const c = cotacoesExemplo.find((x) => x.ativo_id === f.ativo_id);
      expect(c, f.ativo_id).toBeDefined();
      const r = resumoTeto({ ...f, cotacao: c?.preco });
      expect(r.tetoMedio, f.ativo_id).not.toBeNull();
      expect(r.margem, f.ativo_id).not.toBeNull();
    }
  });
});

describe("pl", () => {
  it("cotação ÷ LPA; null com prejuízo ou sem dado", () => {
    expect(pl(40, 10)).toBe(4);
    expect(pl(9, -0.12)).toBeNull();
    expect(pl(9, 0)).toBeNull();
    expect(pl(null, 2)).toBeNull();
  });
});
