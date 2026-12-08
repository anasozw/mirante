import { describe, expect, it } from "vitest";
import {
  COLUNAS_PADRAO,
  FILTROS_VAZIOS,
  alternarColuna,
  contagem,
  filtrosAtivos,
  lerColunas,
  numeroDoCampo,
  passaFiltros,
} from "./opcoesTabela";

describe("colunas", () => {
  it("sem nada salvo (ou lixo), as colunas padrão", () => {
    expect(lerColunas(null)).toEqual(COLUNAS_PADRAO);
    expect(lerColunas("{x")).toEqual(COLUNAS_PADRAO);
    expect(lerColunas('"teto"')).toEqual(COLUNAS_PADRAO);
  });

  it("lê o salvo na ordem da tabela e ignora chaves desconhecidas", () => {
    expect(lerColunas('["roe","teto","xpto"]')).toEqual(["teto", "roe"]);
    expect(lerColunas("[]")).toEqual([]);
  });

  it("liga e desliga mantendo a ordem", () => {
    expect(alternarColuna(["teto", "dy"], "pl")).toEqual(["teto", "dy", "pl"]);
    expect(alternarColuna(["teto", "dy"], "cotacao")).toEqual(["teto", "cotacao", "dy"]);
    expect(alternarColuna(["teto", "dy"], "teto")).toEqual(["dy"]);
  });
});

describe("filtros", () => {
  const boa = { margem: 0.2, dy: 0.08, resiliencia: 70 };
  const cara = { margem: -0.1, dy: 0.03, resiliencia: null };

  it("sem filtro, passa tudo", () => {
    expect(passaFiltros(boa, FILTROS_VAZIOS)).toBe(true);
    expect(passaFiltros(cara, FILTROS_VAZIOS)).toBe(true);
    expect(filtrosAtivos(FILTROS_VAZIOS)).toBe(0);
  });

  it("só com margem, DY mínimo em % e resiliência mínima (sem dado fica de fora)", () => {
    expect(passaFiltros(cara, { ...FILTROS_VAZIOS, soMargem: true })).toBe(false);
    expect(passaFiltros(boa, { ...FILTROS_VAZIOS, dyMin: 8 })).toBe(true);
    expect(passaFiltros(boa, { ...FILTROS_VAZIOS, dyMin: 8.5 })).toBe(false);
    expect(passaFiltros(boa, { ...FILTROS_VAZIOS, resilienciaMin: 70 })).toBe(true);
    expect(passaFiltros(cara, { ...FILTROS_VAZIOS, resilienciaMin: 0 })).toBe(false);
    expect(filtrosAtivos({ soMargem: true, dyMin: 6, resilienciaMin: null })).toBe(2);
  });

  it("campo numérico: vírgula, vazio e limites", () => {
    expect(numeroDoCampo("6,5", 0, 100)).toBe(6.5);
    expect(numeroDoCampo(" ", 0, 100)).toBeNull();
    expect(numeroDoCampo("abc", 0, 100)).toBeNull();
    expect(numeroDoCampo("150", 0, 100)).toBe(100);
    expect(numeroDoCampo("-3", 0, 100)).toBe(0);
  });
});

describe("contagem", () => {
  it("conta com margem e o resto como sem margem", () => {
    expect(contagem([{ margem: 0.1 }, { margem: 0 }, { margem: null }, { margem: -0.2 }])).toEqual({ total: 4, com: 1, sem: 3 });
  });
});
