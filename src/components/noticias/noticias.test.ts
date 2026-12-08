import { describe, expect, it } from "vitest";
import { noticiasExemplo, REFERENCIA_EXEMPLO } from "@/dados-exemplo";
import type { Noticia } from "@/types";
import { FILTROS_INICIAIS, citamAtivo, filtrarNoticias } from "./filtrar";
import { linkDoAtivo } from "./links";
import { alternarRegiao, escreverRegioes, lerRegioes, regioesDa } from "./regioes";
import { TEMAS_NOTICIA as TEMAS, rotuloTema } from "@/types/rotulos";
import { nomesDasFontes } from "./temas";
import { dentroDaJanela, ordenar } from "./useNoticias";

const lista = noticiasExemplo();

describe("filtrarNoticias", () => {
  it("sem filtro devolve tudo", () => {
    expect(filtrarNoticias(lista, FILTROS_INICIAIS)).toHaveLength(lista.length);
  });

  it("por impacto e por tema", () => {
    const altas = filtrarNoticias(lista, { ...FILTROS_INICIAIS, impacto: "alto" });
    expect(altas.length).toBeGreaterThan(0);
    expect(altas.every((n) => n.impacto === "alto")).toBe(true);
    const juros = filtrarNoticias(lista, { ...FILTROS_INICIAIS, tema: "juros" });
    expect(juros.every((n) => n.tema === "juros")).toBe(true);
    expect(juros.length).toBeGreaterThan(0);
  });

  it("busca sem acento e sem caixa, no título, nos ativos e no tema", () => {
    expect(filtrarNoticias(lista, { ...FILTROS_INICIAIS, busca: "petroleo" }).map((n) => n.titulo)).toEqual([
      expect.stringContaining("Petróleo"),
    ]);
    expect(filtrarNoticias(lista, { ...FILTROS_INICIAIS, busca: "taee11" })).toHaveLength(1);
    expect(filtrarNoticias(lista, { ...FILTROS_INICIAIS, busca: "câmbio dólar" })).toHaveLength(1);
    expect(filtrarNoticias(lista, { ...FILTROS_INICIAIS, busca: "xyz-nada" })).toEqual([]);
  });
});

describe("ordem e janela", () => {
  const n = (id: number, minutos: number): Noticia => ({
    ...lista[0],
    id,
    publicada_em: new Date(REFERENCIA_EXEMPLO.getTime() - minutos * 60_000).toISOString(),
  });

  it("mais novas primeiro; as que chegaram pelo Realtime no topo", () => {
    const itens = [n(1, 30), n(2, 5), n(3, 120)];
    expect(ordenar(itens, new Map()).map((x) => x.id)).toEqual([2, 1, 3]);
    expect(ordenar(itens, new Map([[3, 1000]])).map((x) => x.id)).toEqual([3, 2, 1]);
    expect(ordenar(itens, new Map([[3, 1000], [1, 2000]])).map((x) => x.id)).toEqual([1, 3, 2]);
  });

  it("tira o que tem mais de 24 h", () => {
    const itens = [n(1, 60), n(2, 25 * 60)];
    expect(dentroDaJanela(itens, REFERENCIA_EXEMPLO.getTime()).map((x) => x.id)).toEqual([1]);
  });
});

describe("temas", () => {
  it("os temas dos exemplos têm rótulo", () => {
    for (const x of lista) expect(TEMAS).toContain(x.tema);
    expect(rotuloTema("cambio")).toBe("Câmbio");
    expect(rotuloTema("outro")).toBe("outro");
    expect(rotuloTema(null)).toBeNull();
  });
});

describe("nomesDasFontes", () => {
  it("portal principal e os outros", () => {
    expect(nomesDasFontes({ fonte: "InfoMoney", outras_fontes: [{ fonte: "g1", url: "https://g1.invalid" }] })).toBe(
      "InfoMoney · g1",
    );
  });
  it("sem a coluna (antes da migration 0002)", () => {
    const antiga = { fonte: "InfoMoney · g1" } as Pick<Noticia, "fonte" | "outras_fontes">;
    expect(nomesDasFontes(antiga)).toBe("InfoMoney · g1");
  });
  it("a busca acha pelo nome de outro portal", () => {
    const n = noticiasExemplo().find((x) => x.outras_fontes.length > 0)!;
    const achadas = filtrarNoticias(noticiasExemplo(), { ...FILTROS_INICIAIS, busca: n.outras_fontes[0].fonte });
    expect(achadas.map((x) => x.id)).toContain(n.id);
  });
});

describe("regiões", () => {
  it("lê e escreve o filtro da URL", () => {
    expect(lerRegioes("eua,brasil,xyz,eua")).toEqual(["brasil", "eua"]);
    expect(lerRegioes(null)).toEqual([]);
    expect(escreverRegioes(["mundo", "brasil"])).toBe("brasil,mundo");
    expect(alternarRegiao(["brasil"], "eua")).toEqual(["brasil", "eua"]);
    expect(alternarRegiao(["brasil", "eua"], "brasil")).toEqual(["eua"]);
  });

  it("notícia sem região (antes da rodada 2) conta como Brasil", () => {
    expect(regioesDa({ regiao: [] })).toEqual(["brasil"]);
    expect(regioesDa({ regiao: ["eua", "mundo"] })).toEqual(["eua", "mundo"]);
  });

  it("filtra por várias regiões (qualquer uma)", () => {
    const eua = filtrarNoticias(lista, { ...FILTROS_INICIAIS, regioes: ["eua"] });
    expect(eua.length).toBeGreaterThan(0);
    expect(eua.every((n) => n.regiao.includes("eua"))).toBe(true);
    const duas = filtrarNoticias(lista, { ...FILTROS_INICIAIS, regioes: ["eua", "brasil"] });
    expect(duas.length).toBeGreaterThan(eua.length);
  });

  it("a busca acha pelo título original em inglês", () => {
    expect(filtrarNoticias(lista, { ...FILTROS_INICIAIS, busca: "signals" })).toHaveLength(1);
  });
});

describe("ativo", () => {
  it("citamAtivo filtra pelas que citam o ativo", () => {
    const btc = citamAtivo(lista, "btc");
    expect(btc.length).toBeGreaterThan(0);
    expect(btc.every((n) => n.ativos?.includes("BTC"))).toBe(true);
  });

  it("link do chip vai para a página do ativo", () => {
    expect(linkDoAtivo("PETR4")).toBe("/acao/PETR4");
    expect(linkDoAtivo("BTC")).toBe("/cripto/BTC");
    expect(linkDoAtivo("IBOV")).toBe("/");
    expect(linkDoAtivo("USDBRL")).toBe("/");
    expect(linkDoAtivo("ABCD3")).toBe("/acao/ABCD3");
  });
});
