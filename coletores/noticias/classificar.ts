/**
 * Classificação das notícias por regras simples (sem IA):
 * - ativos: tickers e nomes de empresas (da tabela `ativos`) e palavras-chave ("Fed", "dólar"...);
 * - tema: juros, câmbio, commodities, empresas, cripto, política econômica;
 * - impacto: alto (juros, inflação, banco central ou várias empresas grandes),
 *   médio (cita um ativo), baixo (o resto).
 *
 * Notícia sem tema e sem ativo não mexe com o mercado: `relevante = false` (o coletor descarta).
 */
import type { Ativo, NivelImpacto } from "../../src/types/banco";
import type { TemaNoticia } from "../../src/components/noticias/temas";
import { palavra, semAcento, tickersB3 } from "./texto";

export type AtivoClassificavel = Pick<Ativo, "id" | "nome" | "tipo">;

export type Classificacao = {
  ativos: string[];
  tema: TemaNoticia | null;
  impacto: NivelImpacto;
  relevante: boolean;
};

/** Máximo de ativos guardados por notícia (os citados pelo nome vêm primeiro). */
export const MAX_ATIVOS = 6;

// ---------------------------------------------------------------------------
// Nomes de ativos
// ---------------------------------------------------------------------------

/** Outros nomes pelos quais o ativo aparece nas manchetes. */
const APELIDOS: Record<string, string[]> = {
  IBOV: ["Ibovespa", "Ibov"],
  SMLL: ["Small Caps"],
  SPX: ["S&P 500", "S&P"],
  IXIC: ["Nasdaq"],
  DJI: ["Dow Jones"],
  N225: ["Nikkei"],
  HSI: ["Hang Seng"],
  FTSE: ["FTSE"],
  DAX: ["DAX"],
  CAC40: ["CAC 40"],
  KOSPI: ["Kospi"],
  BBAS3: ["Banco do Brasil", "BB"],
  ITUB4: ["Itaú", "Itau"],
  PETR4: ["Petrobras"],
  MGLU3: ["Magalu", "Magazine Luiza"],
  BBDC4: ["Bradesco"],
  WIZC3: ["Wiz"],
  CXSE3: ["Caixa Seguridade"],
  BTC: ["Bitcoin", "bitcoin"],
  ETH: ["Ethereum", "ethereum", "Ether", "ether"],
  SOL: ["Solana"],
  DOGE: ["Dogecoin", "dogecoin"],
  ADA: ["Cardano"],
  LINK: ["Chainlink"],
  TON: ["Toncoin"],
  DOT: ["Polkadot"],
  LTC: ["Litecoin", "litecoin"],
};

/** Tipos cujo nome da tabela `ativos` é procurado no texto. */
const TIPOS_COM_NOME = new Set<Ativo["tipo"]>(["acao", "fii", "cripto", "indice"]);

/** Nomes que também são palavras comuns: só valem com contexto. */
const AMBIGUOS: Record<string, (texto: string) => boolean> = {
  // "Vale a pena", "vale-refeição", "Vale do Silício"
  Vale: (t) => /(?<![A-Za-z])Vale(?! a pena| do | dos | da |-)/.test(t),
  // "avalanche de pedidos"
  Avalanche: (t) => /cripto|token|blockchain|AVAX|bitcoin/i.test(t),
  // "BB" só como sigla do banco, não "BB Seguridade" nem "Bradesco BBI"
  BB: (t) => /(?<![A-Za-z]|UBS )BB(?![A-Za-z]| Seguridade| Investimentos)/.test(t),
  // "Bradesco BBI" é a corretora (analista), não a empresa
  Bradesco: (t) => /Bradesco(?! BBI)/i.test(t),
  // "S&P" sozinho é agência de risco também; vale só com contexto de bolsa
  "S&P": (t) => /S&P 500|Wall Street|bolsas? (de )?(Nova York|americanas?|dos EUA)/i.test(t),
  // "Ether" de "Ethernet" já é barrado pela palavra inteira
};

type Nome = { ativo: string; re: RegExp; termo: string };

const cacheNomes = new WeakMap<readonly AtivoClassificavel[], Nome[]>();

function nomesDosAtivos(ativos: readonly AtivoClassificavel[]): Nome[] {
  const cache = cacheNomes.get(ativos);
  if (cache) return cache;
  const lista: Nome[] = [];
  for (const a of ativos) {
    const termos = new Set(APELIDOS[a.id] ?? []);
    // nome da tabela, se for um nome próprio (não "USD/BRL", não igual ao ticker)
    if (TIPOS_COM_NOME.has(a.tipo) && a.nome !== a.id && !/\//.test(a.nome)) termos.add(a.nome);
    for (const termo of termos) {
      // nomes curtos ou em maiúsculas: só como estão escritos; os outros também em minúsculas
      const sensivel = termo.length <= 4 || termo === termo.toUpperCase() || termo in AMBIGUOS;
      lista.push({ ativo: a.id, termo, re: palavra(termo, sensivel ? "" : "i") });
    }
  }
  // nomes mais longos primeiro ("Itaúsa" antes de "Itaú", "BB Seguridade" antes de "BB")
  lista.sort((x, y) => y.termo.length - x.termo.length);
  cacheNomes.set(ativos, lista);
  return lista;
}

// ---------------------------------------------------------------------------
// Palavras-chave
// ---------------------------------------------------------------------------

type Regra = {
  /** Procurado no texto sem acento. */
  re: RegExp;
  /** Ativos ligados. */
  ativos?: string[];
  /** Pontos para cada tema. */
  temas?: Partial<Record<TemaNoticia, number>>;
  /** Assunto que derruba ou levanta o mercado inteiro (juros, inflação, banco central). */
  macro?: boolean;
};

const REGRAS: Regra[] = [
  // Juros e bancos centrais
  { re: /\bCopom\b/i, ativos: ["IBOV", "USDBRL"], temas: { juros: 3 }, macro: true },
  { re: /\bSelic\b/i, ativos: ["IBOV", "USDBRL"], temas: { juros: 3 }, macro: true },
  { re: /\bbanco central\b|\bBacen\b|\bGalipolo\b/i, ativos: ["IBOV", "USDBRL"], temas: { juros: 2 }, macro: true },
  { re: /\bBC\b/, ativos: ["IBOV", "USDBRL"], temas: { juros: 2 }, macro: true },
  { re: /\bFed\b|\bFederal Reserve\b|\bPowell\b|\bFomc\b/i, ativos: ["SPX", "IXIC", "DXY"], temas: { juros: 3 }, macro: true },
  { re: /\bBCE\b|\bBanco Central Europeu\b|\bLagarde\b/i, ativos: ["EURUSD", "EURBRL"], temas: { juros: 3 }, macro: true },
  { re: /\bBanco do Japao\b|\bBoJ\b/, ativos: ["USDJPY", "N225"], temas: { juros: 3 }, macro: true },
  { re: /\bjuros?\b|\btaxa basica\b|\bcortes? de taxas?\b/i, temas: { juros: 2 }, macro: true },
  { re: /\bDI\b/, temas: { juros: 1 } },
  { re: /\binflac|\bIPCA\b|\bIGP-?M\b|\bCPI\b|\bPCE\b|\bdeflac/i, temas: { juros: 2 }, macro: true },
  { re: /\bTreasur|\btitulos do Tesouro americano\b/i, ativos: ["DXY"], temas: { juros: 2 } },
  { re: /\bpayroll\b/i, ativos: ["SPX", "DXY"], temas: { juros: 1 } },

  // Câmbio
  { re: /\bdolar\b/i, ativos: ["USDBRL", "DXY"], temas: { cambio: 3 } },
  { re: /\bcambio\b|\bcambial\b/i, ativos: ["USDBRL"], temas: { cambio: 2 } },
  { re: /\beuro\b/i, ativos: ["EURBRL", "EURUSD"], temas: { cambio: 2 } },
  { re: /\blibra esterlina\b|\blibra\b(?= (sobe|cai|recua|avanca))/i, ativos: ["GBPBRL"], temas: { cambio: 2 } },
  { re: /\biene\b/i, ativos: ["USDJPY"], temas: { cambio: 2 } },
  { re: /\bmoedas? (emergentes|estrangeiras?)\b|\breal se (valoriza|desvaloriza)\b/i, ativos: ["USDBRL"], temas: { cambio: 2 } },

  // Commodities
  { re: /\bpetroleo\b|\bOpep\+?|\bBrent\b|\bWTI\b|\bbarril\b/i, ativos: ["BRENT", "WTI", "PETR4"], temas: { commodities: 3 } },
  { re: /\bminerio\b/i, ativos: ["MINERIO", "VALE3"], temas: { commodities: 3 } },
  { re: /\bouro\b/i, ativos: ["OURO"], temas: { commodities: 2 } },
  { re: /\bprata\b(?! da casa)/i, ativos: ["PRATA"], temas: { commodities: 1 } },
  { re: /\bsoja\b/i, ativos: ["SOJA"], temas: { commodities: 2 } },
  { re: /\bcommodit|\bmilho\b|\bcafe\b|\bacucar\b|\bgas natural\b/i, temas: { commodities: 2 } },

  // Bolsas
  { re: /\bBolsa brasileira\b|\bB3\b|\bbolsa de valores\b/i, ativos: ["IBOV"], temas: { empresas: 1 } },
  { re: /\bWall Street\b|\bbolsas? (de )?Nova York\b/i, ativos: ["SPX", "DJI", "IXIC"], temas: { empresas: 1 } },
  { re: /\bbolsas? (da )?(China|chinesas?)\b|\bXangai\b/i, ativos: ["SSEC", "HSI"] },
  { re: /\bbolsas? (da )?Europa\b|\bbolsas europeias\b/i, ativos: ["STOXX50E"] },

  // Empresas
  {
    re: /\blucro\b|\bprejuizo\b|\bbalanco\b|\bresultados? (do|no) (trimestre|\d)|\bdividendos?\b|\bJCP\b|\bproventos?\b|\bIPO\b|\baquisicao\b|\bfusao\b|\brecompra\b|\bacoes\b|\bacionistas?\b|\bguidance\b/i,
    temas: { empresas: 2 },
  },

  // Cripto
  { re: /\bcripto(?!graf)|\bblockchain\b|\bstablecoins?\b|\bdefi\b|\bmineradores de bitcoin\b/i, ativos: ["BTC"], temas: { cripto: 3 } },

  // Política econômica
  {
    re: /\bfiscal\b|\barcabouco\b|\bHaddad\b|\bministerio da fazenda\b|\borcamento\b|\bdeficit\b|\bsuperavit\b|\bdivida publica\b|\bgastos publicos\b/i,
    ativos: ["IBOV", "USDBRL"],
    temas: { politica: 3 },
  },
  { re: /\bFazenda\b|\bLDO\b|\bLOA\b/, ativos: ["IBOV", "USDBRL"], temas: { politica: 3 } },
  {
    re: /\bimpostos?\b|\btributar|\bImposto de Renda\b|\bIOF\b|\btarifas?\b|\btarifaco\b|\bacordo comercial\b|\bMercosul\b|\bguerra comercial\b|\bPIB\b|\brecessao\b|\bdesemprego\b|\bTesouro\b/i,
    temas: { politica: 2 },
  },
];

/** Ordem de desempate dos temas. */
const PRIORIDADE: readonly TemaNoticia[] = ["cripto", "juros", "cambio", "commodities", "politica", "empresas"];

/** Tema que um ativo citado pelo nome puxa. */
function temaDoAtivo(tipo: Ativo["tipo"]): TemaNoticia | null {
  switch (tipo) {
    case "cripto":
      return "cripto";
    case "acao":
    case "fii":
      return "empresas";
    case "commodity":
      return "commodities";
    case "moeda":
      return "cambio";
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------

/**
 * Classifica uma notícia pelo título (e, se tiver, o resumo).
 * `ativos` é a lista da tabela `ativos` (só os ids que existem nela são devolvidos).
 */
export function classificar(
  titulo: string,
  ativos: readonly AtivoClassificavel[],
  resumo = "",
): Classificacao {
  const texto = semAcento(`${titulo}\n${resumo}`).replace(/\s+/g, " ");
  const porId = new Map(ativos.map((a) => [a.id, a]));

  const citados: string[] = []; // pelo nome ou ticker
  const ligados: string[] = []; // por palavra-chave
  const pontos = new Map<TemaNoticia, number>();
  const somar = (t: TemaNoticia, n: number) => pontos.set(t, (pontos.get(t) ?? 0) + n);
  let macro = false;

  // 1. Tickers: "PETR4", "BTC". "PETR3" conta como o PETR4 da lista (mesma empresa).
  for (const tk of tickersB3(texto)) {
    const raiz = tk.slice(0, 4);
    const a = porId.get(tk) ?? ativos.find((x) => x.tipo === "acao" && x.id.slice(0, 4) === raiz);
    if (a) citados.push(a.id);
  }
  for (const a of ativos) {
    if (a.id.length < 3 || /\d/.test(a.id)) continue;
    if (palavra(a.id).test(texto)) citados.push(a.id);
  }

  // 2. Nomes e apelidos (os mais longos primeiro; um trecho já usado não conta de novo)
  let resto = texto;
  for (const n of nomesDosAtivos(ativos)) {
    if (!n.re.test(resto)) continue;
    const valida = AMBIGUOS[n.termo];
    if (valida && !valida(resto)) continue;
    citados.push(n.ativo);
    resto = resto.replace(new RegExp(n.re.source, n.re.flags + "g"), " ");
  }

  // 3. Palavras-chave
  for (const r of REGRAS) {
    if (!r.re.test(texto)) continue;
    if (r.ativos) ligados.push(...r.ativos);
    for (const [t, n] of Object.entries(r.temas ?? {}) as [TemaNoticia, number][]) somar(t, n);
    if (r.macro) macro = true;
  }

  const ids = [...new Set([...citados, ...ligados])].filter((id) => porId.has(id)).slice(0, MAX_ATIVOS);
  const nomeados = [...new Set(citados)].filter((id) => porId.has(id));

  for (const id of nomeados) {
    const t = temaDoAtivo(porId.get(id)!.tipo);
    if (t) somar(t, t === "cripto" ? 3 : 2);
  }

  // Tema: mais pontos; empate → ordem de PRIORIDADE
  let tema: TemaNoticia | null = null;
  for (const t of PRIORIDADE) {
    const p = pontos.get(t) ?? 0;
    if (p > 0 && (tema === null || p > (pontos.get(tema) ?? 0))) tema = t;
  }

  // Impacto
  const acoes = nomeados.filter((id) => porId.get(id)!.tipo === "acao").length;
  let impacto: NivelImpacto = "baixo";
  if (macro || acoes >= 2) impacto = "alto";
  else if (ids.length > 0) impacto = "medio";

  return { ativos: ids, tema, impacto, relevante: tema !== null || ids.length > 0 };
}
