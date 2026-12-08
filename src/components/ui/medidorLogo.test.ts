import { describe, expect, it } from "vitest";
import { iniciais } from "./LogoAtivo";
import { arcoAte, limitar, pontoNoArco } from "./Medidor";

describe("Medidor", () => {
  it("0 na esquerda, 50 no topo, 100 na direita", () => {
    const p0 = pontoNoArco(0);
    const p50 = pontoNoArco(50);
    const p100 = pontoNoArco(100);
    expect(p0.x).toBeCloseTo(20);
    expect(p0.y).toBeCloseTo(100);
    expect(p50.x).toBeCloseTo(100);
    expect(p50.y).toBeCloseTo(20);
    expect(p100.x).toBeCloseTo(180);
    expect(p100.y).toBeCloseTo(100);
  });

  it("corta fora de 0–100", () => {
    expect(limitar(-5)).toBe(0);
    expect(limitar(130)).toBe(100);
    expect(limitar(NaN)).toBe(0);
  });

  it("arco começa sempre na esquerda", () => {
    expect(arcoAte(38)).toMatch(/^M20\.00,100\.00 A80,80 0 0 1 /);
  });
});

describe("iniciais do LogoAtivo", () => {
  it("nome com duas palavras: iniciais, pulando 'do', 'de'", () => {
    expect(iniciais({ id: "BBAS3", nome: "Banco do Brasil" })).toBe("BB");
    expect(iniciais({ id: "CXSE3", nome: "Caixa Seguridade" })).toBe("CS");
  });
  it("nome de uma palavra: começo do id", () => {
    expect(iniciais({ id: "BTC", nome: "Bitcoin" })).toBe("BT");
    expect(iniciais({ id: "PETR4", nome: "Petrobras" })).toBe("PE");
  });
  it("nomes com símbolos", () => {
    expect(iniciais({ id: "USDBRL", nome: "USD/BRL" })).toBe("UB");
    expect(iniciais({ id: "ASX200", nome: "S&P/ASX 200" })).toBe("SA");
  });
});
