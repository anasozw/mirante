/** O que cada fonte devolve, já no formato do banco (`cotacoes`). */
export type CotacaoFonte = {
  ativo_id: string;
  preco: number;
  /** Variação do dia, em %. */
  var_dia: number | null;
};

/** Números vindos de JSON: só aceita número finito. */
export function numeroOuNull(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

/** Variação em % a partir do fechamento anterior. */
export function variacao(preco: number, anterior: number | null): number | null {
  if (anterior === null || anterior === 0) return null;
  return ((preco - anterior) / anterior) * 100;
}
