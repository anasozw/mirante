import { describe, expect, it } from "vitest";
import { classificarRegiao, regioesDoTitulo } from "./regiao";

describe("região", () => {
  it("pelo título", () => {
    expect(regioesDoTitulo("Copom mantém a Selic")).toEqual(["brasil"]);
    expect(regioesDoTitulo("Bitcoin volta a subir após dados de emprego nos EUA")).toEqual(["eua", "mundo"]);
    expect(regioesDoTitulo("Brazil Unveils Debut Panda Bond as Lula Bolsters China Ties")).toEqual(["brasil", "china"]);
    expect(regioesDoTitulo("ECB Hike This Month Would Be Proportionate Response, Lane Says")).toEqual(["europa"]);
    expect(regioesDoTitulo("Bitcoin passa de US$ 100 mil")).toEqual(["mundo"]);
  });
  it("ativo citado da B3 é Brasil", () => {
    expect(regioesDoTitulo("Taesa aprova dividendos", ["TAEE11"])).toEqual(["brasil"]);
  });
  it("sem pista, vale a fonte", () => {
    expect(classificarRegiao("Dólar fecha em queda", [], "brasil")).toEqual(["brasil"]);
    expect(classificarRegiao("Chevron CEO Says Oil Market Remains Fragile", [], "eua")).toEqual(["eua", "mundo"]);
  });
});
