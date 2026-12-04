export type NivelLog = "info" | "aviso" | "erro";

type Saida = (linha: string) => void;

const saidas: Record<NivelLog, Saida> = {
  info: (l) => console.log(l),
  aviso: (l) => console.warn(l),
  erro: (l) => console.error(l),
};

/** Troca para onde o log vai (útil em teste). Devolve a função que desfaz. */
export function redirecionarLog(nova: Partial<Record<NivelLog, Saida>>): () => void {
  const antes = { ...saidas };
  Object.assign(saidas, nova);
  return () => Object.assign(saidas, antes);
}

function descrever(extra: unknown): string {
  if (extra === undefined) return "";
  if (extra instanceof Error) return ` · ${extra.name}: ${extra.message}`;
  if (typeof extra === "string") return ` · ${extra}`;
  try {
    return ` · ${JSON.stringify(extra)}`;
  } catch {
    return ` · ${String(extra)}`;
  }
}

/**
 * Uma linha de log com hora, nível e origem:
 * `2026-12-04T15:00:00.000Z INFO  [mercado] 48 cotações gravadas`
 *
 * `logar("mercado", "48 cotações gravadas")`
 * `logar("cripto", "CoinGecko falhou", erro, "erro")`
 */
export function logar(origem: string, mensagem: string, extra?: unknown, nivel: NivelLog = "info"): void {
  const rotulo = nivel === "info" ? "INFO " : nivel === "aviso" ? "AVISO" : "ERRO ";
  saidas[nivel](`${new Date().toISOString()} ${rotulo} [${origem}] ${mensagem}${descrever(extra)}`);
}

export const logarAviso = (origem: string, mensagem: string, extra?: unknown) =>
  logar(origem, mensagem, extra, "aviso");

export const logarErro = (origem: string, mensagem: string, extra?: unknown) =>
  logar(origem, mensagem, extra, "erro");
