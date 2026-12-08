import { describe, expect, it } from "vitest";
import { FOLGA, posicionarBolhas, type EntradaBolha } from "./posicionarBolhas";

const ENTRADAS: EntradaBolha[] = [
  ["BTC", 2.4], ["ETH", 1.1], ["XRP", 5.8], ["SOL", -3.2], ["BNB", 0.6], ["DOGE", 3.4],
  ["ADA", -1.9], ["AVAX", -4.6], ["LINK", 2.0], ["TON", -2.5], ["DOT", -0.8], ["LTC", 0.9],
].map(([id, peso]) => ({ id: id as string, peso: peso as number }));

/** 100 moedas com variações e valores de mercado bem diferentes (determinístico). */
const CEM: EntradaBolha[] = Array.from({ length: 100 }, (_, i) => ({
  id: `M${i}`,
  peso: i % 7 === 0 ? 0 : Math.abs(Math.sin(i * 12.9898) * 14),
}));
const CEM_MERCADO: EntradaBolha[] = Array.from({ length: 100 }, (_, i) => ({
  id: `M${i}`,
  peso: Math.sqrt(1900 / (i + 1) ** 1.6),
}));

function semSobrepor(entradas: readonly EntradaBolha[], largura: number, altura: number) {
  const bolhas = posicionarBolhas(entradas, largura, altura);
  expect(bolhas).toHaveLength(entradas.length);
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
    semSobrepor(ENTRADAS, 1000, 420);
    semSobrepor(ENTRADAS, 600, 400);
    semSobrepor(ENTRADAS, 328, 340);
  });

  it("Top 100 cabe sem sobrepor, por variação e por valor de mercado", () => {
    for (const [l, a] of [[1000, 460], [700, 440], [328, 460]] as const) {
      semSobrepor(CEM, l, a);
      semSobrepor(CEM_MERCADO, l, a);
    }
  });

  it("bolha maior = peso maior", () => {
    const bolhas = semSobrepor(ENTRADAS, 800, 420);
    const r = (id: string) => bolhas.find((b) => b.id === id)!.r;
    expect(r("XRP")).toBeGreaterThan(r("AVAX"));
    expect(r("AVAX")).toBeGreaterThan(r("BNB"));
  });

  it("a maior fica perto do centro", () => {
    const bolhas = posicionarBolhas(ENTRADAS, 800, 420);
    const xrp = bolhas.find((b) => b.id === "XRP")!;
    expect(Math.abs(xrp.x - 400)).toBeLessThan(20);
    expect(Math.abs(xrp.y - 210)).toBeLessThan(20);
  });

  it("sem tamanho ou sem dados, nada", () => {
    expect(posicionarBolhas(ENTRADAS, 0, 400)).toEqual([]);
    expect(posicionarBolhas([], 800, 400)).toEqual([]);
  });

  it("todas com peso zero não quebra", () => {
    const zeradas = ENTRADAS.map((e) => ({ ...e, peso: 0 }));
    semSobrepor(zeradas, 800, 420);
  });

  it("mesma entrada, mesma posição (servidor e navegador batem)", () => {
    expect(posicionarBolhas(CEM, 900, 440)).toEqual(posicionarBolhas(CEM, 900, 440));
  });
});
