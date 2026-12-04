/**
 * Id do ativo no Bullio (coluna `ativos.id`) → id da moeda na CoinGecko.
 * Os ids da CoinGecko estão em https://api.coingecko.com/api/v3/coins/list
 * (o símbolo não serve: vários tokens usam "ton", "link"...).
 */
export const MAPA_COINGECKO: Readonly<Record<string, string>> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  XRP: "ripple",
  SOL: "solana",
  BNB: "binancecoin",
  DOGE: "dogecoin",
  ADA: "cardano",
  AVAX: "avalanche-2",
  LINK: "chainlink",
  TON: "the-open-network",
  DOT: "polkadot",
  LTC: "litecoin",
};

/** Id da CoinGecko de um ativo do Bullio, ou `undefined` se não estiver no mapa. */
export function idCoinGecko(ativoId: string): string | undefined {
  return Object.hasOwn(MAPA_COINGECKO, ativoId) ? MAPA_COINGECKO[ativoId] : undefined;
}

const INVERSO: ReadonlyMap<string, string> = new Map(
  Object.entries(MAPA_COINGECKO).map(([bullio, cg]) => [cg, bullio]),
);

/** Caminho inverso: id da CoinGecko → id do Bullio. */
export function idBullio(coinGeckoId: string): string | undefined {
  return INVERSO.get(coinGeckoId);
}

/**
 * Separa os ativos em mapeados (com o id da CoinGecko) e sem mapa (para avisar no log).
 */
export function mapearAtivos(ids: readonly string[]): { mapeados: Map<string, string>; semMapa: string[] } {
  const mapeados = new Map<string, string>();
  const semMapa: string[] = [];
  for (const id of ids) {
    const cg = idCoinGecko(id);
    if (cg) mapeados.set(id, cg);
    else semMapa.push(id);
  }
  return { mapeados, semMapa };
}
