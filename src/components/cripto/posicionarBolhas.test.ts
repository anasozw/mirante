import { describe, expect, it } from "vitest";
import { FOLGA, posicionarBolhas } from "./posicionarBolhas";

const ENTRADAS = [
  ["BTC", 2.4], ["ETH", 1.1], ["XRP", 5.8], ["SOL", -3.2], ["BNB", 0.6], ["DOGE", 3.4],
  ["ADA", -1.9], ["AVAX", -4.6], ["LINK", 2.0], ["TON", -2.5], ["DOT", -0.8], ["LTC", 0.9],
].map(([id, variacao]) => ({ id: id as string, variacao: variacao as number }));

function semSobrepor(largura: number, altura: number) {
  const bolhas = posicionarBolhas(ENTRADAS, largura, altura);
  expect(bolhas).toHaveLength(ENTRADAS.length);
  for (const b of bolhas) {
    expect(b.x - b.r).toBeGreaterThanOrEqual(FOLGA - 1e-9);
    expect(b.y - b.r).toBeGreaterThanOrEqual(FOLGA - 1e-9);
    expect(b.x + b.r).toBeLessThanOrEqual(largura - FOLGA + 1e-9);
    expect(b.y + b.r).toBeLessThanOrEqual(altura - FOLGA + 1e-9);
  }
  for (let i = 0; i < bolhas.length; i++) {
    for (let j = i + 1; j < bolhas.length; j++) {
      const [a, b] = [bolhas[i], bolhas[j]];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r + FOLGA - 1e-9);
    }
  }
  return bolhas;
}

describe("posicionarBolhas", () => {
  it("cabe todas sem sobrepor no desktop, no notebook e no celular", () => {
    semSobrepor(800, 420);
    semSobrepor(600, 400);
    semSobrepor(328, 340);
  });

  it("bolha maior = variação absoluta maior", () => {
    const bolhas = semSobrepor(800, 420);
    const r = (id: string) => bolhas.find((b) => b.id === id)!.r;
    expect(r("XRP")).toBeGreaterThan(r("AVAX"));
    expect(r("AVAX")).toBeGreaterThan(r("BNB"));
  });

  it("sem tamanho ou sem dados, nada", () => {
    expect(posicionarBolhas(ENTRADAS, 0, 400)).toEqual([]);
    expect(posicionarBolhas([], 800, 400)).toEqual([]);
  });

  it("todas com variação zero não quebra", () => {
    const zeradas = ENTRADAS.map((e) => ({ ...e, variacao: 0 }));
    expect(posicionarBolhas(zeradas, 800, 420)).toHaveLength(ENTRADAS.length);
  });
});
