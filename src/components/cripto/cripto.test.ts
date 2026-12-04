import { describe, expect, it } from "vitest";
import { REFERENCIA_EXEMPLO, noticiasExemplo } from "@/dados-exemplo";
import { rotuloMedoGanancia } from "./MedoGanancia";
import { filtrarNoticiasCripto } from "./useNoticiasCripto";

describe("filtrarNoticiasCripto", () => {
  const agora = REFERENCIA_EXEMPLO.getTime();

  it("as 5 de cripto mais recentes", () => {
    const l = filtrarNoticiasCripto(noticiasExemplo(), agora);
    expect(l).toHaveLength(5);
    expect(l.every((n) => n.tema === "cripto")).toBe(true);
    expect(l[0].titulo).toMatch(/^Bitcoin volta a subir/);
  });

  it("nada depois de 24 h", () => {
    expect(filtrarNoticiasCripto(noticiasExemplo(), agora + 25 * 3_600_000)).toEqual([]);
  });
});

describe("rotuloMedoGanancia", () => {
  it("faixas", () => {
    expect(rotuloMedoGanancia(10)).toBe("Medo extremo");
    expect(rotuloMedoGanancia(38)).toBe("Medo");
    expect(rotuloMedoGanancia(50)).toBe("Neutro");
    expect(rotuloMedoGanancia(60)).toBe("Ganância");
    expect(rotuloMedoGanancia(90)).toBe("Ganância extrema");
  });
});
