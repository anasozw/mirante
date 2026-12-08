import { describe, expect, it } from "vitest";
import { agrupar, juntarFonte, mesmoFato, semelhanca, separarFontes, type Candidata, type Existente } from "./agrupar";

const H = 60 * 60 * 1000;
const T0 = Date.parse("2026-12-04T15:00:00Z");
const em = (horas: number) => new Date(T0 + horas * H).toISOString();

function cand(titulo: string, fonte: string, horas = 0, url = `https://${fonte.replace(/\W/g, "")}.invalid/${encodeURIComponent(titulo)}`): Candidata {
  return { titulo, url, fonte, publicada_em: em(horas), impacto: "medio", tema: null, ativos: [], outras_fontes: [] };
}

describe("semelhanca", () => {
  it("títulos iguais = 1; sem nada em comum = 0", () => {
    expect(semelhanca("Dólar sobe com fiscal", "Dólar sobe com fiscal")).toBe(1);
    expect(semelhanca("Dólar sobe com fiscal", "Bitcoin passa de 100 mil")).toBe(0);
  });

  it("ignora acentos, caixa e palavras vazias", () => {
    expect(semelhanca("Copom mantém a Selic em 15%", "COPOM MANTEM SELIC EM 15%")).toBe(1);
  });
});

describe("mesmoFato", () => {
  it("títulos muito parecidos em portais diferentes", () => {
    expect(
      mesmoFato(
        { titulo: "Copom mantém a Selic em 15% e sinaliza cautela", publicada_em: em(0) },
        { titulo: "Copom mantém Selic em 15% ao ano e sinaliza cautela com inflação", publicada_em: em(1) },
      ),
    ).toBe(true);
  });

  it("mesmo ticker deixa a régua mais baixa", () => {
    expect(
      mesmoFato(
        { titulo: "Brava Energia (BRAV3): ações caem forte com queda da produção e do petróleo", publicada_em: em(0) },
        { titulo: "Brava (BRAV3) despenca após queda na produção, mas BBI vê problema passageiro", publicada_em: em(0.5) },
      ),
    ).toBe(true);
  });

  it("assuntos parecidos, fatos diferentes", () => {
    expect(
      mesmoFato(
        { titulo: "Dólar sobe com cenário fiscal no radar", publicada_em: em(0) },
        { titulo: "Dólar cai após dados de emprego nos EUA", publicada_em: em(1) },
      ),
    ).toBe(false);
  });

  it("mais de 6 h de diferença não junta", () => {
    const titulo = "Copom mantém a Selic em 15%";
    expect(mesmoFato({ titulo, publicada_em: em(0) }, { titulo, publicada_em: em(6.5) })).toBe(false);
    expect(mesmoFato({ titulo, publicada_em: em(0) }, { titulo, publicada_em: em(5.9) })).toBe(true);
  });
});

describe("fontes", () => {
  const g1 = { fonte: "g1", url: "https://g1.invalid/x" };
  it("junta { fonte, url } sem repetir", () => {
    expect(juntarFonte("InfoMoney", [], g1)).toEqual([g1]);
    expect(juntarFonte("InfoMoney", [g1], { fonte: "g1", url: "https://g1.invalid/y" })).toBeNull();
    expect(juntarFonte("InfoMoney", [], { fonte: "InfoMoney", url: "https://outra.invalid" })).toBeNull();
  });
  it("notícias antigas, com os portais juntados em `fonte`", () => {
    expect(juntarFonte("InfoMoney · g1", [], g1)).toBeNull();
    expect(separarFontes("InfoMoney · g1 · Folha")).toEqual(["InfoMoney", "g1", "Folha"]);
  });
});

describe("agrupar", () => {
  it("url já gravada não entra de novo", () => {
    const existentes: Existente[] = [
      { id: 1, titulo: "Copom mantém a Selic", url: "https://a.invalid/1", fonte: "InfoMoney", publicada_em: em(0), outras_fontes: [] },
    ];
    const r = agrupar([cand("Copom mantém a Selic", "InfoMoney", 0, "https://a.invalid/1")], existentes);
    expect(r.inserir).toEqual([]);
    expect(r.atualizar).toEqual([]);
    expect(r.repetidas).toBe(1);
  });

  it("mesmo fato de outro portal acrescenta a fonte na notícia gravada", () => {
    const existentes: Existente[] = [
      { id: 7, titulo: "Copom mantém a Selic em 15%", url: "https://a.invalid/1", fonte: "InfoMoney", publicada_em: em(0), outras_fontes: [] },
    ];
    const r = agrupar([cand("Copom mantém Selic em 15%", "g1", 1), cand("Copom mantém a Selic em 15%", "Folha", 2)], existentes);
    expect(r.inserir).toEqual([]);
    expect(r.atualizar).toEqual([
      {
        id: 7,
        outras_fontes: [
          { fonte: "g1", url: "https://g1.invalid/Copom%20mant%C3%A9m%20Selic%20em%2015%25" },
          { fonte: "Folha", url: "https://Folha.invalid/Copom%20mant%C3%A9m%20a%20Selic%20em%2015%25" },
        ],
      },
    ]);
    expect(r.repetidas).toBe(2);
  });

  it("dentro da mesma rodada: fica a mais antiga, com as outras fontes", () => {
    const r = agrupar(
      [
        cand("Brava (BRAV3) despenca 6% após produzir menos em novembro; Bradesco BBI pede calma", "Money Times", 1),
        cand("Brava (BRAV3) despenca após queda na produção, mas BBI vê problema passageiro; petróleo", "Seu Dinheiro", 0),
        cand("Brava Energia (BRAV3): ações caem forte com queda da produção e do petróleo", "InfoMoney", 0.5),
        cand("Dólar sobe com cenário fiscal no radar", "g1", 0.2),
      ],
      [],
    );
    expect(r.inserir).toHaveLength(2);
    const brava = r.inserir.find((n) => n.titulo.includes("BRAV3"))!;
    expect(brava.fonte).toBe("Seu Dinheiro");
    expect(brava.outras_fontes.map((o) => o.fonte)).toEqual(["InfoMoney", "Money Times"]);
    expect(brava.publicada_em).toBe(em(0));
    expect(r.repetidas).toBe(2);
  });

  it("notícia gravada que já tem a fonte não é atualizada", () => {
    const existentes: Existente[] = [
      {
        id: 3,
        titulo: "Copom mantém a Selic em 15%",
        url: "https://a.invalid/1",
        fonte: "InfoMoney",
        publicada_em: em(0),
        outras_fontes: [{ fonte: "g1", url: "https://g1.invalid/velha" }],
      },
    ];
    const r = agrupar([cand("Copom mantém Selic em 15%", "g1", 1)], existentes);
    expect(r.atualizar).toEqual([]);
    expect(r.repetidas).toBe(1);
  });

  it("não muda as candidatas recebidas", () => {
    const a = cand("Copom mantém a Selic", "InfoMoney", 0);
    const b = cand("Copom mantém a Selic", "g1", 1);
    agrupar([a, b], []);
    expect(a.fonte).toBe("InfoMoney");
    expect(a.outras_fontes).toEqual([]);
  });
});
