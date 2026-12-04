import { describe, expect, it } from "vitest";
import { prepararCandidatas } from "./coletar";
import { ativosDoSeed } from "./ativos-padrao";
import { decodificarEntidades, descobrirEncoding, lerData, lerRss, limparUrl, textoLimpo } from "./rss";

describe("lerData", () => {
  it("RFC 822 com fuso", () => {
    expect(lerData("Fri, 04 Dec 2026 16:02:44 +0000")).toBe("2026-12-04T16:02:44.000Z");
    expect(lerData("04 Dec 2026 12:57:00 -0300")).toBe("2026-12-04T15:57:00.000Z");
    expect(lerData("Fri, 04 Dec 2026 16:01:11 -0000")).toBe("2026-12-04T16:01:11.000Z");
    expect(lerData("Fri, 04 Dec 2026 16:01:11 GMT")).toBe("2026-12-04T16:01:11.000Z");
  });

  it("ISO com e sem fuso", () => {
    expect(lerData("2026-12-04T13:02:44-03:00")).toBe("2026-12-04T16:02:44.000Z");
    expect(lerData("2026-12-04T12:50:31")).toBe("2026-12-04T15:50:31.000Z");
    expect(lerData("2026-12-04 15:56:26", "Z")).toBe("2026-12-04T15:56:26.000Z");
  });

  it("lixo vira null", () => {
    expect(lerData("")).toBeNull();
    expect(lerData("ontem")).toBeNull();
  });
});

describe("texto", () => {
  it("entidades, CDATA e HTML", () => {
    expect(decodificarEntidades("g1 &gt; Economia &amp; mais &#227; &#xE7;")).toBe("g1 > Economia & mais ã ç");
    expect(textoLimpo("<![CDATA[ <p>Dólar <b>sobe</b></p> ]]>")).toBe("Dólar sobe");
    expect(textoLimpo("O &lt;a href=&quot;x&quot;&gt;Mercado Livre&lt;/a&gt; negou")).toBe("O Mercado Livre negou");
  });

  it("tira redirecionador e parâmetros de campanha da url", () => {
    expect(limparUrl("https://redir.folha.com.br/redir/online/mercado/rss091/*https://www1.folha.uol.com.br/a.shtml")).toBe(
      "https://www1.folha.uol.com.br/a.shtml",
    );
    expect(limparUrl("https://x.invalid/m?utm_source=rss&id=3#topo")).toBe("https://x.invalid/m?id=3");
  });
});

describe("descobrirEncoding", () => {
  it("lê do cabeçalho do XML", () => {
    const bytes = new TextEncoder().encode('<?xml version="1.0" encoding="ISO-8859-1" ?><rss>');
    expect(descobrirEncoding(bytes, "text/xml")).toBe("iso-8859-1");
    expect(descobrirEncoding(new TextEncoder().encode("<rss>"), "application/rss+xml; charset=UTF-8")).toBe("utf-8");
    expect(descobrirEncoding(new TextEncoder().encode("<rss>"), null)).toBe("utf-8");
  });
});

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Portal</title>
<item>
  <title><![CDATA[Copom mantém a Selic em 15%]]></title>
  <link>https://portal.invalid/copom?utm_source=rss</link>
  <pubDate>Fri, 04 Dec 2026 16:02:44 +0000</pubDate>
  <description><![CDATA[<p>O Banco Central <b>manteve</b> os juros.</p>]]></description>
</item>
<item>
  <title>Mega-Sena acumula</title>
  <link>https://portal.invalid/mega</link>
  <pubDate>Fri, 04 Dec 2026 15:00:00 +0000</pubDate>
</item>
<item>
  <title>Dólar cai 1%</title>
  <guid isPermaLink="true">https://portal.invalid/dolar</guid>
  <pubDate>Wed, 02 Dec 2026 15:00:00 +0000</pubDate>
</item>
<item><title>Sem link</title></item>
</channel></rss>`;

const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom">
<entry><title type="html">Petrobras &amp; Vale sobem</title><link rel="alternate" href="https://atom.invalid/1"/>
<updated>2026-12-04T13:00:00-03:00</updated><summary>Resumo</summary></entry>
</feed>`;

describe("lerRss", () => {
  it("RSS 2.0", () => {
    const itens = lerRss(RSS);
    expect(itens).toHaveLength(3);
    expect(itens[0]).toEqual({
      titulo: "Copom mantém a Selic em 15%",
      url: "https://portal.invalid/copom",
      publicada_em: "2026-12-04T16:02:44.000Z",
      resumo: "O Banco Central manteve os juros.",
    });
    expect(itens[2].url).toBe("https://portal.invalid/dolar");
  });

  it("Atom", () => {
    expect(lerRss(ATOM)).toEqual([
      { titulo: "Petrobras & Vale sobem", url: "https://atom.invalid/1", publicada_em: "2026-12-04T16:00:00.000Z", resumo: "Resumo" },
    ]);
  });
});

describe("prepararCandidatas", () => {
  it("fica só com as últimas 24 h e o que mexe com o mercado", () => {
    const agora = Date.parse("2026-12-04T17:00:00Z");
    const itens = lerRss(RSS).map((i) => ({ ...i, fonte: "Portal" }));
    const r = prepararCandidatas(itens, ativosDoSeed(), agora);
    expect(r.candidatas).toHaveLength(1);
    expect(r.candidatas[0]).toMatchObject({
      titulo: "Copom mantém a Selic em 15%",
      fonte: "Portal",
      impacto: "alto",
      tema: "juros",
    });
    expect(r.irrelevantes).toBe(1); // Mega-Sena
    expect(r.foraDaJanela).toBe(1); // de dois dias atrás
  });
});
