/**
 * Uma rodada do coletor de notícias: lê os feeds, classifica, junta repetidas e grava.
 */
import { ErroHttp, comRetry, logar, logarAviso, type ClienteServico } from "../comum";
import type { NivelImpacto } from "../../src/types/banco";
import { agrupar, type Candidata } from "./agrupar";
import { classificar, type AtivoClassificavel } from "./classificar";
import { FONTES, type FonteRss } from "./fontes";
import { descobrirEncoding, lerRss, type ItemRss } from "./rss";

const ORIGEM = "noticias";

/** Só notícias das últimas 24 h. */
export const JANELA_NOTICIAS_MS = 24 * 60 * 60 * 1000;
/** Quanto tempo a notícia fica no banco. */
export const GUARDAR_MS = 7 * 24 * 60 * 60 * 1000;
/** Tolerância para relógio adiantado do portal. */
const FUTURO_MS = 10 * 60 * 1000;

const CABECALHOS = {
  "user-agent": "Mozilla/5.0 (compatible; Bullio/0.1; leitor de RSS)",
  accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
};

/** Baixa o feed respeitando o encoding (a Folha manda ISO-8859-1). */
export async function baixarFeed(url: string, tempoLimiteMs = 15_000): Promise<string> {
  const resp = await fetch(url, { headers: CABECALHOS, signal: AbortSignal.timeout(tempoLimiteMs) });
  if (!resp.ok) throw new ErroHttp(resp.status, url);
  const bytes = new Uint8Array(await resp.arrayBuffer());
  return new TextDecoder(descobrirEncoding(bytes, resp.headers.get("content-type"))).decode(bytes);
}

export type ItemComFonte = ItemRss & { fonte: string };

/** Lê todos os feeds; um feed fora do ar não derruba os outros. */
export async function lerFeeds(fontes: readonly FonteRss[] = FONTES): Promise<ItemComFonte[]> {
  const resultados = await Promise.allSettled(
    fontes.map(async (f) => {
      const xml = await comRetry(() => baixarFeed(f.url), { origem: ORIGEM, tentativas: 2 });
      return lerRss(xml, { fusoSemOffset: f.fusoSemOffset }).map((i) => ({ ...i, fonte: f.nome }));
    }),
  );
  const itens: ItemComFonte[] = [];
  resultados.forEach((r, i) => {
    if (r.status === "fulfilled") itens.push(...r.value);
    else logarAviso(ORIGEM, `feed ${fontes[i].nome} falhou`, r.reason);
  });
  return itens;
}

/**
 * Transforma os itens dos feeds em linhas da tabela: tira os velhos (mais de 24 h)
 * e os que não mexem com o mercado, e classifica.
 */
export function prepararCandidatas(
  itens: readonly ItemComFonte[],
  ativos: readonly AtivoClassificavel[],
  agora = Date.now(),
): { candidatas: Candidata[]; foraDaJanela: number; irrelevantes: number } {
  const candidatas: Candidata[] = [];
  let foraDaJanela = 0;
  let irrelevantes = 0;
  for (const item of itens) {
    const t = item.publicada_em ? Date.parse(item.publicada_em) : NaN;
    if (!Number.isFinite(t) || agora - t > JANELA_NOTICIAS_MS || t - agora > FUTURO_MS) {
      foraDaJanela++;
      continue;
    }
    // só o título: o resumo traz muito assunto de passagem e confunde as regras
    const c = classificar(item.titulo, ativos);
    if (!c.relevante) {
      irrelevantes++;
      continue;
    }
    candidatas.push({
      titulo: item.titulo,
      url: item.url,
      fonte: item.fonte,
      outras_fontes: [],
      // data no futuro (relógio do portal adiantado) vira "agora"
      publicada_em: new Date(Math.min(t, agora)).toISOString(),
      impacto: c.impacto satisfies NivelImpacto,
      tema: c.tema,
      ativos: c.ativos,
    });
  }
  return { candidatas, foraDaJanela, irrelevantes };
}

/** Uma rodada completa: feeds → banco. */
export async function coletar(db: ClienteServico, agora = Date.now()): Promise<void> {
  const { data: ativos, error: erroAtivos } = await db.from("ativos").select("id, nome, tipo");
  if (erroAtivos) throw new Error(`não li os ativos: ${erroAtivos.message}`);

  const itens = await lerFeeds();
  const { candidatas, foraDaJanela, irrelevantes } = prepararCandidatas(itens, ativos ?? [], agora);

  // Notícias já gravadas que podem ser o mesmo fato (24 h + janela de 6 h)
  const desde = new Date(agora - JANELA_NOTICIAS_MS - 6 * 60 * 60 * 1000).toISOString();
  const { data: existentes, error: erroExistentes } = await db
    .from("noticias")
    .select("id, titulo, url, fonte, publicada_em, outras_fontes")
    .gte("publicada_em", desde);
  if (erroExistentes) throw new Error(`não li as notícias gravadas: ${erroExistentes.message}`);

  // A mesma url pode estar gravada com data mais antiga que a janela: confere direto
  const urlsCandidatas = candidatas.map((c) => c.url);
  const { data: urlsGravadas, error: erroUrls } = urlsCandidatas.length
    ? await db.from("noticias").select("id, titulo, url, fonte, publicada_em, outras_fontes").in("url", urlsCandidatas)
    : { data: [], error: null };
  if (erroUrls) throw new Error(`não conferi as urls: ${erroUrls.message}`);

  const porId = new Map([...(existentes ?? []), ...(urlsGravadas ?? [])].map((e) => [e.id, e]));
  const { inserir, atualizar, repetidas } = agrupar(candidatas, [...porId.values()]);

  if (inserir.length > 0) {
    // url é única: se outra rodada gravou antes, ignora em vez de falhar
    const { error } = await db.from("noticias").upsert(inserir, { onConflict: "url", ignoreDuplicates: true });
    if (error) throw new Error(`não gravei as notícias: ${error.message}`);
  }
  for (const a of atualizar) {
    const { error } = await db.from("noticias").update({ outras_fontes: a.outras_fontes }).eq("id", a.id);
    if (error) logarAviso(ORIGEM, `não atualizei as fontes da notícia ${a.id}`, error.message);
  }

  const limite = new Date(agora - GUARDAR_MS).toISOString();
  const { error: erroLimpeza } = await db.from("noticias").delete().lt("publicada_em", limite);
  if (erroLimpeza) logarAviso(ORIGEM, "não apaguei as notícias antigas", erroLimpeza.message);

  logar(
    ORIGEM,
    `${itens.length} itens lidos · ${inserir.length} novas · ${atualizar.length} com fonte nova · ` +
      `${repetidas} repetidas · ${irrelevantes} fora do mercado · ${foraDaJanela} fora das 24 h`,
  );
}
