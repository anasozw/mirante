import type { CotacaoFonte } from "./tipos";

/**
 * Só o que mudou desde a última gravação: preço diferente (ou ativo novo).
 * Assim o Realtime não dispara à toa.
 */
export function filtrarMudancas(novas: CotacaoFonte[], ultimas: ReadonlyMap<string, number>): CotacaoFonte[] {
  return novas.filter((c) => ultimas.get(c.ativo_id) !== c.preco);
}
