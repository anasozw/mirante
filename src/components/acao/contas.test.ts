import { describe, expect, it } from "vitest";
import { montarLinha } from "@/components/teto/calculos";
import { ativosExemplo, cotacoesExemplo, fundamentosExemplo } from "@/dados-exemplo";
import { brlCompacto, cartoesIndicadores, recortarPeriodo } from "./contas";

const DIA = 86_400_000;

function linha(id: string) {
  const ativo = ativosExemplo.find((a) => a.id === id)!;
  const f = fundamentosExemplo.find((x) => x.ativo_id === id)!;
  return { l: montarLinha(ativo, cotacoesExemplo.find((c) => c.ativo_id === id), f), f };
}

describe("cartoesIndicadores", () => {
  it("12 cartões, todos com explicação", () => {
    const { l, f } = linha("PETR4");
    const cartoes = cartoesIndicadores(l, f);
    expect(cartoes.map((c) => c.nome)).toEqual([
      "P/L",
      "P/VP",
      "DY",
      "ROE",
      "LPA",
      "VPA",
      "DPA 12m",
      "Payout",
      "Valor de mercado",
      "Lucro líquido",
      "Patrimônio líquido",
      "Liquidez média 2m",
    ]);
    for (const c of cartoes) expect(c.ajuda.length).toBeGreaterThan(20);
    expect(cartoes.find((c) => c.chave === "roe")!.valor).toBe("19,7%");
  });

  it("LPA ≤ 0 (MGLU3 com prejuízo): P/L vira –", () => {
    const { l, f } = linha("MGLU3");
    const pl = cartoesIndicadores({ ...l, lpa: -0.12 }, f).find((c) => c.chave === "pl")!;
    expect(pl.valor).toBe("–");
  });

  it("sem fundamentos: os campos da rodada 2 ficam –", () => {
    const { l } = linha("ITUB4");
    const cartoes = cartoesIndicadores(l, null);
    expect(cartoes.find((c) => c.chave === "roe")!.valor).toBe("–");
    expect(cartoes.find((c) => c.chave === "valor_mercado")!.valor).toBe("–");
  });
});

describe("brlCompacto", () => {
  it("abrevia com R$", () => {
    expect(brlCompacto(543.65e9)).toBe("R$ 543,65 bi");
    expect(brlCompacto(null)).toBe("–");
  });
});

describe("recortarPeriodo", () => {
  const pontos = Array.from({ length: 800 }, (_, i) => ({ t: i * DIA, v: i }));

  it("conta a partir do último ponto", () => {
    expect(recortarPeriodo(pontos, "1M")).toHaveLength(32);
    expect(recortarPeriodo(pontos, "1A")[0].t).toBe((799 - 366) * DIA);
    expect(recortarPeriodo(pontos, "5A")).toHaveLength(800);
  });

  it("lista vazia", () => {
    expect(recortarPeriodo([], "6M")).toEqual([]);
  });
});
