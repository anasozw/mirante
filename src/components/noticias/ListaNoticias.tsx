import type { ReactNode } from "react";
import { Selo, Variacao } from "@/components/ui";
import { haQuanto } from "@/lib/formato";
import type { Noticia } from "@/types";
import { ImpactoBarras } from "./ImpactoBarras";
import { nomesDasFontes } from "./temas";
import { rotuloTema } from "@/types/rotulos";

type Props = {
  noticias: readonly Noticia[];
  /** Agora (ms), para o "há X min". `null` antes de montar no navegador. */
  agora: number | null;
  /** Ids das notícias que chegaram pelo Realtime nesta visita (ganham o selo "Nova"). */
  novas?: ReadonlySet<number>;
  /** Variação de cada ativo, para mostrar no chip (ex.: na Cripto, a de 24 h). */
  variacoes?: Readonly<Record<string, number | null | undefined>>;
  /** Mostra o tema na linha de baixo. Padrão: true. */
  mostrarTema?: boolean;
  /** O que mostrar quando a lista está vazia. */
  vazio?: ReactNode;
  className?: string;
};

/** Link de exemplo (`*.invalid`) não vai para lugar nenhum: o título fica sem link. */
function linkReal(url: string): boolean {
  try {
    return !new URL(url).hostname.endsWith(".invalid");
  } catch {
    return false;
  }
}

/**
 * Lista de notícias no visual do protótipo: barrinhas de impacto, título com link,
 * fonte, "há X min", tema e chips dos ativos. Só exibe: quem chama filtra e ordena.
 * Funciona em Server e Client Components.
 */
export function ListaNoticias({
  noticias,
  agora,
  novas,
  variacoes,
  mostrarTema = true,
  vazio = "Nenhuma notícia.",
  className = "",
}: Props) {
  if (noticias.length === 0) {
    return <div className={`border-2 border-linha px-4 py-6 text-mudo ${className}`}>{vazio}</div>;
  }
  return (
    <ul className={`m-0 list-none border-2 border-linha p-0 ${className}`}>
      {noticias.map((n) => {
        const tema = mostrarTema ? rotuloTema(n.tema) : null;
        return (
          <li
            key={n.id}
            className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 border-t border-linha-fina px-4 py-3.5 first:border-t-0"
          >
            <ImpactoBarras impacto={n.impacto} />
            <article>
              <h3 className="m-0 mb-1 text-[17px] leading-[1.3] font-semibold">
                {novas?.has(n.id) && <Selo className="mr-2 align-[2px]">Nova</Selo>}
                {linkReal(n.url) ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {n.titulo}
                  </a>
                ) : (
                  n.titulo
                )}
              </h3>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-mudo">
                <span>{nomesDasFontes(n)}</span>
                <time dateTime={n.publicada_em}>{agora === null ? "" : haQuanto(n.publicada_em, agora)}</time>
                {tema && <span>{tema}</span>}
                {(n.ativos ?? []).map((id) => (
                  <span key={id} className="bg-realce px-2 py-0.5 text-xs font-semibold text-sobre-realce">
                    {id}
                    {variacoes && id in variacoes && (
                      <>
                        {" "}
                        <Variacao valor={variacoes[id]} casas={1} seta={false} className="font-extrabold" />
                      </>
                    )}
                  </span>
                ))}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
