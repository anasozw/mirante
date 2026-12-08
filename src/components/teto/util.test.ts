import { describe, expect, it } from "vitest";
import { lerEstado, SIMULADOR_PADRAO } from "./simuladorSalvo";
import { alternarEscolha, combina, fraseFolga, lerEscolhidas, ordenarPor, rendimentoValido, vencedores } from "./util";

describe("fraseFolga", () => {
  it("segue as faixas do protótipo", () => {
    expect(fraseFolga(0.2)).toMatch(/tem folga/);
    expect(fraseFolga(0.15)).toMatch(/tem folga/);
    expect(fraseFolga(0.05)).toMatch(/folga pequena/);
    expect(fraseFolga(0)).toMatch(/folga pequena/);
    expect(fraseFolga(-0.1)).toMatch(/está cara/);
    expect(fraseFolga(null)).toMatch(/Sem dados/);
  });
});

describe("rendimentoValido", () => {
  it("aceita 3 a 12 em passos de 0,5", () => {
    expect(rendimentoValido(6)).toBe(6);
    expect(rendimentoValido(7.4)).toBe(7.5);
    expect(rendimentoValido(2)).toBeNull();
    expect(rendimentoValido(13)).toBeNull();
    expect(rendimentoValido("6")).toBeNull();
  });
});

describe("combina", () => {
  it("busca por ticker ou nome, sem acento e sem caixa", () => {
    expect(combina("petr", "PETR4", "Petrobras")).toBe(true);
    expect(combina("seguridade", "BBSE3", "BB Seguridade")).toBe(true);
    expect(combina("cemig", "CMIG4", "Cemig")).toBe(true);
    expect(combina("sao", "X", "São Paulo")).toBe(true);
    expect(combina("vale", "PETR4", "Petrobras")).toBe(false);
    expect(combina("  ", "PETR4")).toBe(true);
  });
});

describe("ordenarPor", () => {
  const l = [{ v: 2 }, { v: null }, { v: 5 }, { v: -1 }];
  it("ordena e deixa ausentes no fim", () => {
    expect(ordenarPor(l, (x) => x.v, "desc").map((x) => x.v)).toEqual([5, 2, -1, null]);
    expect(ordenarPor(l, (x) => x.v, "asc").map((x) => x.v)).toEqual([-1, 2, 5, null]);
  });
  it("não muda a lista original", () => {
    ordenarPor(l, (x) => x.v, "asc");
    expect(l[0].v).toBe(2);
  });
  it("texto", () => {
    expect(ordenarPor([{ t: "VALE3" }, { t: "BBAS3" }], (x) => x.t, "asc").map((x) => x.t)).toEqual(["BBAS3", "VALE3"]);
  });
});

describe("lerEscolhidas", () => {
  const conhecidos = ["VALE3", "PETR4", "BBAS3", "ITUB4", "TAEE11"];
  it("lê a URL", () => {
    expect(lerEscolhidas("VALE3,PETR4", conhecidos)).toEqual(["VALE3", "PETR4"]);
    expect(lerEscolhidas("vale3, petr4,VALE3,XXXX1", conhecidos)).toEqual(["VALE3", "PETR4"]);
    expect(lerEscolhidas("VALE3,PETR4,BBAS3,ITUB4,TAEE11", conhecidos)).toHaveLength(4);
    expect(lerEscolhidas("", conhecidos)).toEqual([]);
    expect(lerEscolhidas(null, conhecidos)).toEqual([]);
  });
});

describe("alternarEscolha", () => {
  it("marca, desmarca e tira a mais antiga passando de 4", () => {
    expect(alternarEscolha(["VALE3"], "PETR4")).toEqual(["VALE3", "PETR4"]);
    expect(alternarEscolha(["VALE3", "PETR4"], "VALE3")).toEqual(["PETR4"]);
    expect(alternarEscolha(["A", "B", "C", "D"], "E")).toEqual(["B", "C", "D", "E"]);
  });
});

describe("vencedores", () => {
  it("maior nota ganha selo, só com 2 ou mais", () => {
    expect([...vencedores([60, 72, 50])]).toEqual([1]);
    expect([...vencedores([70, 70])]).toEqual([0, 1]);
    expect([...vencedores([80])]).toEqual([]);
    expect([...vencedores([null, 40, 30])]).toEqual([1]);
  });
});

describe("lerEstado (simulador salvo)", () => {
  it("lê o que foi salvo", () => {
    expect(lerEstado('{"ticker":"PETR4","modelo":"graham","rendimento":8.5}')).toEqual({
      ticker: "PETR4",
      modelo: "graham",
      rendimento: 8.5,
    });
  });
  it("ignora lixo", () => {
    expect(lerEstado(null)).toEqual(SIMULADOR_PADRAO);
    expect(lerEstado("{quebrado")).toEqual(SIMULADOR_PADRAO);
    expect(lerEstado('{"ticker":"<x>","modelo":"outro","rendimento":99}')).toEqual(SIMULADOR_PADRAO);
  });
});
