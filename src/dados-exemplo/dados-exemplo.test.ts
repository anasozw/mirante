import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  FIM_DIARIO_EXEMPLO,
  IDS_HISTORICO_DIARIO_EXEMPLO,
  REFERENCIA_EXEMPLO,
  ativosExemplo,
  criptoDetalhesExemplo,
  criptosTop50Exemplo,
  historicoDiarioExemplo,
  medoGananciaHistoricoExemplo,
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
    // o seed só tem as colunas da 0001; logo_url, rank e adicionado_por_usuario vêm dos coletores
    expect(doSeed).toEqual(
      ativosExemplo.map(({ id, nome, tipo, grupo, casas, ordem, fonte }) => ({ id, nome, tipo, grupo, casas, ordem, fonte })),
    );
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

  it("índices novos da rodada 2 e Nasdaq Composite", () => {
    for (const id of ["RUT", "GSPTSE", "SZSE", "BSESN"]) expect(ids.has(id)).toBe(true);
    expect(ativosExemplo.find((a) => a.id === "IXIC")?.nome).toBe("Nasdaq Composite");
  });
});

describe("dados de exemplo da rodada 2", () => {
  const preco = new Map(cotacoesExemplo.map((c) => [c.ativo_id, c.preco]));

  it("histórico diário: cartões do Panorama, ações e 5 maiores criptos", () => {
    const acoes = ativosExemplo.filter((a) => a.tipo === "acao").map((a) => a.id);
    expect(IDS_HISTORICO_DIARIO_EXEMPLO).toEqual(
      expect.arrayContaining([...CARTOES_PANORAMA, ...acoes, "BTC", "ETH", "XRP", "SOL", "BNB"]),
    );
    expect(IDS_HISTORICO_DIARIO_EXEMPLO).not.toContain("DOGE");
    expect(historicoDiarioExemplo("DOGE")).toEqual([]);
  });

  it("histórico diário: 2 anos, datas em ordem, termina no preço atual", () => {
    for (const id of IDS_HISTORICO_DIARIO_EXEMPLO) {
      const s = historicoDiarioExemplo(id);
      expect(s.at(-1)).toEqual({ ativo_id: id, data: FIM_DIARIO_EXEMPLO, fechamento: preco.get(id) });
      const datas = s.map((p) => p.data);
      expect(datas).toEqual([...datas].sort());
      expect(new Set(datas).size).toBe(datas.length);
      expect(datas[0] <= "2024-12-05").toBe(true);
      expect(s.every((p) => p.fechamento > 0)).toBe(true);
    }
    // cripto todo dia; o resto só em dias úteis
    expect(historicoDiarioExemplo("BTC").length).toBe(731);
    const ibov = historicoDiarioExemplo("IBOV");
    expect(ibov.every((p) => ![0, 6].includes(new Date(`${p.data}T00:00:00Z`).getUTCDay()))).toBe(true);
  });

  it("histórico diário é sempre o mesmo (servidor e navegador batem)", () => {
    expect(historicoDiarioExemplo("PETR4")).toEqual(historicoDiarioExemplo("PETR4"));
  });

  it("cotações têm os campos novos; var_1h só em cripto", () => {
    for (const c of cotacoesExemplo) {
      const cripto = ativosExemplo.find((a) => a.id === c.ativo_id)?.tipo === "cripto";
      expect(c.var_30d).not.toBeNull();
      expect(c.var_1a).not.toBeNull();
      expect(c.var_1h === null).toBe(!cripto);
    }
  });

  it("detalhes das 12 criptos do seed", () => {
    const criptos = ativosExemplo.filter((a) => a.tipo === "cripto").map((a) => a.id);
    expect(criptoDetalhesExemplo.map((d) => d.ativo_id)).toEqual(criptos);
    const btc = criptoDetalhesExemplo[0];
    expect(btc.oferta_max).toBe(21_000_000);
    expect(btc.fdv).toBe(96300 * 21_000_000);
    expect(criptoDetalhesExemplo.every((d) => d.descricao?.includes("exemplo"))).toBe(true);
  });

  it("medo e ganância: 30 dias seguidos, termina no valor de hoje", () => {
    const h = medoGananciaHistoricoExemplo();
    expect(h).toHaveLength(30);
    expect(h.at(-1)).toEqual({ chave: "medo_ganancia", data: FIM_DIARIO_EXEMPLO, valor: 38 });
    expect(h.every((p) => p.valor >= 0 && p.valor <= 100)).toBe(true);
  });

  it("Top 50: criptos do rank 13 a 50, fora do seed", () => {
    const { ativos, cotacoes } = criptosTop50Exemplo;
    expect(ativos.map((a) => a.rank)).toEqual(Array.from({ length: 38 }, (_, i) => 13 + i));
    for (const a of ativos) expect(ids.has(a.id)).toBe(false);
    expect(new Set(ativos.map((a) => a.id)).size).toBe(38);
    expect(cotacoes.map((c) => c.ativo_id)).toEqual(ativos.map((a) => a.id));
    // as 12 do seed têm rank 1 a 12
    expect(ativosExemplo.filter((a) => a.tipo === "cripto").map((a) => a.rank)).toEqual(
      Array.from({ length: 12 }, (_, i) => i + 1),
    );
  });

  it("fundamentos têm os campos da página da ação e a Resiliência", () => {
    for (const f of fundamentosExemplo) {
      expect(f.roe).not.toBeNull();
      expect(f.valor_mercado).toBeGreaterThan(0);
      expect(f.resiliencia).toBeGreaterThanOrEqual(0);
      expect(f.resiliencia).toBeLessThanOrEqual(100);
      expect(Object.keys(f.resiliencia_partes ?? {}).sort()).toEqual(
        ["cobertura_juros", "dividendo_estresse", "endividamento", "estabilidade_lucro", "liquidez"],
      );
    }
  });

  it("notícias têm os campos novos, com exemplos de outras fontes e de tradução", () => {
    const n = noticiasExemplo();
    expect(n.every((x) => Array.isArray(x.outras_fontes) && x.regiao.length > 0)).toBe(true);
    expect(n.some((x) => x.outras_fontes.length > 0)).toBe(true);
    const traduzida = n.find((x) => x.titulo_original !== null);
    expect(traduzida?.idioma).toBe("en");
  });
});
