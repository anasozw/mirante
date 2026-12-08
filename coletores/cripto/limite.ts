/**
 * Fila para não passar do limite da CoinGecko: as chamadas saem uma de cada vez, com um
 * intervalo mínimo entre o começo de uma e o da próxima. Todos os laços do coletor usam a
 * mesma fila, então a soma das chamadas fica dentro do limite.
 */
export type Fila = <T>(fn: () => Promise<T>) => Promise<T>;

export function criarFila(intervaloMs: number, esperar = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)), relogio = () => Date.now()): Fila {
  let fim: Promise<unknown> = Promise.resolve();
  let ultima = -Infinity;
  return <T>(fn: () => Promise<T>): Promise<T> => {
    const vez = fim.then(async () => {
      const falta = ultima + intervaloMs - relogio();
      if (falta > 0) await esperar(falta);
      ultima = relogio();
      return fn();
    });
    fim = vez.catch(() => undefined);
    return vez;
  };
}

/**
 * Intervalo entre chamadas: sem chave o limite público varia (na prática ~5 por minuto: com 1
 * a cada 6 s já vinha 429), então 1 a cada 12 s; com chave "demo" (30 por minuto), 1 a cada 2,5 s.
 */
export function intervaloCoinGecko(temChave: boolean): number {
  return temChave ? 2_500 : 12_000;
}
