import type { Ativo, Cotacao, CriptoDetalhes, IndicadorHistorico } from "@/types/banco";
import { aleatorio, semente } from "./diario";
import { REFERENCIA_EXEMPLO, cotacoesExemplo, indicadoresExemplo } from "./valores";

/**
 * Dados de exemplo de cripto da rodada 2: detalhes de cada moeda (`cripto_detalhes`),
 * medo e ganância dos últimos 30 dias (`indicadores_historico`) e as criptos do
 * rank 13 a 50 para o Top 50 das bolhas. Tudo inventado: marque como exemplo na tela.
 */

const REF = REFERENCIA_EXEMPLO.toISOString();

// [id, circulante, oferta máx (null = sem limite), máxima US$, data da máxima, mínima US$, data da mínima, site, resumo]
const DETALHES: [string, number, number | null, number, string, number, string, string, string][] = [
  ["BTC", 19_790_000, 21_000_000, 108_100, "2026-11-18", 67.81, "2013-07-06", "https://bitcoin.org",
    "Primeira criptomoeda, criada em 2009. Tem oferta máxima de 21 milhões de unidades e é usada principalmente como reserva de valor. (Texto de exemplo.)"],
  ["ETH", 120_450_000, null, 4_878, "2021-11-10", 0.43, "2015-10-20", "https://ethereum.org",
    "Rede de contratos inteligentes onde rodam boa parte das finanças descentralizadas e dos tokens. Ether paga as taxas da rede. (Texto de exemplo.)"],
  ["XRP", 57_000_000_000, 100_000_000_000, 3.4, "2018-01-07", 0.0028, "2014-07-07", "https://xrpl.org",
    "Moeda da rede XRP Ledger, pensada para transferências internacionais rápidas e baratas entre instituições. (Texto de exemplo.)"],
  ["SOL", 478_000_000, null, 260, "2021-11-06", 0.5, "2020-05-11", "https://solana.com",
    "Blockchain de alta velocidade e taxas baixas, muito usada por aplicativos e tokens novos. (Texto de exemplo.)"],
  ["BNB", 144_000_000, 200_000_000, 720, "2024-06-06", 0.04, "2017-10-19", "https://www.bnbchain.org",
    "Moeda da BNB Chain, ligada à corretora Binance. Parte das moedas é queimada periodicamente. (Texto de exemplo.)"],
  ["DOGE", 147_000_000_000, null, 0.73, "2021-05-08", 0.000087, "2015-05-06", "https://dogecoin.com",
    "Criada como brincadeira em 2013, virou uma das maiores criptos. Não tem oferta máxima. (Texto de exemplo.)"],
  ["ADA", 35_200_000_000, 45_000_000_000, 3.1, "2021-09-02", 0.019, "2020-03-13", "https://cardano.org",
    "Blockchain de contratos inteligentes desenvolvida com foco em pesquisa acadêmica e revisão formal. (Texto de exemplo.)"],
  ["AVAX", 410_000_000, 720_000_000, 146, "2021-11-21", 2.8, "2020-12-31", "https://www.avax.network",
    "Plataforma de contratos inteligentes que permite criar redes próprias (sub-redes) com regras específicas. (Texto de exemplo.)"],
  ["LINK", 626_000_000, 1_000_000_000, 52.7, "2021-05-10", 0.15, "2017-09-23", "https://chain.link",
    "Rede de oráculos: leva dados do mundo real (preços, eventos) para os contratos inteligentes. (Texto de exemplo.)"],
  ["TON", 2_450_000_000, null, 8.2, "2024-06-15", 0.52, "2021-09-21", "https://ton.org",
    "Blockchain ligada ao Telegram, usada para pagamentos e aplicativos dentro do mensageiro. (Texto de exemplo.)"],
  ["DOT", 1_540_000_000, null, 54.9, "2021-11-04", 2.7, "2020-08-20", "https://polkadot.com",
    "Rede que conecta várias blockchains (parachains) e deixa elas trocarem dados e valores. (Texto de exemplo.)"],
  ["LTC", 75_100_000, 84_000_000, 410, "2021-05-10", 1.15, "2015-01-14", "https://litecoin.org",
    "Uma das criptos mais antigas, criada em 2011 como versão mais rápida do bitcoin. (Texto de exemplo.)"],
];

const PRECO = new Map(cotacoesExemplo.map((c) => [c.ativo_id, c.preco]));

/** Detalhes das 12 criptos do seed. `fdv` = preço × oferta máxima (ou total). */
export const criptoDetalhesExemplo: CriptoDetalhes[] = DETALHES.map(([ativo_id, circulante, max, ath, ath_data, atl, atl_data, site, descricao]) => {
    const total = max ?? Math.round(circulante * 1.02);
    const p = PRECO.get(ativo_id) ?? 0;
    return {
      ativo_id,
      circulante,
      oferta_total: total,
      oferta_max: max,
      fdv: Math.round(p * total),
      ath,
      ath_data,
      atl,
      atl_data,
      descricao,
      site,
      atualizado_em: REF,
    };
  },
);

/**
 * Medo e ganância dos últimos 30 dias (inclui hoje), do mais antigo ao mais novo.
 * O último valor é o de `indicadoresExemplo`.
 */
export function medoGananciaHistoricoExemplo(dias = 30): IndicadorHistorico[] {
  const hoje = indicadoresExemplo.find((i) => i.chave === "medo_ganancia")?.valor ?? 50;
  const sorteio = aleatorio(semente("medo_ganancia"));
  const fim = Date.parse(`${REF.slice(0, 10)}T00:00:00Z`);
  const lista: IndicadorHistorico[] = [];
  let v = hoje;
  for (let i = 0; i < dias; i++) {
    lista.push({ chave: "medo_ganancia", data: new Date(fim - i * 86_400_000).toISOString().slice(0, 10), valor: Math.round(v) });
    v = Math.min(95, Math.max(5, v + (sorteio() - 0.45) * 12));
  }
  return lista.reverse();
}

// [id, nome, preço US$, 24h %, 7d %, valor de mercado em US$ bilhões] · rank 13 a 50
const TOP50: [string, string, number, number, number, number][] = [
  ["USDT", "Tether", 1.0, 0.01, 0.02, 138],
  ["USDC", "USD Coin", 1.0, 0.0, -0.01, 42],
  ["TRX", "TRON", 0.25, 1.2, 4.1, 21.5],
  ["SHIB", "Shiba Inu", 0.000028, 3.6, -5.2, 16.5],
  ["BCH", "Bitcoin Cash", 520, -1.4, 6.3, 10.3],
  ["XLM", "Stellar", 0.42, 4.8, 18.2, 12.6],
  ["SUI", "Sui", 4.1, -2.9, 12.5, 12.1],
  ["HBAR", "Hedera", 0.29, 5.5, 22.1, 11.0],
  ["UNI", "Uniswap", 15.2, 2.2, 9.4, 9.1],
  ["NEAR", "NEAR Protocol", 6.9, -3.8, -2.4, 8.3],
  ["APT", "Aptos", 12.4, -1.1, 3.3, 6.8],
  ["ICP", "Internet Computer", 12.1, 0.4, -6.9, 5.7],
  ["PEPE", "Pepe", 0.000021, 6.9, -9.8, 8.8],
  ["ETC", "Ethereum Classic", 34.2, -0.6, 2.7, 5.1],
  ["XMR", "Monero", 195, 1.0, 4.4, 3.6],
  ["ATOM", "Cosmos", 8.6, -2.1, -4.5, 3.3],
  ["FIL", "Filecoin", 6.4, -1.7, 1.9, 3.9],
  ["ARB", "Arbitrum", 1.05, 3.1, 8.8, 4.4],
  ["OP", "Optimism", 2.4, 2.7, 7.1, 3.2],
  ["VET", "VeChain", 0.06, 4.3, 25.6, 4.8],
  ["INJ", "Injective", 31.5, -4.4, -8.3, 3.1],
  ["MKR", "Maker", 1_820, 1.6, 5.0, 1.7],
  ["AAVE", "Aave", 310, 5.2, 16.4, 4.6],
  ["RENDER", "Render", 8.9, -2.6, 4.2, 4.6],
  ["GRT", "The Graph", 0.29, 3.4, 11.8, 2.8],
  ["ALGO", "Algorand", 0.45, 6.1, 30.2, 3.7],
  ["IMX", "Immutable", 1.75, -3.2, -1.5, 2.9],
  ["STX", "Stacks", 2.1, 1.9, 0.8, 3.1],
  ["SEI", "Sei", 0.6, -5.1, -11.4, 2.4],
  ["TIA", "Celestia", 6.2, -6.3, -14.7, 2.9],
  ["KAS", "Kaspa", 0.15, 2.5, 3.6, 3.8],
  ["FET", "Artificial Superintelligence Alliance", 1.42, -2.0, 5.5, 3.6],
  ["LDO", "Lido DAO", 1.9, 0.8, 7.7, 1.7],
  ["QNT", "Quant", 120, -0.3, 2.1, 1.5],
  ["EGLD", "MultiversX", 38.5, -1.9, -3.0, 1.0],
  ["FTM", "Fantom", 1.1, 7.4, 21.0, 3.1],
  ["THETA", "Theta Network", 2.2, -0.9, 1.4, 2.2],
  ["SAND", "The Sandbox", 0.68, 2.8, 9.9, 1.6],
];

/**
 * Criptos do rank 13 a 50, só de exemplo (não estão no seed): o coletor cripto da rodada 2
 * cadastra o top 100 de verdade. Servem para a tela mostrar o Top 50 sem Supabase.
 */
export const criptosTop50Exemplo: { ativos: Ativo[]; cotacoes: Cotacao[] } = {
  ativos: TOP50.map(([id, nome, preco], i) => ({
    id,
    nome,
    tipo: "cripto",
    grupo: "cripto",
    casas: preco >= 100 ? 0 : preco >= 1 ? 2 : preco >= 0.01 ? 4 : 8,
    ordem: 13 + i,
    fonte: "coingecko",
    logo_url: null,
    rank: 13 + i,
    adicionado_por_usuario: false,
  })),
  cotacoes: TOP50.map(([ativo_id, , preco, var_dia, var_7d, bi]) => {
    const r = aleatorio(semente(`top50-${ativo_id}`));
    return {
      ativo_id,
      preco,
      var_dia,
      var_7d,
      valor_mercado: bi * 1e9,
      var_1h: Number(((r() - 0.5) * 1.6).toFixed(2)),
      var_30d: Number(((r() - 0.45) * 40).toFixed(2)),
      var_1a: Number(((r() - 0.35) * 200).toFixed(2)),
      volume_24h: Math.round(bi * 1e9 * (0.02 + r() * 0.08)),
      atualizado_em: REF,
    };
  }),
};
