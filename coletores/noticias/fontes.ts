/**
 * Feeds RSS lidos pelo coletor: portais brasileiros e, desde a rodada 2, feeds em inglês
 * de economia e mercados (o que acontece lá fora também mexe com a bolsa daqui).
 * Testados em 08/12/2026. Se um sair do ar, o coletor registra o erro e segue com os outros.
 *
 * Para acrescentar um portal: confira se o feed responde (curl), se as datas vêm com fuso
 * (senão, ajuste `fusoSemOffset`) e se os termos de uso permitem ler o feed.
 *
 * Fora da lista: Reuters (sem feed público desde 2020) e The Guardian (responde 403 para leitores
 * automáticos desde 12/2026).
 */
import type { RegiaoNoticia } from "../../src/types/banco";

export type FonteRss = {
  /** Nome mostrado na tela. */
  nome: string;
  url: string;
  /** Fuso das datas que vêm sem fuso. Padrão: "-03:00". */
  fusoSemOffset?: string;
  /** Idioma das manchetes. Padrão: "pt". */
  idioma?: "pt" | "en";
  /** Região usada quando o título não diz de onde é a notícia. Padrão: "brasil". */
  regiao?: RegiaoNoticia;
};

export const FONTES: readonly FonteRss[] = [
  { nome: "InfoMoney", url: "https://www.infomoney.com.br/feed/" },
  { nome: "Money Times", url: "https://www.moneytimes.com.br/feed/" },
  { nome: "Seu Dinheiro", url: "https://www.seudinheiro.com/feed/" },
  { nome: "g1", url: "https://g1.globo.com/rss/g1/economia/" },
  { nome: "Folha", url: "https://feeds.folha.uol.com.br/mercado/rss091.xml" },
  { nome: "Exame", url: "https://exame.com/feed/", fusoSemOffset: "-03:00" },
  { nome: "Agência Brasil", url: "https://agenciabrasil.ebc.com.br/rss/economia/feed.xml" },
  { nome: "Brazil Journal", url: "https://braziljournal.com/feed/" },
  // Investing.com manda "2026-12-04 15:56:26" em UTC
  { nome: "Investing.com", url: "https://br.investing.com/rss/news.rss", fusoSemOffset: "Z" },
  { nome: "Portal do Bitcoin", url: "https://portaldobitcoin.uol.com.br/feed/" },
  { nome: "Livecoins", url: "https://livecoins.com.br/feed/" },

  // Internacionais (em inglês)
  { nome: "CNBC", url: "https://www.cnbc.com/id/20910258/device/rss/rss.html", idioma: "en", regiao: "eua" },
  { nome: "CNBC", url: "https://www.cnbc.com/id/10000664/device/rss/rss.html", idioma: "en", regiao: "eua" },
  { nome: "Bloomberg", url: "https://www.bloomberg.com/feeds/markets/news.rss", idioma: "en", regiao: "mundo" },
  { nome: "Bloomberg", url: "https://www.bloomberg.com/feeds/economics/news.rss", idioma: "en", regiao: "mundo" },
  { nome: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_topstories", idioma: "en", regiao: "eua" },
  { nome: "Financial Times", url: "https://www.ft.com/markets?format=rss", idioma: "en", regiao: "mundo" },
  // mesmo formato de data do Investing.com brasileiro (UTC sem fuso)
  { nome: "Investing.com", url: "https://www.investing.com/rss/news_14.rss", fusoSemOffset: "Z", idioma: "en", regiao: "mundo" },
];
