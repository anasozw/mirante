/**
 * Tradução dos títulos em inglês para o português, pela API do DeepL
 * (https://www.deepl.com/pro-api; o plano "DeepL API Free" dá 500 mil caracteres por mês,
 * e um título tem uns 80). A chave fica em `TRADUCAO_API_KEY`; sem ela, nada é traduzido
 * e a tela mostra o título original com o selo "em inglês".
 */
import { ErroHttp, carregarAmbiente, comRetry, logarAviso } from "../comum";

const ORIGEM = "noticias";

/** Máximo de textos por requisição aceito pelo DeepL. */
const LOTE = 50;

/** Títulos já traduzidos nesta execução (o mesmo título volta a cada rodada enquanto está no feed). */
const cache = new Map<string, string>();

export type Tradutor = (textos: readonly string[]) => Promise<string[]>;

/** Chaves do plano grátis terminam em ":fx" e usam outro endereço. */
export function urlDeepL(chave: string): string {
  return chave.endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
}

type RespostaDeepL = { translations: { text: string }[] };

/** Tradutor do DeepL (inglês → português do Brasil), ou `null` sem chave. */
export function tradutorDeepL(chaveDada?: string): Tradutor | null {
  carregarAmbiente();
  const chave = (chaveDada ?? process.env.TRADUCAO_API_KEY)?.trim();
  if (!chave) return null;
  return async (textos) => {
    const resp = await fetch(urlDeepL(chave), {
      method: "POST",
      headers: { authorization: `DeepL-Auth-Key ${chave}`, "content-type": "application/json" },
      body: JSON.stringify({ text: textos, source_lang: "EN", target_lang: "PT-BR" }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!resp.ok) throw new ErroHttp(resp.status, "DeepL");
    const json = (await resp.json()) as RespostaDeepL;
    if (json.translations?.length !== textos.length) throw new Error("DeepL devolveu um número diferente de textos");
    return json.translations.map((t) => t.text.trim());
  };
}

/**
 * Traduz os títulos (sem repetir os que já foram traduzidos nesta execução).
 * Devolve um mapa original → tradução; se a API falhar, os que faltaram ficam de fora
 * (a notícia entra em inglês e o coletor segue).
 */
export async function traduzirTitulos(titulos: readonly string[], tradutor: Tradutor | null): Promise<Map<string, string>> {
  const resultado = new Map<string, string>();
  if (!tradutor) return resultado;
  const faltam = [...new Set(titulos)].filter((t) => {
    const ja = cache.get(t);
    if (ja) resultado.set(t, ja);
    return !ja;
  });
  for (let i = 0; i < faltam.length; i += LOTE) {
    const lote = faltam.slice(i, i + LOTE);
    try {
      const traduzidos = await comRetry(() => tradutor(lote), { origem: ORIGEM, tentativas: 2 });
      lote.forEach((t, k) => {
        const pt = traduzidos[k];
        if (!pt) return;
        cache.set(t, pt);
        resultado.set(t, pt);
      });
    } catch (e) {
      logarAviso(ORIGEM, `não traduzi ${lote.length} títulos`, e instanceof Error ? e.message : e);
    }
  }
  return resultado;
}

/** Só para os testes. */
export function limparCacheTraducao(): void {
  cache.clear();
}
