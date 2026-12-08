import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { Database } from "../../src/types/banco";
import { diasAteHalving, lerAltura, paraDetalhes, paraHistoricoDiario, proximoHalving, siteOficial, taxaRecomendada, type GraficoCoinGecko, type MoedaCoinGecko, type TaxasMempool } from "./detalhes";
import { indicadoresGlobais, medoGananciaPorDia, paraCotacoes, type GlobalCoinGecko, type MercadoCoinGecko, type RespostaMedoGanancia } from "./fontes";
import { criarFila } from "./limite";
import { casasPeloPreco, idDoSimbolo, planejarAtivos } from "./top100";

const ler = (nome: string) => readFileSync(fileURLToPath(new URL(`./__fixtures__/${nome}`, import.meta.url)), "utf8");
const json = <T>(nome: string) => JSON.parse(ler(nome)) as T;
type AtivoRow = Database["public"]["Tables"]["ativos"]["Row"];
const ativo = (id: string, tipo: AtivoRow["tipo"] = "cripto", rank: number | null = null): AtivoRow => ({
  id, nome: id, tipo, grupo: tipo === "cripto" ? "cripto" : null, casas: 2, ordem: 1, fonte: "coingecko", logo_url: null, rank, adicionado_por_usuario: false,
});

const top = json<MercadoCoinGecko[]>("mercados-top100.json");

describe("top 100", () => {
  it("ids pelo símbolo", () => {
    expect(idDoSimbolo("figr_heloc")).toBe("FIGR_HELOC");
    expect(idDoSimbolo("币安人生")).toBeNull();
    expect(casasPeloPreco(47000)).toBe(0);
    expect(casasPeloPreco(0.0000033)).toBe(8);
  });

  it("planeja ativos: lista fixa, novos, rank nulo para quem saiu", () => {
    const plano = planejarAtivos(top, [ativo("BTC", "cripto", 1), ativo("TON", "cripto", 10), ativo("VELHA", "cripto", 50), ativo("U", "indice")]);
    expect(plano.porCoinGecko.size).toBe(100);
    expect(plano.porCoinGecko.get("the-open-network")).toBe("TON");
    expect(plano.porCoinGecko.get("bianrensheng")).toBe("BIANRENSHENG");
    expect(plano.porCoinGecko.get("united-stables")).toBe("UNITED-STABLES");
    expect(plano.novos.find((a) => a.id === "ETH")).toMatchObject({ tipo: "cripto", grupo: "cripto", fonte: "coingecko", rank: 2, casas: 0 });
    expect(plano.alterados.find((a) => a.id === "VELHA")?.rank).toBeNull();
    expect(new Set(plano.porCoinGecko.values()).size).toBe(100);
  });

  it("cotações com todas as variações", () => {
    const [btc] = paraCotacoes(top, new Map([["bitcoin", "BTC"]]));
    expect(btc.var_1h).toBeTypeOf("number");
    expect(btc.var_30d).toBeTypeOf("number");
    expect(btc.var_1a).toBeTypeOf("number");
    expect(btc.volume_24h).toBeGreaterThan(0);
  });
});

describe("detalhes e histórico", () => {
  it("detalhes do bitcoin", () => {
    const d = paraDetalhes("BTC", top[0], json<MoedaCoinGecko>("moeda-bitcoin.json"), new Date("2026-12-08T00:00:00Z"));
    expect(d).toMatchObject({ ativo_id: "BTC", oferta_max: 21_000_000, ath_data: "2025-10-06", atl_data: "2013-07-05", site: "https://www.bitcoin.org/" });
    expect(d.descricao).toContain("bitcoin");
    expect(siteOficial({ id: "x", links: { homepage: ["", "javascript:alert(1)"] } })).toBeNull();
  });

  it("histórico diário: ponto de 00:00 UTC é o fechamento da véspera", () => {
    const linhas = paraHistoricoDiario("BTC", json<GraficoCoinGecko>("grafico-bitcoin.json"));
    expect(linhas[0].data).toBe("2025-12-08");
    expect(linhas.at(-1)?.data).toBe("2026-12-08");
    expect(new Set(linhas.map((l) => l.data)).size).toBe(linhas.length);
  });
});

describe("indicadores", () => {
  it("global", () => {
    const chaves = indicadoresGlobais(json<GlobalCoinGecko>("global.json")).map((i) => i.chave);
    expect(chaves).toEqual(["valor_mercado_total", "var_valor_mercado_total", "dominancia_btc", "dominancia_eth", "volume_total_24h"]);
  });
  it("medo e ganância por dia", () => {
    expect(medoGananciaPorDia(json<RespostaMedoGanancia>("medo-ganancia.json"))).toEqual([
      { data: "2026-12-07", valor: 6 },
      { data: "2026-12-08", valor: 7 },
    ]);
  });
  it("rede Bitcoin", () => {
    expect(taxaRecomendada(json<TaxasMempool>("mempool-taxas.json"))).toBe(3);
    const altura = lerAltura(ler("mempool-altura.txt"));
    expect(altura).toBe(979289);
    expect(proximoHalving(979289)).toBe(1_050_000);
    expect(diasAteHalving(979289)).toBe(492);
    expect(lerAltura("abc")).toBeNull();
  });
});

describe("fila", () => {
  it("espera o intervalo entre chamadas", async () => {
    let t = 0;
    const esperas: number[] = [];
    const fila = criarFila(1000, async (ms) => { esperas.push(ms); t += ms; }, () => t);
    await Promise.all([fila(async () => 1), fila(async () => 2), fila(async () => 3)]);
    expect(esperas).toEqual([1000, 1000]);
  });
});
