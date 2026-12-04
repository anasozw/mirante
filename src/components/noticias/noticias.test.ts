import { describe, expect, it } from "vitest";
import { noticiasExemplo, REFERENCIA_EXEMPLO } from "@/dados-exemplo";
import type { Noticia } from "@/types";
import { FILTROS_INICIAIS, filtrarNoticias } from "./filtrar";
import { TEMAS_NOTICIA as TEMAS, rotuloTema } from "@/types/rotulos";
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
