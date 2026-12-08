/**
 * De onde é a notícia (`noticias.regiao`): brasil, eua, china, europa, mundo.
 * Pelo título (lugares, instituições, índices) e pelos ativos citados pelo nome;
 * se o título não diz nada, vale a região padrão da fonte (portal brasileiro → brasil).
 * Uma notícia pode ter várias regiões ("Bitcoin sobe após dados de emprego nos EUA" → eua, mundo).
 */
import type { RegiaoNoticia } from "../../src/types/banco";
import { semAcento } from "./texto";

/** Ordem em que as regiões são gravadas (e mostradas). */
export const ORDEM_REGIOES: readonly RegiaoNoticia[] = ["brasil", "eua", "china", "europa", "mundo"];

/** Termos procurados no título sem acento. Siglas e nomes curtos sem `i` (respeitam a caixa). */
const TERMOS: Record<RegiaoNoticia, RegExp[]> = {
  brasil: [
    /\bBrasil\b|\bbrasileir[oa]s?\b|\bBrazil(ian)?\b|\bIbovespa\b|\bCopom\b|\bSelic\b|\bBacen\b|\bGalipolo\b|\bHaddad\b|\bDurigan\b/i,
    /\bB3\b|\bLula\b|\bPlanalto\b|\bCongresso\b|\bSenado\b|\bCamara dos Deputados\b|\bSTF\b|\bIPCA\b|\bIBGE\b|\bBNDES\b|\bCVM\b|\bPetrobras\b|\bReceita Federal\b|\bTesouro Nacional\b|\bFGTS\b|\bINSS\b|\bPix\b/,
    /\bSao Paulo\b|\bRio de Janeiro\b|\bMinas Gerais\b|\bMercosul\b|\bMercosur\b|\bPIB brasileiro\b/i,
  ],
  eua: [
    /\bEUA\b|\bU\.S\.|\bUS\b(?!\$)|\bUSA\b|\bFed\b|\bFOMC\b|\bS&P\b|\bDow\b|\bCPI\b|\bPCE\b|\bSEC\b|\bTrump\b|\bPowell\b|\bBessent\b/,
    /\bEstados Unidos\b|\bUnited States\b|\b(?<!(latino|sul|latin)-)(norte-)?american[oa]s?\b|\bAmerican\b|(?<!Latin )\bAmerica\b(?! Latina)|\bWall Street\b|\bFederal Reserve\b/i,
    /\bCasa Branca\b|\bWhite House\b|\bNasdaq\b|\bTreasur(y|ies)\b|\bTesouro americano\b|\bpayrolls?\b|\bWashington\b|\bNova York\b|\bNew York\b|\bCalifornia\b/i,
  ],
  china: [
    /\bChina\b|\bchines[ae]?s?\b|\bChinese\b|\bPequim\b|\bBeijing\b|\bXangai\b|\bShanghai\b|\bShenzhen\b|\bHong Kong\b|\byuan\b|\byuans\b|\bXi Jinping\b|\bHang Seng\b|\bTaiwan\b/i,
  ],
  europa: [
    /\bEuropa\b|\beurope(u|ia|us|ias)\b|\bEurope\b|\bEuropean\b|\bzona do euro\b|\beuro ?zone\b|\bBanco Central Europeu\b|\bLagarde\b/i,
    /\bBCE\b|\bECB\b|\bUE\b|\bEU\b|\bUK\b|\bBoE\b|\bDAX\b|\bFTSE\b|\bCAC\b|\bStoxx\b|\bIbex\b/,
    /\bAlemanha\b|\balema(o|es|s)?\b|\bGerman(y)?\b|\bFranca\b|\bfrances(a|es)?\b|\bFrance\b|\bFrench\b|\bReino Unido\b|\bBritain\b|\bBritish\b|\bbritanic[oa]s?\b|\bLondres\b|\bLondon\b|\bBanco da Inglaterra\b|\bBank of England\b|\bItalia\b|\bItal(y|ian)\b|\bEspanha\b|\bSpain\b|\bSuica\b|\bSwiss\b|\bSwitzerland\b|\bBruxelas\b|\bBrussels\b|\blibra esterlina\b|\bsterling\b/i,
  ],
  mundo: [
    /\bglobal\b|\bglobais\b|\bmundial\b|\bmundo\b|\bworld\b|\bworldwide\b|\bOpep\+?|\bOPEC\+?|\bpetroleo\b|\boil\b|\bcrude\b|\bouro\b|\bgold\b|\bcobre\b|\bcopper\b|\bminerio de ferro\b|\biron ore\b/i,
    /\bbitcoin\b|\bethereum\b|\bether\b|\bcripto(?!graf)|\bcrypto(?!graph)|\bstablecoins?\b|\bblockchain\b/i,
    /\bJapao\b|\bjapones(a|es)?\b|\bJapan(ese)?\b|\bBanco do Japao\b|\bBank of Japan\b|\bIndia\b|\bOriente Medio\b|\bMiddle East\b|\bRussia\b|\bUcrania\b|\bUkraine\b|\bIran\b|\bIsrael\b|\bGaza\b|\bVenezuela\b|\bArgentina\b|\bMexico\b|\bCanada\b|\bCoreia\b|\bKorea\b/i,
    /\bmercados emergentes\b|\bemerging markets?\b|\bFMI\b|\bIMF\b|\bBanco Mundial\b|\bWorld Bank\b|\bOCDE\b|\bOECD\b|\bguerra comercial\b|\btrade war\b/i,
    /\bIra\b|\bBoJ\b|\bG7\b|\bG20\b|\bBRICS\b|\bOMC\b|\bWTO\b/,
  ],
};

/** Região dos ativos citados pelo nome ou ticker (não os puxados por palavra-chave). */
const REGIAO_DO_ATIVO: Record<string, RegiaoNoticia> = {
  IBOV: "brasil", IFIX: "brasil", SMLL: "brasil", IBXL: "brasil", USDBRL: "brasil", EURBRL: "brasil", GBPBRL: "brasil",
  SPX: "eua", IXIC: "eua", DJI: "eua", VIX: "eua", RUT: "eua",
  SSEC: "china", HSI: "china", SZSE: "china",
  FTSE: "europa", DAX: "europa", CAC40: "europa", STOXX50E: "europa", IBEX: "europa", SMI: "europa", EURUSD: "europa",
  N225: "mundo", KOSPI: "mundo", NIFTY50: "mundo", ASX200: "mundo", BSESN: "mundo", GSPTSE: "mundo",
};

/** Ticker da B3 ("PETR4", "BOVA11"): empresa ou fundo brasileiro. */
const TICKER_B3 = /^[A-Z]{4}\d{1,2}$/;

/** Regiões pelo título e pelos ativos citados; vazio se nada indica. */
export function regioesDoTitulo(titulo: string, ativosCitados: readonly string[] = []): RegiaoNoticia[] {
  const texto = semAcento(titulo);
  const achadas = new Set<RegiaoNoticia>();
  for (const r of ORDEM_REGIOES) {
    if (TERMOS[r].some((re) => re.test(texto))) achadas.add(r);
  }
  for (const id of ativosCitados) {
    const r = REGIAO_DO_ATIVO[id] ?? (TICKER_B3.test(id) ? "brasil" : undefined);
    if (r) achadas.add(r);
  }
  return ORDEM_REGIOES.filter((r) => achadas.has(r));
}

/**
 * Regiões da notícia: as do título; sem nenhuma, a padrão da fonte.
 * Se o título só aponta "mundo" (petróleo, bitcoin...), a região da fonte entra junto quando ela é de
 * fora: "Oil falls..." na CNBC é eua + mundo; "Petróleo cai..." no InfoMoney fica só mundo.
 */
export function classificarRegiao(
  titulo: string,
  ativosCitados: readonly string[],
  regiaoDaFonte: RegiaoNoticia = "brasil",
): RegiaoNoticia[] {
  const achadas = regioesDoTitulo(titulo, ativosCitados);
  if (achadas.length === 0) return [regiaoDaFonte];
  if (achadas.length === 1 && achadas[0] === "mundo" && regiaoDaFonte !== "brasil" && regiaoDaFonte !== "mundo") {
    return ORDEM_REGIOES.filter((r) => r === "mundo" || r === regiaoDaFonte);
  }
  return achadas;
}
