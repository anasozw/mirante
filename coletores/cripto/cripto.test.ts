import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  dominanciaBtc,
  lerMedoGanancia,
  paraCotacoes,
  rotuloMedoGanancia,
  rotuloPorValor,
  soMudancas,
  tsHistorico,
  urlMercados,
  type LinhaCotacao,
  type MercadoCoinGecko,
} from "./fontes";
import { MAPA_COINGECKO, idBullio, idCoinGecko, mapearAtivos } from "./mapa";

// Ids das criptos do seed (igual a src/dados-exemplo/ativos.ts, um teste da Fundação confere).
const seed = readFileSync(fileURLToPath(new URL("../../supabase/seed.sql", import.meta.url)), "utf8");
const criptos = [...seed.matchAll(/\(\s*'([^']+)',\s*'[^']*',\s*'cripto'/g)].map((m) => m[1]);

describe("mapa.ts", () => {
  it("toda cripto da lista de ativos tem id da CoinGecko", () => {
    expect(criptos.length).toBeGreaterThan(0);
    expect(criptos.filter((id) => !idCoinGecko(id))).toEqual([]);
  });

  it("não sobra entrada no mapa que não seja cripto da lista", () => {
    expect(Object.keys(MAPA_COINGECKO).filter((id) => !criptos.includes(id))).toEqual([]);
  });

  it("ids da CoinGecko não se repetem e o caminho inverso volta ao mesmo id", () => {
    const valores = Object.values(MAPA_COINGECKO);
    expect(new Set(valores).size).toBe(valores.length);
    for (const [bullio, cg] of Object.entries(MAPA_COINGECKO)) expect(idBullio(cg)).toBe(bullio);
  });

  it("ids conhecidos", () => {
    expect(idCoinGecko("BTC")).toBe("bitcoin");
    expect(idCoinGecko("TON")).toBe("the-open-network");
    expect(idCoinGecko("AVAX")).toBe("avalanche-2");
    expect(idCoinGecko("toString")).toBeUndefined();
    expect(idCoinGecko("PETR4")).toBeUndefined();
  });

  it("mapearAtivos separa os sem mapa", () => {
    const { mapeados, semMapa } = mapearAtivos(["BTC", "XYZ", "ETH"]);
    expect([...mapeados]).toEqual([
      ["BTC", "bitcoin"],
      ["ETH", "ethereum"],
    ]);
    expect(semMapa).toEqual(["XYZ"]);
  });
});

describe("CoinGecko", () => {
  it("monta uma URL só com todas as moedas, em US$, com 24h e 7d", () => {
    const url = new URL(urlMercados(["ethereum", "bitcoin"]));
    expect(url.pathname).toBe("/api/v3/coins/markets");
    expect(url.searchParams.get("ids")).toBe("bitcoin,ethereum");
    expect(url.searchParams.get("vs_currency")).toBe("usd");
    expect(url.searchParams.get("price_change_percentage")).toBe("1h,24h,7d,30d,1y");
  });

  const mercados: MercadoCoinGecko[] = [
    {
      id: "bitcoin",
      current_price: 51348,
      market_cap: 1_032_236_617_949,
      price_change_percentage_24h: -5.93,
      price_change_percentage_24h_in_currency: -5.931,
      price_change_percentage_7d_in_currency: -13.5,
    },
    { id: "ethereum", current_price: 3000, market_cap: null, price_change_percentage_24h: 1.2 },
    { id: "sem-preco", current_price: null, market_cap: 1, price_change_percentage_24h: 0 },
    { id: "fora-do-mapa", current_price: 1, market_cap: 1, price_change_percentage_24h: 0 },
  ];
  const porCg = new Map([
    ["bitcoin", "BTC"],
    ["ethereum", "ETH"],
    ["sem-preco", "XXX"],
  ]);

  it("converte mercados em linhas de cotacoes", () => {
    expect(paraCotacoes(mercados, porCg)).toEqual([
      { ativo_id: "BTC", preco: 51348, var_dia: -5.931, var_7d: -13.5, valor_mercado: 1_032_236_617_949, var_1h: null, var_30d: null, var_1a: null, volume_24h: null },
      { ativo_id: "ETH", preco: 3000, var_dia: 1.2, var_7d: null, valor_mercado: null, var_1h: null, var_30d: null, var_1a: null, volume_24h: null },
    ]);
  });

  it("só grava o que mudou", () => {
    const linhas = paraCotacoes(mercados, porCg);
    const anteriores = new Map<string, LinhaCotacao>([
      ["BTC", { ...linhas[0] }],
      ["ETH", { ...linhas[1], preco: 2999 }],
    ]);
    expect(soMudancas(linhas, anteriores).map((l) => l.ativo_id)).toEqual(["ETH"]);
    expect(soMudancas(linhas, new Map()).length).toBe(2);
  });

  it("lê a dominância do BTC", () => {
    expect(dominanciaBtc({ data: { market_cap_percentage: { btc: 57.8, eth: 11 } } })).toBe(57.8);
    expect(dominanciaBtc({ data: { market_cap_percentage: {} } })).toBeNull();
  });
});

describe("histórico", () => {
  it("um ponto por janela de 5 min", () => {
    expect(tsHistorico(new Date("2026-12-04T15:04:59Z"))).toBe("2026-12-04T15:00:00.000Z");
    expect(tsHistorico(new Date("2026-12-04T15:05:00Z"))).toBe("2026-12-04T15:05:00.000Z");
  });
});

describe("medo e ganância", () => {
  it("traduz a classificação", () => {
    expect(rotuloMedoGanancia("Extreme Fear", 6)).toBe("Medo extremo");
    expect(rotuloMedoGanancia("Fear", 30)).toBe("Medo");
    expect(rotuloMedoGanancia("Neutral", 50)).toBe("Neutro");
    expect(rotuloMedoGanancia("Greed", 60)).toBe("Ganância");
    expect(rotuloMedoGanancia("Extreme Greed", 90)).toBe("Ganância extrema");
  });

  it("classificação desconhecida usa a faixa do valor", () => {
    expect(rotuloMedoGanancia("???", 80)).toBe("Ganância extrema");
    expect([0, 24, 25, 44, 45, 55, 56, 75, 76, 100].map(rotuloPorValor)).toEqual([
      "Medo extremo",
      "Medo extremo",
      "Medo",
      "Medo",
      "Neutro",
      "Neutro",
      "Ganância",
      "Ganância",
      "Ganância extrema",
      "Ganância extrema",
    ]);
  });

  it("lê a resposta do alternative.me", () => {
    const resp = { data: [{ value: "6", value_classification: "Extreme Fear", timestamp: "1796342400" }] };
    expect(lerMedoGanancia(resp)).toEqual({ valor: 6, rotulo: "Medo extremo" });
    expect(lerMedoGanancia({ data: [] })).toBeNull();
    expect(lerMedoGanancia({ data: [{ value: "abc", value_classification: "Fear", timestamp: "0" }] })).toBeNull();
  });
});
