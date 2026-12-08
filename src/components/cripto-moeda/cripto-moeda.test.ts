import { describe, expect, it } from "vitest";
import type { Noticia } from "@/types/banco";
import {
  casasPreco,
  converterParaBrl,
  desde,
  idDaUrl,
  marcasLog,
  mediaMovel,
  noticiasDoAtivo,
  parte,
  primeiraFrase,
  recortarPeriodo,
  usdCompacto,
} from "./calculos";

const DIA = 86_400_000;
const serie = (n: number, f: (i: number) => number = (i) => i + 1) => Array.from({ length: n }, (_, i) => ({ t: i * DIA, v: f(i) }));

describe("gráfico", () => {
  it("recorta o período a partir do último ponto", () => {
    const s = serie(400);
    expect(recortarPeriodo(s, "1M").length).toBe(31);
    expect(recortarPeriodo(s, "1A").length).toBe(366);
    expect(recortarPeriodo(s, "TUDO").length).toBe(400);
    expect(recortarPeriodo([], "1M")).toEqual([]);
  });

  it("média móvel", () => {
    expect(mediaMovel(serie(3), 2)).toEqual([
      { t: DIA, v: 1.5 },
      { t: 2 * DIA, v: 2.5 },
    ]);
    expect(mediaMovel(serie(199), 200)).toEqual([]);
    expect(mediaMovel(serie(250), 200).length).toBe(51);
  });

  it("converte para R$ com o câmbio de cada dia", () => {
    const usd = serie(3, () => 10);
    const cambio = [{ t: DIA, v: 5 }];
    expect(converterParaBrl(usd, cambio, 6).map((p) => p.v)).toEqual([60, 50, 50]);
  });

  it("marcas da escala log", () => {
    expect(marcasLog(0.8, 60)).toEqual([1, 2, 5, 10, 20, 50]);
    expect(marcasLog(1, 1e6)).toEqual([1, 100, 10000, 1000000]);
    expect(marcasLog(0, 10)).toEqual([]);
  });
});

describe("cartões", () => {
  it("casas, partes e distâncias", () => {
    expect([casasPreco(47000), casasPreco(59), casasPreco(0.05), casasPreco(0.0000033)]).toEqual([0, 2, 4, 8]);
    expect(parte(5, 100)).toBe(5);
    expect(parte(5, 0)).toBeNull();
    expect(desde(50, 100)).toBe(-50);
    expect(desde(50, null)).toBeNull();
    expect(usdCompacto(1.905e12)).toBe("US$ 1,91 tri");
    expect(usdCompacto(null)).toBe("–");
  });

  it("primeira frase", () => {
    expect(primeiraFrase("O bitcoin foi a primeira. Funciona sem banco.")).toBe("O bitcoin foi a primeira.");
    expect(primeiraFrase("Sem ponto")).toBe("Sem ponto");
    expect(primeiraFrase(null)).toBeNull();
  });

  it("id da URL", () => {
    expect(idDaUrl("btc")).toBe("BTC");
    expect(idDaUrl("figr_heloc")).toBe("FIGR_HELOC");
    expect(idDaUrl("%E0%A4")).toBe("%E0%A4");
  });
});

describe("notícias", () => {
  const n = (id: number, horas: number, ativos: string[]): Noticia => ({
    id, titulo: `n${id}`, url: "https://x.invalid", fonte: "F", publicada_em: new Date(100 * 3600e3 - horas * 3600e3).toISOString(),
    impacto: "medio", tema: "cripto", ativos, outras_fontes: [], regiao: [], idioma: "pt", titulo_original: null,
  });
  it("só as que citam o ativo nas últimas 72 h, sem repetir", () => {
    const lista = [n(1, 1, ["BTC"]), n(2, 80, ["BTC"]), n(3, 2, ["ETH"]), n(4, 0.5, ["BTC", "ETH"]), n(1, 1, ["BTC"])];
    expect(noticiasDoAtivo(lista, "BTC", 100 * 3600e3).map((x) => x.id)).toEqual([4, 1]);
  });
});
