/**
 * Leitor de RSS 2.0 / 0.91 e Atom, sem dependências.
 * Os portais mandam XML simples; aqui só pegamos título, link, data e resumo de cada item.
 */

export type ItemRss = {
  titulo: string;
  url: string;
  /** ISO; `null` se o item não tem data legível. */
  publicada_em: string | null;
  resumo: string;
};

export type OpcoesRss = {
  /**
   * Fuso usado quando a data vem sem fuso (ex.: "2026-12-04T12:50:31").
   * Padrão: "-03:00" (Brasília).
   */
  fusoSemOffset?: string;
};

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

/** Troca `&amp;`, `&#227;`, `&#xE3;` etc. pelo caractere. */
export function decodificarEntidades(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (inteiro, corpo: string) => {
    if (corpo[0] === "#") {
      const n = corpo[1] === "x" || corpo[1] === "X" ? parseInt(corpo.slice(2), 16) : parseInt(corpo.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : inteiro;
    }
    return ENTIDADES[corpo.toLowerCase()] ?? inteiro;
  });
}

/** Conteúdo de texto de um trecho de XML: tira CDATA, tags HTML, entidades e espaços repetidos. */
export function textoLimpo(xml: string): string {
  let s = xml.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  // o conteúdo pode vir com HTML escapado (&lt;p&gt;): decodifica antes de tirar as tags
  s = decodificarEntidades(s);
  s = s.replace(/<[^>]*>/g, " ");
  s = decodificarEntidades(s);
  return s.replace(/\s+/g, " ").trim();
}

function primeiraTag(bloco: string, nomes: string[]): { conteudo: string; atributos: string } | null {
  for (const nome of nomes) {
    const re = new RegExp(`<${nome}(\\s[^>]*)?>([\\s\\S]*?)</${nome}>|<${nome}(\\s[^>]*?)/>`, "i");
    const m = re.exec(bloco);
    if (m) return { conteudo: m[2] ?? "", atributos: m[1] ?? m[3] ?? "" };
  }
  return null;
}

function atributo(atributos: string, nome: string): string | null {
  const m = new RegExp(`${nome}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(atributos);
  return m ? (m[2] ?? m[3] ?? null) : null;
}

const MESES: Record<string, string> = {
  jan: "01", feb: "02", fev: "02", mar: "03", apr: "04", abr: "04", may: "05", mai: "05", jun: "06",
  jul: "07", aug: "08", ago: "08", sep: "09", set: "09", oct: "10", out: "10", nov: "11", dec: "12", dez: "12",
};

/**
 * Lê as datas que os portais usam:
 * - RFC 822: "Fri, 04 Dec 2026 16:02:44 +0000", "04 Dec 2026 12:57:00 -0300", "... GMT"
 * - ISO com fuso: "2026-12-04T16:02:44Z", "2026-12-04T13:02:44-03:00"
 * - ISO sem fuso: "2026-12-04T12:50:31", "2026-12-04 15:56:26" → usa `fusoSemOffset`
 */
export function lerData(bruto: string, fusoSemOffset = "-03:00"): string | null {
  const s = bruto.trim();
  if (!s) return null;

  const rfc = /^(?:[A-Za-z]{3},?\s+)?(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([+-]\d{4}|[A-Z]{1,4})?$/.exec(s);
  if (rfc) {
    const [, d, mesTxt, a, h, mi, se = "00", fuso = "GMT"] = rfc;
    const mes = MESES[mesTxt.toLowerCase()];
    if (!mes) return null;
    let offset = "Z";
    if (/^[+-]\d{4}$/.test(fuso)) offset = `${fuso.slice(0, 3)}:${fuso.slice(3)}`;
    else if (fuso === "BRT") offset = "-03:00";
    else if (fuso === "EST") offset = "-05:00";
    else if (fuso === "EDT") offset = "-04:00";
    const iso = `${a}-${mes}-${d.padStart(2, "0")}T${h.padStart(2, "0")}:${mi}:${se}${offset}`;
    const t = Date.parse(iso);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }

  const iso = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)\s*(Z|[+-]\d{2}:?\d{2})?$/.exec(s);
  if (iso) {
    const [, dia, horario, fuso] = iso;
    let offset = fuso ?? fusoSemOffset;
    if (/^[+-]\d{4}$/.test(offset)) offset = `${offset.slice(0, 3)}:${offset.slice(3)}`;
    const t = Date.parse(`${dia}T${horario}${offset}`);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }

  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** Alguns portais passam o link por um redirecionador: ".../redir/...*https://site/materia". */
export function limparUrl(url: string): string {
  let u = url.trim();
  const estrela = u.indexOf("*http");
  if (estrela >= 0) u = u.slice(estrela + 1);
  try {
    const x = new URL(u);
    // parâmetros de campanha não mudam a matéria
    for (const p of [...x.searchParams.keys()]) {
      if (/^utm_|^xtor$|^fbclid$|^gclid$/i.test(p)) x.searchParams.delete(p);
    }
    x.hash = "";
    return x.toString();
  } catch {
    return u;
  }
}

/** Lê os itens de um feed (RSS ou Atom). Itens sem título ou sem link são ignorados. */
export function lerRss(xml: string, opcoes: OpcoesRss = {}): ItemRss[] {
  const { fusoSemOffset = "-03:00" } = opcoes;
  const blocos = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  const itens: ItemRss[] = [];
  for (const bloco of blocos) {
    const titulo = textoLimpo(primeiraTag(bloco, ["title"])?.conteudo ?? "");

    let url = "";
    const link = primeiraTag(bloco, ["link"]);
    if (link) url = textoLimpo(link.conteudo) || decodificarEntidades(atributo(link.atributos, "href") ?? "");
    if (!url) {
      const guid = primeiraTag(bloco, ["guid"]);
      if (guid && atributo(guid.atributos, "isPermaLink") !== "false") url = textoLimpo(guid.conteudo);
    }
    if (!titulo || !/^https?:\/\//i.test(url)) continue;

    const data = primeiraTag(bloco, ["pubDate", "dc:date", "published", "updated"]);
    const resumo = textoLimpo(primeiraTag(bloco, ["description", "summary", "atom:subtitle"])?.conteudo ?? "");

    itens.push({
      titulo,
      url: limparUrl(url),
      publicada_em: data ? lerData(textoLimpo(data.conteudo), fusoSemOffset) : null,
      resumo: resumo.length > 500 ? `${resumo.slice(0, 500)}…` : resumo,
    });
  }
  return itens;
}

/** Encoding declarado no Content-Type ou no cabeçalho do XML; padrão UTF-8. */
export function descobrirEncoding(bytes: Uint8Array, contentType: string | null): string {
  const doHeader = /charset=([\w-]+)/i.exec(contentType ?? "")?.[1];
  const inicio = new TextDecoder("latin1").decode(bytes.subarray(0, 200));
  const doXml = /<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(inicio)?.[1];
  const nome = (doXml ?? doHeader ?? "utf-8").toLowerCase();
  try {
    new TextDecoder(nome);
    return nome;
  } catch {
    return "utf-8";
  }
}
