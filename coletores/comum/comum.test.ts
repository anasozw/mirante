import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { redirecionarLog } from "./log";
import { emLoop } from "./loop";
import { ErroHttp, comRetry } from "./retry";

let linhas: string[] = [];
let desfazer: () => void = () => {};

beforeEach(() => {
  linhas = [];
  const guardar = (l: string) => {
    linhas.push(l);
  };
  desfazer = redirecionarLog({ info: guardar, aviso: guardar, erro: guardar });
  vi.useFakeTimers();
});

afterEach(() => {
  desfazer();
  vi.useRealTimers();
});

describe("comRetry", () => {
  it("devolve na primeira se der certo", async () => {
    const fn = vi.fn().mockResolvedValue(42);
    await expect(comRetry(fn)).resolves.toBe(42);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("tenta de novo com espera crescente", async () => {
    const fn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("a"))
      .mockRejectedValueOnce(new Error("b"))
      .mockResolvedValue("ok");
    const p = comRetry(fn, { tentativas: 3, esperaMs: 100 });
    await vi.advanceTimersByTimeAsync(99);
    expect(fn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(200);
    await expect(p).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("relança depois da última tentativa", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("sempre"));
    const p = comRetry(fn, { tentativas: 2, esperaMs: 10 });
    const verificacao = expect(p).rejects.toThrow("sempre");
    await vi.advanceTimersByTimeAsync(10);
    await verificacao;
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("não insiste em 404", async () => {
    const fn = vi.fn().mockRejectedValue(new ErroHttp(404, "x"));
    await expect(comRetry(fn)).rejects.toBeInstanceOf(ErroHttp);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("em 429 espera o Retry-After", async () => {
    const fn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new ErroHttp(429, "x", 5000))
      .mockResolvedValue("ok");
    const p = comRetry(fn, { esperaMs: 10 });
    await vi.advanceTimersByTimeAsync(4999);
    expect(fn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(p).resolves.toBe("ok");
  });
});

describe("emLoop", () => {
  it("roda já, depois a cada intervalo, sem sobrepor", async () => {
    const fn = vi.fn();
    const parar = emLoop(fn, 1000, { nome: "teste" });
    await vi.advanceTimersByTimeAsync(0);
    expect(fn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(fn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(3000);
    expect(fn).toHaveBeenCalledTimes(5);
    parar();
    await vi.advanceTimersByTimeAsync(5000);
    expect(fn).toHaveBeenCalledTimes(5);
  });

  it("erro não derruba o loop e vai para o log", async () => {
    let n = 0;
    const fn = vi.fn(async () => {
      n++;
      if (n === 1) throw new Error("fonte fora do ar");
    });
    const parar = emLoop(fn, 500, { nome: "teste" });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(500);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(linhas.some((l) => l.includes("ERRO") && l.includes("fonte fora do ar"))).toBe(true);
    parar();
  });

  it("aceita intervalo variável", async () => {
    const fn = vi.fn();
    // depois da 1ª rodada espera 100 ms; depois das outras, 1000 ms
    const parar = emLoop(fn, () => (fn.mock.calls.length < 2 ? 100 : 1000));
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(100);
    expect(fn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(999);
    expect(fn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fn).toHaveBeenCalledTimes(3);
    parar();
  });

  it("imediato: false espera o primeiro intervalo", async () => {
    const fn = vi.fn();
    const parar = emLoop(fn, 200, { imediato: false });
    await vi.advanceTimersByTimeAsync(199);
    expect(fn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(fn).toHaveBeenCalledTimes(1);
    parar();
  });
});
