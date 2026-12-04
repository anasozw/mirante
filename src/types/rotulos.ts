import type { GrupoAtivo, NivelImpacto, TipoAtivo } from "./banco";

/** Títulos de cada grupo na tela (iguais ao protótipo). */
export const ROTULO_GRUPO: Record<GrupoAtivo, string> = {
  americas: "Índices · Américas",
  europa: "Índices · Europa",
  asia: "Índices · Ásia e Oceania",
  moedas: "Moedas",
  commodities: "Commodities",
  etfs: "ETFs",
  acoes: "Ações",
  cripto: "Cripto",
};

/** Ordem das tabelas do Panorama. */
export const GRUPOS_PANORAMA: readonly GrupoAtivo[] = [
  "americas",
  "europa",
  "asia",
  "moedas",
  "commodities",
  "etfs",
];

/** Os 6 cartões do topo do Panorama, na ordem. */
export const CARTOES_PANORAMA: readonly string[] = ["IBOV", "SPX", "DXY", "USDBRL", "BRENT", "BTC"];

export const ROTULO_TIPO: Record<TipoAtivo, string> = {
  indice: "Índice",
  moeda: "Moeda",
  commodity: "Commodity",
  etf: "ETF",
  acao: "Ação",
  fii: "FII",
  cripto: "Cripto",
};

export const ROTULO_IMPACTO: Record<NivelImpacto, string> = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto",
};
