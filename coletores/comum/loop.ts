import { logar, logarErro } from "./log";

export type OpcoesLoop = {
  /** Nome para o log. */
  nome?: string;
  /** Roda já na largada (padrão) ou só depois do primeiro intervalo. */
  imediato?: boolean;
};

/**
 * Roda `fn` para sempre, esperando `ms` entre o FIM de uma rodada e o começo da próxima
 * (nunca sobrepõe rodadas). Um erro é registrado no log e o loop segue.
 *
 * `ms` pode ser uma função, para intervalo variável (ex.: mais lento fora do pregão).
 * Devolve uma função que para o loop.
 */
export function emLoop(
  fn: () => Promise<void> | void,
  ms: number | (() => number),
  opcoes: OpcoesLoop = {},
): () => void {
  const { nome = "loop", imediato = true } = opcoes;
  let parado = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const intervalo = () => (typeof ms === "function" ? ms() : ms);

  async function rodada() {
    if (parado) return;
    try {
      await fn();
    } catch (erro) {
      logarErro(nome, "rodada falhou; sigo no próximo ciclo", erro);
    }
    if (!parado) timer = setTimeout(rodada, intervalo());
  }

  logar(nome, `iniciado`);
  timer = setTimeout(rodada, imediato ? 0 : intervalo());

  return () => {
    parado = true;
    if (timer) clearTimeout(timer);
  };
}

/**
 * Para os loops com Ctrl+C / SIGTERM e encerra o processo.
 * `aoEncerrar(parar1, parar2)` no fim do index.ts de cada coletor.
 */
export function aoEncerrar(...paradas: (() => void)[]): void {
  const sair = (sinal: string) => {
    logar("coletor", `recebi ${sinal}, encerrando`);
    for (const p of paradas) p();
    process.exit(0);
  };
  process.once("SIGINT", () => sair("SIGINT"));
  process.once("SIGTERM", () => sair("SIGTERM"));
}
