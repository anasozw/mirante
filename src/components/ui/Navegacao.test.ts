import { describe, expect, it } from "vitest";
import { abaAtiva } from "./Navegacao";

describe("abaAtiva", () => {
  it("marca a aba certa", () => {
    expect(abaAtiva("/")).toBe("/");
    expect(abaAtiva("/cripto")).toBe("/cripto");
    expect(abaAtiva("/teto")).toBe("/teto");
    expect(abaAtiva("/acao/PETR4")).toBe("/teto");
    expect(abaAtiva("/comparar")).toBe("/comparar");
    expect(abaAtiva("/noticias")).toBe("/noticias");
    expect(abaAtiva("/outra")).toBeNull();
    expect(abaAtiva("/criptomoedas")).toBeNull();
  });
});
