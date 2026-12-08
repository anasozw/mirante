import { describe, expect, it } from "vitest";
import { rotuloMedoGanancia } from "./MedoGanancia";

describe("rotuloMedoGanancia", () => {
  it("faixas", () => {
    expect(rotuloMedoGanancia(10)).toBe("Medo extremo");
    expect(rotuloMedoGanancia(38)).toBe("Medo");
    expect(rotuloMedoGanancia(50)).toBe("Neutro");
    expect(rotuloMedoGanancia(60)).toBe("Ganância");
    expect(rotuloMedoGanancia(90)).toBe("Ganância extrema");
  });
});
