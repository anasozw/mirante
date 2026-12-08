import { describe, expect, it } from "vitest";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import type { Ativo, Cotacao } from "@/types/banco";
import {
  comPrecoAtual,
  dataHalving,
  distanciaDaMaxima,
  maioresPorRank,
  medoPassado,
  resumoMercado,
  variacaoNoPeriodo,
} from "./calculos";

function item(id: string, rank: number | null, c: Partial<Cotacao> = {}): CotacaoViva {
  const ativo: Ativo = {
    id, nome: id, tipo: "cripto", grupo: "cripto", casas: 2, ordem: rank ?? 99, fonte: "coingecko",
    logo_url: null, rank, adicionado_por_usuario: false,
  };
  const cotacao: Cotacao = {
    ativo_id: id, preco: 1, var_dia: null, var_7d: null, valor_mercado: null, var_1h: null, var_30d: null,
    var_1a: null, volume_24h: null, atualizado_em: "2026-12-04T18:00:00Z", ...c,
  };
  return { ativo, cotacao, anterior: null, direcao: null, marca: 0 };
}

describe("variacaoNoPeriodo", () => {
  const c = item("BTC", 1, { var_1h: 0.1, var_dia: 2, var_7d: -3, var_30d: 12 }).cotacao;
  it("lê a coluna do período", () => {
    expect(variacaoNoPeriodo(c, "1h")).toBe(0.1);
    expect(variacaoNoPeriodo(c, "24h")).toBe(2);
    expect(variacaoNoPeriodo(c, "7d")).toBe(-3);
    expect(variacaoNoPeriodo(c, "30d")).toBe(12);
  });
  it("sem dado: null", () => {
    expect(variacaoNoPeriodo(null, "24h")).toBeNull();
    expect(variacaoNoPeriodo({ ...c!, var_1h: undefined as unknown as null }, "1h")).toBeNull();
  });
});

describe("maioresPorRank", () => {
  it("ordena por rank e corta em n; rank nulo fica de fora", () => {
    const itens = [item("C", 3), item("A", 1), item("X", null), item("B", 2)];
    expect(maioresPorRank(itens, 2).map((i) => i.ativo.id)).toEqual(["A", "B"]);
    expect(maioresPorRank(itens, 100).map((i) => i.ativo.id)).toEqual(["A", "B", "C"]);
  });
  it("sem rank nenhum, usa o valor de mercado", () => {
    const itens = [item("P", null, { valor_mercado: 5 }), item("G", null, { valor_mercado: 50 })];
    expect(maioresPorRank(itens, 1).map((i) => i.ativo.id)).toEqual(["G"]);
  });
});

describe("resumoMercado", () => {
  const itens = [
    item("BTC", 1, { valor_mercado: 600, var_dia: 0, volume_24h: 30 }),
    item("ETH", 2, { valor_mercado: 200, var_dia: 100, volume_24h: 10 }),
  ];
  it("usa os indicadores do coletor quando existem", () => {
    const r = resumoMercado(itens, {
      valor_mercado_total: { valor: 1000 },
      var_valor_mercado_total: { valor: 1.5 },
      dominancia_btc: { valor: 60 },
      dominancia_eth: { valor: 20 },
      volume_total_24h: { valor: 70 },
    });
    expect(r).toEqual({ valorTotal: 1000, varTotal: 1.5, dominanciaBtc: 60, dominanciaEth: 20, volumeTotal: 70, estimado: false });
  });
  it("estima o que falta a partir das cotações", () => {
    const r = resumoMercado(itens, { dominancia_btc: { valor: 60 } });
    expect(r.valorTotal).toBeCloseTo(1000);
    // antes: 600 + 100 = 700; agora 800
    expect(r.varTotal).toBeCloseTo((800 / 700 - 1) * 100);
    expect(r.dominanciaEth).toBeCloseTo(20);
    expect(r.volumeTotal).toBeCloseTo(40 * (1000 / 800));
    expect(r.estimado).toBe(true);
  });
  it("sem dado, null", () => {
    expect(resumoMercado([], {}).valorTotal).toBeNull();
  });
});

describe("medoPassado", () => {
  const serie = [
    { chave: "medo_ganancia", data: "2026-11-27", valor: 70 },
    { chave: "medo_ganancia", data: "2026-12-03", valor: 41 },
    { chave: "medo_ganancia", data: "2026-12-04", valor: 38 },
  ];
  it("ontem e 7 dias antes do dia mais novo", () => {
    expect(medoPassado(serie)).toEqual({ ontem: 41, semana: 70 });
  });
  it("dia que falta vira null", () => {
    expect(medoPassado(serie.slice(1))).toEqual({ ontem: 41, semana: null });
    expect(medoPassado([])).toEqual({ ontem: null, semana: null });
  });
});

describe("contas soltas", () => {
  it("distância da máxima", () => {
    expect(distanciaDaMaxima(90, 100)).toBeCloseTo(-10);
    expect(distanciaDaMaxima(null, 100)).toBeNull();
    expect(distanciaDaMaxima(90, null)).toBeNull();
  });
  it("data do halving", () => {
    expect(dataHalving("2026-12-04T18:00:00Z", 30)).toBe("2027-01-03");
    expect(dataHalving("inválida", 30)).toBeNull();
  });
  it("mini gráfico termina no preço atual", () => {
    expect(comPrecoAtual([1, 2], 3)).toEqual([1, 2, 3]);
    expect(comPrecoAtual([1, 2], 2)).toEqual([1, 2]);
    expect(comPrecoAtual([1, 2], null)).toEqual([1, 2]);
  });
});

describe("lerPreferencias", () => {
  it("valores válidos passam, o resto volta ao padrão", async () => {
    const { lerPreferencias, PREFERENCIAS_PADRAO } = await import("./preferenciasBolhas");
    expect(lerPreferencias(null)).toEqual(PREFERENCIAS_PADRAO);
    expect(lerPreferencias("{quebrado")).toEqual(PREFERENCIAS_PADRAO);
    expect(lerPreferencias(JSON.stringify({ vista: "lista", periodo: "7d", tamanho: "mercado", top: 100 }))).toEqual({
      vista: "lista", periodo: "7d", tamanho: "mercado", top: 100,
    });
    expect(lerPreferencias(JSON.stringify({ periodo: "2h", top: 30 }))).toEqual(PREFERENCIAS_PADRAO);
  });
});

describe("ordenarLista", () => {
  it("ordena e deixa quem não tem valor no fim", async () => {
    const { ordenarLista } = await import("./calculos");
    const itens = [item("A", 2, { var_dia: 1 }), item("B", 1, { var_dia: null }), item("C", 3, { var_dia: 5 })];
    expect(ordenarLista(itens, "var_dia", "desc").map((i) => i.ativo.id)).toEqual(["C", "A", "B"]);
    expect(ordenarLista(itens, "var_dia", "asc").map((i) => i.ativo.id)).toEqual(["A", "C", "B"]);
    expect(ordenarLista(itens, "rank", "asc").map((i) => i.ativo.id)).toEqual(["B", "A", "C"]);
    expect(ordenarLista(itens, "moeda", "desc").map((i) => i.ativo.id)).toEqual(["C", "B", "A"]);
  });
});
