/**
 * Junta notícias sobre o mesmo fato vindas de portais diferentes:
 * títulos muito parecidos publicados com até 6 h de diferença viram uma notícia só.
 * `fonte` e `url` são do portal que deu primeiro; os outros ficam em
 * `outras_fontes` (`[{ fonte, url }]`).
 */
import type { NovaLinha, OutraFonte } from "../../src/types/banco";
import { SEPARADOR_FONTES } from "../../src/components/noticias/temas";
import { normalizar, tickersB3 } from "./texto";

export type Candidata = NovaLinha<"noticias"> & { fonte: string; publicada_em: string; outras_fontes: OutraFonte[] };

export type Existente = {
  id: number;
  titulo: string;
  url: string;
  fonte: string;
  publicada_em: string;
  outras_fontes: OutraFonte[];
};

export type ResultadoAgrupamento = {
  /** Notícias novas para inserir (já com as outras fontes). */
  inserir: Candidata[];
  /** Notícias que já estão no banco e ganharam fontes. */
  atualizar: { id: number; outras_fontes: OutraFonte[] }[];
  /** Quantas eram repetidas (mesma url ou mesmo fato de outro portal). */
  repetidas: number;
};

/** Janela para considerar "o mesmo fato". */
export const JANELA_MS = 6 * 60 * 60 * 1000;
/** Semelhança mínima entre títulos (0 a 1). */
export const LIMIAR = 0.55;
/** Semelhança mínima quando os dois títulos citam o mesmo ticker (ex.: "BRAV3"). */
export const LIMIAR_COM_TICKER = 0.35;

const PARADAS = new Set(
  (
    "a o e as os um uma uns umas de da do das dos em na no nas nos por pela pelo pelas pelos para pra com sem " +
    "sob sobre ao aos à às que se sua seu suas seus ser foi sao é ha mais menos mas ou ate apos ante entre " +
    "como quando onde diz dizem afirma segundo nesta neste nessa nesse esta este essa esse isso hoje ontem " +
    "amanha vai vao tem tera pode podem deve devem ja ainda sera seria muito pouco"
  )
    .split(" ")
    .map(normalizar),
);

/** Palavras do título que importam, cortadas em 5 letras ("produção" e "produzir" → "produ"). */
export function palavrasChave(titulo: string): Set<string> {
  const tokens = normalizar(titulo)
    .replace(/[^a-z0-9%]+/g, " ")
    .split(" ")
    .filter((t) => t.length > 1 && !PARADAS.has(t));
  return new Set(tokens.map((t) => (/^\d/.test(t) ? t : t.slice(0, 5))));
}

/** Coeficiente de Dice entre as palavras-chave de dois títulos (0 = nada em comum, 1 = iguais). */
export function semelhanca(a: string, b: string): number {
  const x = palavrasChave(a);
  const y = palavrasChave(b);
  if (x.size === 0 || y.size === 0) return 0;
  let comum = 0;
  for (const t of x) if (y.has(t)) comum++;
  return (2 * comum) / (x.size + y.size);
}

type ComData = { titulo: string; publicada_em: string };

/** Dois títulos tratam do mesmo fato? */
export function mesmoFato(a: ComData, b: ComData): boolean {
  const dt = Math.abs(Date.parse(a.publicada_em) - Date.parse(b.publicada_em));
  if (!(dt <= JANELA_MS)) return false;
  const tx = tickersB3(a.titulo);
  const temTicker = tx.length > 0 && tickersB3(b.titulo).some((t) => tx.includes(t));
  return semelhanca(a.titulo, b.titulo) >= (temTicker ? LIMIAR_COM_TICKER : LIMIAR);
}

/**
 * Nomes em `fonte`. Antes da coluna `outras_fontes`, o coletor juntava os portais aqui
 * ("InfoMoney · Money Times"); as notícias gravadas assim continuam valendo.
 */
export function separarFontes(fonte: string): string[] {
  return fonte
    .split(SEPARADOR_FONTES)
    .map((f) => f.trim())
    .filter(Boolean);
}

/**
 * Acrescenta um portal às outras fontes de uma notícia, sem repetir
 * (nem o portal principal, nem um que já está na lista).
 * Devolve a lista nova, ou `null` se não mudou nada.
 */
export function juntarFonte(principal: string, outras: readonly OutraFonte[], nova: OutraFonte): OutraFonte[] | null {
  if (separarFontes(principal).includes(nova.fonte)) return null;
  if (outras.some((o) => o.fonte === nova.fonte || o.url === nova.url)) return null;
  return [...outras, { fonte: nova.fonte, url: nova.url }];
}

/**
 * Separa as candidatas em: novas para inserir, fontes a acrescentar em notícias já gravadas
 * e repetidas. A mais antiga de cada grupo fica como a principal (quem deu primeiro).
 */
export function agrupar(candidatas: readonly Candidata[], existentes: readonly Existente[]): ResultadoAgrupamento {
  const urls = new Set(existentes.map((e) => e.url));
  const outrasExistentes = new Map(existentes.map((e) => [e.id, e.outras_fontes ?? []]));
  const mudaram = new Set<number>();
  const inserir: Candidata[] = [];
  // títulos de cada grupo novo (comparamos com todos, não só com a principal)
  const membros = new Map<Candidata, ComData[]>();
  let repetidas = 0;

  const ordenadas = [...candidatas].sort((a, b) => Date.parse(a.publicada_em) - Date.parse(b.publicada_em));

  for (const c of ordenadas) {
    if (urls.has(c.url)) {
      repetidas++;
      continue;
    }
    urls.add(c.url);

    const ja = existentes.find((e) => mesmoFato(e, c));
    if (ja) {
      repetidas++;
      const outras = juntarFonte(ja.fonte, outrasExistentes.get(ja.id) ?? [], c);
      if (outras) {
        outrasExistentes.set(ja.id, outras);
        mudaram.add(ja.id);
      }
      continue;
    }

    const irma = inserir.find((n) => membros.get(n)!.some((m) => mesmoFato(m, c)));
    if (irma) {
      repetidas++;
      irma.outras_fontes = juntarFonte(irma.fonte, irma.outras_fontes, c) ?? irma.outras_fontes;
      membros.get(irma)!.push(c);
      continue;
    }

    const nova = { ...c, outras_fontes: [...c.outras_fontes] };
    inserir.push(nova);
    membros.set(nova, [c]);
  }

  const atualizar = [...mudaram].map((id) => ({ id, outras_fontes: outrasExistentes.get(id)! }));

  return { inserir, atualizar, repetidas };
}
