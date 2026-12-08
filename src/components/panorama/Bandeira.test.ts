import { describe, expect, it } from "vitest";
import { ativosExemplo } from "@/dados-exemplo";
import { PAISES_ATIVO } from "./Bandeira";

describe("bandeiras", () => {
  it("todo índice e moeda do seed tem bandeira; moedas têm duas (base e cotada)", () => {
    for (const a of ativosExemplo.filter((x) => x.tipo === "indice" || x.tipo === "moeda")) {
      expect(PAISES_ATIVO[a.id], a.id).toBeDefined();
      if (a.tipo === "moeda") expect(PAISES_ATIVO[a.id]).toHaveLength(2);
    }
  });
});
