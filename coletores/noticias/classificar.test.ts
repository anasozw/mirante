import { describe, expect, it } from "vitest";
import { ativosDoSeed } from "./ativos-padrao";
import { classificar } from "./classificar";

const ATIVOS = ativosDoSeed();
const c = (titulo: string) => classificar(titulo, ATIVOS);

describe("lista de ativos do seed", () => {
  it("tem ações, índices e criptos", () => {
    const ids = ATIVOS.map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(["IBOV", "PETR4", "VALE3", "BTC", "USDBRL", "BRENT"]));
    expect(ATIVOS.find((a) => a.id === "PETR4")).toMatchObject({ nome: "Petrobras", tipo: "acao" });
  });
});

describe("classificar · ativos", () => {
  it("acha tickers e nomes de empresas", () => {
    expect(c("PETR4 sobe 3% após anúncio de dividendos").ativos).toContain("PETR4");
    expect(c("Petrobras anuncia novo plano de investimentos").ativos).toContain("PETR4");
    expect(c("Itaú e Bradesco divulgam lucro acima do esperado").ativos).toEqual(
      expect.arrayContaining(["ITUB4", "BBDC4"]),
    );
  });

  it("outra classe da mesma empresa conta como a da lista (PETR3 → PETR4)", () => {
    expect(c("PETR3 lidera altas do dia").ativos).toContain("PETR4");
  });

  it("palavras-chave puxam os ativos ligados", () => {
    expect(c("Dólar sobe frente ao real com cenário fiscal no radar").ativos).toEqual(
      expect.arrayContaining(["USDBRL", "DXY"]),
    );
    expect(c("Fed indica que pode cortar juros no próximo ano").ativos).toEqual(
      expect.arrayContaining(["SPX", "IXIC", "DXY"]),
    );
    expect(c("Petróleo cai mais de 1% com estoques maiores nos EUA").ativos).toEqual(
      expect.arrayContaining(["BRENT", "WTI", "PETR4"]),
    );
    expect(c("Copom mantém a Selic e sinaliza cautela com a inflação").ativos).toEqual(
      expect.arrayContaining(["IBOV", "USDBRL"]),
    );
  });

  it("não confunde nome de empresa com palavra comum", () => {
    expect(c("Vale a pena investir em renda fixa com a Selic alta?").ativos).not.toContain("VALE3");
    expect(c("Vale anuncia produção de minério acima do esperado").ativos).toContain("VALE3");
    expect(c("Itaúsa aprova JCP").ativos).toEqual(["ITSA4"]);
    expect(c("Brava (BRAV3) despenca; Bradesco BBI pede calma").ativos).not.toContain("BBDC4");
    expect(c("BB Seguridade lucra mais no trimestre").ativos).toEqual(["BBSE3"]);
  });

  it("só devolve ids que existem na tabela de ativos", () => {
    const r = classificar("Petrobras e dólar em alta", [{ id: "PETR4", nome: "Petrobras", tipo: "acao" }]);
    expect(r.ativos).toEqual(["PETR4"]);
  });
});

describe("classificar · tema", () => {
  it.each([
    ["Copom mantém a Selic e sinaliza cautela com a inflação", "juros"],
    ["Fed indica que pode cortar juros no próximo ano", "juros"],
    ["Dólar fecha em queda de 1% com fluxo estrangeiro", "cambio"],
    ["Petróleo cai mais de 1% com estoques maiores nos EUA", "commodities"],
    ["Minério de ferro sobe na China", "commodities"],
    ["Taesa aprova pagamento de dividendos intermediários", "empresas"],
    ["Magazine Luiza tem prejuízo no terceiro trimestre", "empresas"],
    ["Bitcoin volta a subir após dados de emprego nos EUA", "cripto"],
    ["Ethereum e Solana caem após falha em rede", "cripto"],
    ["Haddad apresenta novo pacote fiscal ao Congresso", "politica"],
    ["Reforma tributária: o que muda nos impostos em 2027", "politica"],
  ])("%s → %s", (titulo, tema) => {
    expect(c(titulo).tema).toBe(tema);
  });

  it("criptografia não é cripto", () => {
    expect(c("Bancos correm para trocar criptografia por medo de computador quântico").tema).not.toBe("cripto");
  });
});

describe("classificar · impacto", () => {
  it("alto: juros, inflação ou banco central", () => {
    expect(c("Copom mantém a Selic em 15%").impacto).toBe("alto");
    expect(c("IPCA de novembro vem acima do esperado").impacto).toBe("alto");
    expect(c("Banco Central do Japão sobe juros pela primeira vez em 17 anos").impacto).toBe("alto");
    expect(c("Powell diz que o Fed não tem pressa").impacto).toBe("alto");
  });

  it("alto: várias empresas grandes", () => {
    expect(c("Petrobras, Vale e Itaú puxam alta do Ibovespa").impacto).toBe("alto");
  });

  it("médio: cita um ativo", () => {
    expect(c("Taesa aprova pagamento de dividendos intermediários").impacto).toBe("medio");
    expect(c("Dólar fecha em queda com fluxo estrangeiro").impacto).toBe("medio");
    expect(c("Bitcoin passa de US$ 100 mil").impacto).toBe("medio");
  });

  it("baixo: o resto", () => {
    expect(c("Reforma tributária: o que muda nos impostos em 2027").impacto).toBe("baixo");
  });
});

describe("classificar · relevância", () => {
  it("descarta o que não mexe com o mercado", () => {
    expect(c("Mega-Sena acumula e prêmio vai a R$ 50 milhões").relevante).toBe(false);
    expect(c("Veja a previsão do tempo para o fim de semana").relevante).toBe(false);
  });

  it("mantém o que tem tema ou ativo", () => {
    expect(c("Dólar sobe com cenário fiscal").relevante).toBe(true);
    expect(c("Reforma tributária avança no Senado").relevante).toBe(true);
  });
});

describe("classificar · banco central (rodada 2)", () => {
  // títulos reais (g1, Folha, InfoMoney, 2025–2026)
  it("alto só com juros, câmbio ou inflação", () => {
    expect(c("Sob 'efeito Trabuco', BC deve encerrar 2026 com Selic parada em 13,75% ao ano").impacto).toBe("alto");
    expect(c("BC faz leilão de dólar à vista para conter alta da moeda").impacto).toBe("alto");
    expect(c("Galípolo diz que BC vai perseguir a meta de inflação").impacto).toBe("alto");
  });
  it("sem esse assunto é médio", () => {
    expect(c("BC decreta liquidação extrajudicial do Banco Master").impacto).toBe("medio");
    expect(c("BC liquida fintech por falhas em controles").impacto).toBe("medio");
    expect(
      c("Seria 'importante' aproveitar a disposição do Congresso para avançar nas indicações ao BC, diz Durigan").impacto,
    ).toBe("medio");
  });
});

describe("classificar · manchetes em inglês", () => {
  it("entende os assuntos principais", () => {
    expect(c("Fed survey: After a December hike, inflation worries point to another one by spring").tema).toBe("juros");
    expect(c("Chevron CEO Says Oil Market ‘Remains Very Fragile’").tema).toBe("commodities");
    expect(c("Elon Musk’s new gadget review").relevante).toBe(false);
  });
});

describe("classificar · idioma", () => {
  it("déficit em inglês não puxa Ibovespa e dólar", () => {
    const t = "US trade deficit widens 15% as record imports signal drag on fourth-quarter growth";
    expect(classificar(t, ATIVOS, "", "en").ativos).not.toContain("IBOV");
    expect(c("Governo prevê déficit menor em 2027").ativos).toContain("IBOV");
  });
});
