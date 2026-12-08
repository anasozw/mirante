import { describe, expect, it } from "vitest";
import {
  LimitePorHora,
  eAcaoNaLista,
  ipDoPedido,
  limparNome,
  normalizarTicker,
  validarCotacao,
} from "./validacao";

describe("normalizarTicker", () => {
  it("aceita tickers da B3 e limpa o que foi digitado", () => {
    expect(normalizarTicker(" egie3 ")).toBe("EGIE3");
    expect(normalizarTicker("TAEE11")).toBe("TAEE11");
    expect(normalizarTicker("b3sa3.sa")).toBe("B3SA3");
    expect(normalizarTicker("PETR4")).toBe("PETR4");
  });

  it("recusa o que não é ticker de ação da B3", () => {
    for (const x of ["AAPL", "PETR", "PETR9", "PETR44", "3EGI3", "EGIE3;DROP", "", "^BVSP", 42, null, undefined]) {
      expect(normalizarTicker(x)).toBeNull();
    }
  });
});

describe("validarCotacao", () => {
  const egie = {
    symbol: "EGIE3",
    shortName: "EGIE3",
    longName: "ENGIE Brasil Energia S.A.",
    currency: "BRL",
    regularMarketPrice: 25.81,
    regularMarketChangePercent: -0.92,
    logourl: "https://icons.brapi.dev/icons/EGIE3.svg",
  };

  it("monta a ação com nome limpo, preço, variação e logo", () => {
    expect(validarCotacao({ results: [egie] }, "EGIE3")).toEqual({
      ticker: "EGIE3",
      nome: "ENGIE Brasil Energia",
      preco: 25.81,
      var_dia: -0.92,
      logo_url: "https://icons.brapi.dev/icons/EGIE3.svg",
    });
  });

  it("recusa outra moeda, sem preço, outro símbolo ou resposta vazia", () => {
    expect(validarCotacao({ results: [{ ...egie, currency: "USD" }] }, "EGIE3")).toBeNull();
    expect(validarCotacao({ results: [{ ...egie, regularMarketPrice: null }] }, "EGIE3")).toBeNull();
    expect(validarCotacao({ results: [egie] }, "PETR4")).toBeNull();
    expect(validarCotacao({}, "EGIE3")).toBeNull();
  });

  it("logo só com https; sem nome, usa o ticker", () => {
    const r = validarCotacao({ results: [{ ...egie, longName: null, shortName: null, logourl: "javascript:x" }] }, "EGIE3");
    expect(r?.nome).toBe("EGIE3");
    expect(r?.logo_url).toBeNull();
  });
});

describe("limparNome", () => {
  it("tira S.A. do fim", () => {
    expect(limparNome("ENGIE Brasil Energia S.A.")).toBe("ENGIE Brasil Energia");
    expect(limparNome("Banco do Brasil SA")).toBe("Banco do Brasil");
    expect(limparNome("Itaúsa")).toBe("Itaúsa");
  });
});

describe("eAcaoNaLista", () => {
  it("confirma ação, recusa outro tipo e não sabe quando não está na lista", () => {
    const lista = { stocks: [{ stock: "EGIE3", type: "stock" }, { stock: "XPML11", type: "fund" }] };
    expect(eAcaoNaLista(lista, "EGIE3")).toBe(true);
    expect(eAcaoNaLista(lista, "XPML11")).toBe(false);
    expect(eAcaoNaLista(lista, "PETR4")).toBeNull();
  });
});

describe("LimitePorHora", () => {
  it("deixa 10 pedidos por hora por IP e libera depois de uma hora", () => {
    const l = new LimitePorHora(10, 3_600_000);
    for (let i = 0; i < 10; i++) expect(l.permitir("1.1.1.1", i)).toBe(true);
    expect(l.permitir("1.1.1.1", 100)).toBe(false);
    expect(l.permitir("2.2.2.2", 100)).toBe(true);
    expect(l.permitir("1.1.1.1", 3_600_001)).toBe(true);
  });
});

describe("ipDoPedido", () => {
  it("usa o primeiro do x-forwarded-for, depois x-real-ip", () => {
    expect(ipDoPedido(new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" }))).toBe("9.9.9.9");
    expect(ipDoPedido(new Headers({ "x-real-ip": "8.8.8.8" }))).toBe("8.8.8.8");
    expect(ipDoPedido(new Headers())).toBe("desconhecido");
  });
});
