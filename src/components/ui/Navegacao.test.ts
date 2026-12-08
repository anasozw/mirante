import { describe, expect, it } from "vitest";
import { ABAS, ICONES, abaAtiva } from "./Navegacao";

describe("abaAtiva", () => {
  it("marca a aba certa", () => {
    expect(abaAtiva("/")).toBe("/");
    expect(abaAtiva("/cripto")).toBe("/cripto");
    expect(abaAtiva("/teto")).toBe("/teto");
    expect(abaAtiva("/acao/PETR4")).toBe("/teto");
    expect(abaAtiva("/comparar")).toBe("/comparar");
    expect(abaAtiva("/noticias")).toBe("/noticias");
    expect(abaAtiva("/calendario")).toBe("/calendario");
    expect(abaAtiva("/outra")).toBeNull();
    expect(abaAtiva("/criptomoedas")).toBeNull();
  });
});

describe("ABAS", () => {
  it("Calendário depois de Notícias, e todo item tem ícone", () => {
    const hrefs = ABAS.map((a) => a.href);
    expect(hrefs.indexOf("/calendario")).toBe(hrefs.indexOf("/noticias") + 1);
    for (const h of hrefs) expect(ICONES[h]).toBeDefined();
  });
});
