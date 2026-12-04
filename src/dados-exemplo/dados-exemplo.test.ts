import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  REFERENCIA_EXEMPLO,
  ativosExemplo,
  cotacoesExemplo,
  dividendosExemplo,
  fundamentosExemplo,
  historicoExemplo,
  noticiasExemplo,
} from ".";
import { CARTOES_PANORAMA } from "@/types/rotulos";

const ids = new Set(ativosExemplo.map((a) => a.id));

describe("dados de exemplo", () => {
  it("ids únicos", () => {
    expect(ids.size).toBe(ativosExemplo.length);
  });

  it("seed.sql tem exatamente os mesmos ativos", () => {
    const sql = readFileSync(
      fileURLToPath(new URL("../../supabase/seed.sql", import.meta.url)),
      "utf8",
    );
    const doSeed = [...sql.matchAll(/^\s+\('([^']+)',\s*'((?:[^']|'')*)',\s*'(\w+)',\s*(null|'\w+'),\s*(\d+),\s*(\d+),\s*'(\w+)'\)/gm)].map(
      (m) => ({
        id: m[1],
        nome: m[2].replace(/''/g, "'"),
        tipo: m[3],
        grupo: m[4] === "null" ? null : m[4].slice(1, -1),
        casas: Number(m[5]),
        ordem: Number(m[6]),
        fonte: m[7],
      }),
    );
    expect(doSeed).toEqual(ativosExemplo);
  });

  it("tem os ativos do protótipo", () => {
    const porTipo = (t: string) => ativosExemplo.filter((a) => a.tipo === t).length;
    expect(porTipo("acao")).toBe(12);
    expect(porTipo("cripto")).toBe(12);
    for (const id of CARTOES_PANORAMA) expect(ids.has(id)).toBe(true);
  });

  it("toda cotação aponta para um ativo e todo ativo tem cotação", () => {
    expect(new Set(cotacoesExemplo.map((c) => c.ativo_id))).toEqual(ids);
  });

  it("cripto tem 7d e valor de mercado", () => {
    const cripto = new Set(ativosExemplo.filter((a) => a.tipo === "cripto").map((a) => a.id));
    for (const c of cotacoesExemplo.filter((c) => cripto.has(c.ativo_id))) {
      expect(c.var_7d).not.toBeNull();
      expect(c.valor_mercado).toBeGreaterThan(0);
    }
  });

  it("fundamentos para cada ação", () => {
    const acoes = ativosExemplo.filter((a) => a.tipo === "acao").map((a) => a.id);
    expect(fundamentosExemplo.map((f) => f.ativo_id).sort()).toEqual([...acoes].sort());
  });

  it("dividendos dos últimos 12 meses somam o dpa_12m", () => {
    const limite = "2025-12-04";
    for (const f of fundamentosExemplo) {
      const soma = dividendosExemplo
        .filter((d) => d.ativo_id === f.ativo_id && d.data_com > limite)
        .reduce((s, d) => s + d.valor, 0);
      expect(soma).toBeCloseTo(f.dpa_12m ?? 0, 3);
    }
  });

  it("histórico: 24 pontos por ativo, terminando no preço atual", () => {
    const h = historicoExemplo();
    expect(h.length).toBe(cotacoesExemplo.length * 24);
    const btc = h.filter((p) => p.ativo_id === "BTC");
    expect(btc.at(-1)?.preco).toBe(96300);
    expect(btc.at(-1)?.ts).toBe(REFERENCIA_EXEMPLO.toISOString());
  });

  it("notícias da mais nova para a mais antiga, com ids e urls únicos", () => {
    const n = noticiasExemplo();
    const datas = n.map((x) => x.publicada_em);
    expect(datas).toEqual([...datas].sort().reverse());
    expect(new Set(n.map((x) => x.id)).size).toBe(n.length);
    expect(new Set(n.map((x) => x.url)).size).toBe(n.length);
  });

  it("5 notícias de cripto do protótipo, todas em criptos que existem", () => {
    const cripto = noticiasExemplo().filter((x) => x.tema === "cripto");
    expect(cripto).toHaveLength(5);
    expect(cripto[0].titulo).toMatch(/^Bitcoin volta a subir/);
    expect(cripto.map((x) => x.impacto)).toEqual(["alto", "medio", "medio", "baixo", "baixo"]);
    const criptos = new Set(ativosExemplo.filter((a) => a.tipo === "cripto").map((a) => a.id));
    for (const x of cripto) for (const a of x.ativos ?? []) expect(criptos.has(a)).toBe(true);
  });

  it("notícias nas últimas 24 h, citando ativos que existem", () => {
    for (const n of noticiasExemplo()) {
      const idade = REFERENCIA_EXEMPLO.getTime() - new Date(n.publicada_em).getTime();
      expect(idade).toBeLessThan(24 * 3_600_000);
      for (const a of n.ativos ?? []) expect(ids.has(a)).toBe(true);
    }
  });
});
