/**
 * Feeds RSS de portais de economia lidos pelo coletor.
 * Todos testados em 04/12/2026. Se um sair do ar, o coletor registra o erro e segue com os outros.
 *
 * Para acrescentar um portal: confira se o feed responde (curl), se as datas vêm com fuso
 * (senão, ajuste `fusoSemOffset`) e se os termos de uso permitem ler o feed.
 */

export type FonteRss = {
  /** Nome mostrado na tela. */
  nome: string;
  url: string;
  /** Fuso das datas que vêm sem fuso. Padrão: "-03:00". */
  fusoSemOffset?: string;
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
];
