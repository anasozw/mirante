import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { redirecionarLog } from "../comum";
import type { NovaLinha } from "../../src/types/banco";
import { ColetorMercado, type Dependencias } from "./coletor";
import { filtrarMudancas } from "./mudancas";
import { emPregaoB3 } from "./pregao";
import type { CotacaoFonte } from "./tipos";

let desfazer = () => {};
beforeEach(() => {
  desfazer = redirecionarLog({ info: () => {}, aviso: () => {}, erro: () => {} });
});
afterEach(() => desfazer());

describe("emPregaoB3", () => {
  // Brasília = UTC−3
  it("dia útil no horário", () => expect(emPregaoB3(new Date("2026-12-04T13:00:00Z"))).toBe(true));
  it("antes das 10h", () => expect(emPregaoB3(new Date("2026-12-04T12:59:00Z"))).toBe(false));
  it("depois das 18h", () => expect(emPregaoB3(new Date("2026-12-04T21:00:00Z"))).toBe(false));
  it("sábado", () => expect(emPregaoB3(new Date("2026-12-05T15:00:00Z"))).toBe(false));
});

describe("filtrarMudancas", () => {
  it("só preço diferente ou ativo novo", () => {
    const novas = [
      { ativo_id: "A", preco: 1, var_dia: 0 },
      { ativo_id: "B", preco: 2, var_dia: 0 },
      { ativo_id: "C", preco: 3, var_dia: 0 },
    ];
    const r = filtrarMudancas(novas, new Map([["A", 1], ["B", 2.5]]));
    expect(r.map((c) => c.ativo_id)).toEqual(["B", "C"]);
  });
});

function montar(opcoes: { pregao?: boolean; ultimos?: Map<string, number> } = {}) {
  let agora = new Date("2026-12-04T15:00:00Z");
  const precos: Record<string, number> = { PETR4: 40, SPX: 7000 };
  const cot = (id: string): CotacaoFonte => ({ ativo_id: id, preco: precos[id], var_dia: 1 });
  const cotacoes: NovaLinha<"cotacoes">[][] = [];
  const historico: NovaLinha<"historico">[][] = [];
  const dep: Dependencias = {
    carregarAtivos: async () => [
      { id: "PETR4", fonte: "brapi" },
      { id: "SPX", fonte: "yahoo" },
    ],
    carregarUltimos: async () => opcoes.ultimos ?? new Map(),
    buscar: {
      brapi: vi.fn(async (ids: string[]) => ids.map(cot)),
      yahoo: vi.fn(async (ids: string[]) => ids.map(cot)),
      bcb: vi.fn(async () => []),
    },
    gravarCotacoes: async (l) => void cotacoes.push(l),
    gravarHistorico: async (l) => void historico.push(l),
    agora: () => agora,
    emPregao: () => opcoes.pregao ?? true,
  };
  const coletor = new ColetorMercado(dep, { b3ForaPregaoMs: 600_000, historicoMs: 300_000 });
  const avancar = (ms: number) => (agora = new Date(agora.getTime() + ms));
  return { coletor, dep, cotacoes, historico, precos, avancar };
}

describe("ColetorMercado", () => {
  it("grava só o que mudou", async () => {
    const t = montar({ ultimos: new Map([["SPX", 7000]]) });
    await t.coletor.rodada();
    expect(t.cotacoes).toHaveLength(1);
    expect(t.cotacoes[0].map((c) => c.ativo_id)).toEqual(["PETR4"]);

    t.avancar(30_000);
    await t.coletor.rodada();
    expect(t.cotacoes).toHaveLength(1); // nada mudou: não grava

    t.precos.SPX = 7001;
    t.avancar(30_000);
    await t.coletor.rodada();
    expect(t.cotacoes[1].map((c) => c.ativo_id)).toEqual(["SPX"]);
  });

  it("uma fonte falhando não impede as outras", async () => {
    const t = montar();
    t.dep.buscar.brapi = async () => {
      throw new Error("brapi fora do ar");
    };
    await t.coletor.rodada();
    expect(t.cotacoes[0].map((c) => c.ativo_id)).toEqual(["SPX"]);
  });

  it("ponto no histórico a cada 5 min, com todos os ativos conhecidos", async () => {
    const t = montar();
    await t.coletor.rodada();
    expect(t.historico).toHaveLength(1);
    expect(t.historico[0]).toHaveLength(2);
    t.avancar(60_000);
    await t.coletor.rodada();
    expect(t.historico).toHaveLength(1);
    t.avancar(240_000);
    await t.coletor.rodada();
    expect(t.historico).toHaveLength(2);
  });

  it("fora do pregão, a B3 só é buscada a cada 10 min", async () => {
    const t = montar({ pregao: false });
    await t.coletor.rodada();
    t.avancar(30_000);
    await t.coletor.rodada();
    t.avancar(570_000);
    await t.coletor.rodada();
    expect(t.dep.buscar.brapi).toHaveBeenCalledTimes(2);
    expect(t.dep.buscar.yahoo).toHaveBeenCalledTimes(3);
  });
});
