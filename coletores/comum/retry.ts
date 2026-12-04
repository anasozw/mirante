import { logarAviso } from "./log";

export const esperar = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** Erro de HTTP com status e, se a fonte mandou, quanto esperar (Retry-After). */
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    readonly esperarMs?: number,
  ) {
    super(`HTTP ${status} em ${url}`);
    this.name = "ErroHttp";
  }
}

export type OpcoesRetry = {
  /** Total de tentativas, contando a primeira. Padrão: 3. */
  tentativas?: number;
  /** Espera antes da 2ª tentativa. Padrão: 1000 ms. Dobra a cada nova falha. */
  esperaMs?: number;
  /** Multiplicador da espera. Padrão: 2. */
  fator?: number;
  /** Espera máxima entre tentativas. Padrão: 60 s. */
  esperaMaxMs?: number;
  /** Decide se vale tentar de novo. Padrão: sim, exceto HTTP 4xx (menos 408 e 429). */
  deveTentar?: (erro: unknown) => boolean;
  /** Nome para o log. */
  origem?: string;
};

function tentarDeNovoPadrao(erro: unknown): boolean {
  if (erro instanceof ErroHttp) {
    return erro.status >= 500 || erro.status === 408 || erro.status === 429;
  }
  return true;
}

/**
 * Roda `fn` e, se falhar, tenta de novo com espera crescente.
 * Se o erro for `ErroHttp` com `esperarMs` (ex.: 429 com Retry-After), espera esse tempo.
 * Depois da última tentativa, relança o erro.
 */
export async function comRetry<T>(fn: () => Promise<T>, opcoes: OpcoesRetry = {}): Promise<T> {
  const {
    tentativas = 3,
    esperaMs = 1000,
    fator = 2,
    esperaMaxMs = 60_000,
    deveTentar = tentarDeNovoPadrao,
    origem = "retry",
  } = opcoes;

  let espera = esperaMs;
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await fn();
    } catch (erro) {
      if (tentativa >= tentativas || !deveTentar(erro)) throw erro;
      const pedida = erro instanceof ErroHttp ? erro.esperarMs : undefined;
      const ms = Math.min(pedida ?? espera, esperaMaxMs);
      logarAviso(origem, `falhou (tentativa ${tentativa} de ${tentativas}); tentando de novo em ${ms} ms`, erro);
      await esperar(ms);
      espera *= fator;
    }
  }
}

function lerRetryAfter(valor: string | null): number | undefined {
  if (!valor) return undefined;
  const seg = Number(valor);
  if (Number.isFinite(seg)) return Math.max(0, seg * 1000);
  const data = Date.parse(valor);
  return Number.isNaN(data) ? undefined : Math.max(0, data - Date.now());
}

/**
 * `fetch` que devolve o JSON ou lança `ErroHttp` (com Retry-After lido).
 * Combine com `comRetry`: `comRetry(() => buscarJson<Resp>(url), { origem: "cripto" })`.
 * Tempo limite padrão: 15 s.
 */
export async function buscarJson<T>(url: string, init: RequestInit & { tempoLimiteMs?: number } = {}): Promise<T> {
  const { tempoLimiteMs = 15_000, ...resto } = init;
  const resp = await fetch(url, { signal: AbortSignal.timeout(tempoLimiteMs), ...resto });
  if (!resp.ok) {
    throw new ErroHttp(resp.status, url, lerRetryAfter(resp.headers.get("retry-after")));
  }
  return (await resp.json()) as T;
}

/** Igual a `buscarJson`, mas devolve texto (ex.: RSS). */
export async function buscarTexto(url: string, init: RequestInit & { tempoLimiteMs?: number } = {}): Promise<string> {
  const { tempoLimiteMs = 15_000, ...resto } = init;
  const resp = await fetch(url, { signal: AbortSignal.timeout(tempoLimiteMs), ...resto });
  if (!resp.ok) {
    throw new ErroHttp(resp.status, url, lerRetryAfter(resp.headers.get("retry-after")));
  }
  return resp.text();
}
