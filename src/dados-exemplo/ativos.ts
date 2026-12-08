// sem `@/`: os testes dos coletores importam este arquivo
import type { Ativo, FonteAtivo, GrupoAtivo, TipoAtivo } from "../types/banco";

/**
 * Lista de ativos do Bullio (a mesma de `supabase/seed.sql`).
 * Um teste confere que os dois arquivos estão iguais.
 */

type Linha = [id: string, nome: string, casas?: number];

function grupo(
  g: GrupoAtivo | null,
  tipo: TipoAtivo,
  fonte: FonteAtivo,
  linhas: Linha[],
  ordemInicial = 0,
): Ativo[] {
  return linhas.map(([id, nome, casas = 2], i) => ({
    id,
    nome,
    tipo,
    grupo: g,
    casas,
    ordem: ordemInicial + i + 1,
    fonte,
    logo_url: null,
    // cripto: posição por valor de mercado (a ordem da lista já é essa); o coletor cripto atualiza
    rank: tipo === "cripto" ? ordemInicial + i + 1 : null,
    adicionado_por_usuario: false,
  }));
}

export const ativosExemplo: Ativo[] = [
  ...grupo("americas", "indice", "brapi", [
    ["IBOV", "Ibovespa"],
    ["IFIX", "IFIX"],
    ["SMLL", "Small Caps"],
    ["IBXL", "IBrX 50"],
  ]),
  ...grupo(
    "americas",
    "indice",
    "yahoo",
    [
      ["SPX", "S&P 500"],
      ["IXIC", "Nasdaq Composite"],
      ["DJI", "Dow Jones"],
      ["VIX", "VIX"],
      ["RUT", "Russell 2000"],
      ["GSPTSE", "S&P/TSX Composite"],
    ],
    4,
  ),
  ...grupo("europa", "indice", "yahoo", [
    ["FTSE", "FTSE 100"],
    ["DAX", "DAX"],
    ["CAC40", "CAC 40"],
    ["STOXX50E", "Euro Stoxx 50"],
    ["IBEX", "IBEX 35"],
    ["SMI", "SMI"],
  ]),
  ...grupo("asia", "indice", "yahoo", [
    ["N225", "Nikkei 225"],
    ["HSI", "Hang Seng"],
    ["SSEC", "Shanghai"],
    ["KOSPI", "KOSPI"],
    ["NIFTY50", "Nifty 50"],
    ["ASX200", "S&P/ASX 200"],
    ["SZSE", "Shenzhen Component"],
    ["BSESN", "BSE Sensex"],
  ]),
  // DXY só aparece nos cartões do topo, não nas tabelas (por isso sem grupo).
  ...grupo(null, "indice", "yahoo", [["DXY", "DXY"]]),
  ...grupo("moedas", "moeda", "yahoo", [
    ["USDBRL", "USD/BRL", 4],
    ["EURBRL", "EUR/BRL", 4],
    ["GBPBRL", "GBP/BRL", 4],
    ["EURUSD", "EUR/USD", 4],
    ["USDJPY", "USD/JPY"],
  ]),
  ...grupo("commodities", "commodity", "yahoo", [
    ["BRENT", "Brent"],
    ["WTI", "WTI"],
    ["OURO", "Ouro"],
    ["PRATA", "Prata"],
    ["MINERIO", "Minério de ferro"],
    ["SOJA", "Soja"],
  ]),
  ...grupo("etfs", "etf", "brapi", [
    ["BOVA11", "BOVA11"],
    ["IVVB11", "IVVB11"],
    ["SMAL11", "SMAL11"],
    ["HASH11", "HASH11"],
    ["GOLD11", "GOLD11"],
  ]),
  ...grupo("acoes", "acao", "brapi", [
    ["BBAS3", "Banco do Brasil"],
    ["PETR4", "Petrobras"],
    ["VALE3", "Vale"],
    ["ITUB4", "Itaú Unibanco"],
    ["TAEE11", "Taesa"],
    ["BBSE3", "BB Seguridade"],
    ["CMIG4", "Cemig"],
    ["WIZC3", "Wiz Co"],
    ["ITSA4", "Itaúsa"],
    ["CXSE3", "Caixa Seguridade"],
    ["BBDC4", "Bradesco"],
    ["MGLU3", "Magazine Luiza"],
  ]),
  ...grupo("cripto", "cripto", "coingecko", [
    ["BTC", "Bitcoin", 0],
    ["ETH", "Ethereum", 0],
    ["XRP", "XRP"],
    ["SOL", "Solana", 0],
    ["BNB", "BNB", 0],
    ["DOGE", "Dogecoin", 4],
    ["ADA", "Cardano"],
    ["AVAX", "Avalanche"],
    ["LINK", "Chainlink"],
    ["TON", "Toncoin"],
    ["DOT", "Polkadot"],
    ["LTC", "Litecoin", 0],
  ]),
];
