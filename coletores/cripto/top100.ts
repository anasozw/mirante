/**
 * Top 100 da CoinGecko → lista de criptos do Bullio (`ativos`).
 * Tudo puro (sem banco), para testar com a resposta salva em `__fixtures__/`.
 */
import type { Database } from "../../src/types/banco";
import type { MercadoCoinGecko } from "./fontes";
import { idBullio } from "./mapa";

type AtivoRow = Database["public"]["Tables"]["ativos"]["Row"];

/** Ordem das criptos que o coletor cadastra: depois das do seed (1–12). */
export const ORDEM_BASE_NOVAS = 100;

const ID_VALIDO = /^[A-Z0-9][A-Z0-9_.-]{0,19}$/;

/** "figr_heloc" → "FIGR_HELOC"; símbolo que não serve de id (ex.: em chinês) → `null`. */
export function idDoSimbolo(simbolo: string | undefined): string | null {
  const id = (simbolo ?? "").trim().toUpperCase();
  return ID_VALIDO.test(id) ? id : null;
}

/** Casas decimais pelo preço (mesma regra dos dados de exemplo). */
export function casasPeloPreco(preco: number): number {
  if (preco >= 100) return 0;
  if (preco >= 1) return 2;
  if (preco >= 0.01) return 4;
  return 8;
}

export type PlanoAtivos = {
  /** id da CoinGecko → id do Bullio, para todas as moedas da resposta que têm id. */
  porCoinGecko: Map<string, string>;
  /** Moedas novas para inserir em `ativos`. */
  novos: AtivoRow[];
  /** Criptos que já existem e mudaram `rank` ou `logo_url` (linha completa, para upsert). */
  alterados: AtivoRow[];
  /** Moedas da resposta que ficaram sem id (avisar no log). */
  ignorados: string[];
};

/**
 * Decide o id do Bullio de cada moeda do top N e o que gravar em `ativos`.
 *
 * - Moedas da lista fixa (`MAPA_COINGECKO`) usam o id de lá (ex.: "the-open-network" → TON).
 * - As outras usam o símbolo em maiúsculas. Se o símbolo não serve (caracteres estranhos), já
 *   é de outro ativo (não cripto) ou se repete no top, usa o id da CoinGecko em maiúsculas.
 * - Criptos que estavam no banco e saíram do top ficam com `rank = null` (não são apagadas).
 *
 * `existentes`: todos os ativos do banco (de qualquer tipo).
 */
export function planejarAtivos(mercados: readonly MercadoCoinGecko[], existentes: readonly AtivoRow[]): PlanoAtivos {
  const porId = new Map(existentes.map((a) => [a.id, a]));
  const ocupados = new Set<string>();
  const porCoinGecko = new Map<string, string>();
  const ignorados: string[] = [];
  const novos: AtivoRow[] = [];
  const alterados: AtivoRow[] = [];
  const rankNovo = new Map<string, { rank: number | null; logo: string | null }>();

  const livre = (id: string | null): id is string => {
    if (!id || ocupados.has(id)) return false;
    const ja = porId.get(id);
    return !ja || ja.tipo === "cripto";
  };

  // primeiro as da lista fixa, para nenhuma outra pegar o id delas
  const fixas = mercados.filter((m) => idBullio(m.id));
  const outras = mercados.filter((m) => !idBullio(m.id));
  for (const m of [...fixas, ...outras]) {
    const fixo = idBullio(m.id);
    const candidatos = fixo ? [fixo] : [idDoSimbolo(m.symbol), idDoSimbolo(m.id)];
    const id = candidatos.find(livre);
    if (!id) {
      ignorados.push(m.id);
      continue;
    }
    ocupados.add(id);
    porCoinGecko.set(m.id, id);
    const rank = typeof m.market_cap_rank === "number" ? m.market_cap_rank : null;
    const logo = m.image || null;
    rankNovo.set(id, { rank, logo });

    if (!porId.has(id)) {
      const preco = typeof m.current_price === "number" ? m.current_price : 1;
      novos.push({
        id,
        nome: (m.name ?? id).trim() || id,
        tipo: "cripto",
        grupo: "cripto",
        casas: casasPeloPreco(preco),
        ordem: ORDEM_BASE_NOVAS + (rank ?? 900),
        fonte: "coingecko",
        logo_url: logo,
        rank,
        adicionado_por_usuario: false,
      });
    }
  }

  for (const a of existentes) {
    if (a.tipo !== "cripto") continue;
    const novo = rankNovo.get(a.id);
    const rank = novo ? novo.rank : null;
    const logo_url = novo?.logo ?? a.logo_url;
    if (rank !== a.rank || logo_url !== a.logo_url) alterados.push({ ...a, rank, logo_url });
  }

  return { porCoinGecko, novos, alterados, ignorados };
}
