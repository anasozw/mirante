import { describe, expect, it } from "vitest";
import { ativosExemplo } from "@/dados-exemplo";
import type { Cotacao } from "@/types/banco";
import { aplicarCotacoes, casaFiltro, direcaoDe, normalizarCotacao, ordenarAtivos } from "./useCotacoes";

const cot = (ativo_id: string, preco: number): Cotacao => ({
  ativo_id,
  preco,
  var_dia: 0,
  var_7d: null,
  valor_mercado: null,
  var_1h: null,
  var_30d: null,
  var_1a: null,
  volume_24h: null,
  atualizado_em: "2026-12-04T18:00:00Z",
});

describe("direcaoDe", () => {
  it("sobe, cai ou nada", () => {
    expect(direcaoDe(10, 11)).toBe("sobe");
    expect(direcaoDe(10, 9)).toBe("cai");
    expect(direcaoDe(10, 10)).toBeNull();
    expect(direcaoDe(null, 10)).toBeNull();
    expect(direcaoDe(undefined, 10)).toBeNull();
  });
});

describe("aplicarCotacoes", () => {
  it("guarda o preço anterior e marca a direção", () => {
    let vivas = aplicarCotacoes({}, [cot("BTC", 100)]);
    expect(vivas.BTC).toMatchObject({ anterior: null, direcao: null, marca: 0 });
    vivas = aplicarCotacoes(vivas, [cot("BTC", 105)]);
    expect(vivas.BTC).toMatchObject({ anterior: 100, direcao: "sobe", marca: 1 });
    vivas = aplicarCotacoes(vivas, [cot("BTC", 101)]);
    expect(vivas.BTC).toMatchObject({ anterior: 105, direcao: "cai", marca: 2 });
  });

  it("mesmo preço não pisca de novo", () => {
    const a = aplicarCotacoes(aplicarCotacoes({}, [cot("BTC", 100)]), [cot("BTC", 100)]);
    expect(a.BTC).toMatchObject({ direcao: null, marca: 0 });
  });
});

describe("filtro", () => {
  it("Panorama: grupos + cartões (DXY sem grupo, BTC cripto)", () => {
    const f = { grupos: ["moedas"] as const, ids: ["DXY", "BTC"] };
    const ids = ativosExemplo.filter((a) => casaFiltro(a, f)).map((a) => a.id);
    expect(ids).toContain("DXY");
    expect(ids).toContain("BTC");
    expect(ids).toContain("USDBRL");
    expect(ids).not.toContain("ETH");
    expect(ids).not.toContain("IBOV");
  });

  it("filtro vazio = todos", () => {
    expect(ativosExemplo.filter((a) => casaFiltro(a, {}))).toHaveLength(ativosExemplo.length);
  });

  it("ordena por grupo e ordem", () => {
    const ids = ordenarAtivos([...ativosExemplo].reverse()).map((a) => a.id);
    expect(ids[0]).toBe("IBOV");
    expect(ids.indexOf("FTSE")).toBeLessThan(ids.indexOf("N225"));
  });
});

describe("normalizarCotacao", () => {
  it("converte numeric em texto para number", () => {
    const c = normalizarCotacao({ ...cot("BTC", "96300.5" as unknown as number), var_dia: "2.4" as unknown as number });
    expect(c.preco).toBe(96300.5);
    expect(c.var_dia).toBe(2.4);
    expect(c.var_7d).toBeNull();
  });
});
