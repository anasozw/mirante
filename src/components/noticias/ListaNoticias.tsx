import Link from "next/link";
import type { ReactNode } from "react";
import { Selo, Variacao } from "@/components/ui";
import { haQuanto } from "@/lib/formato";
import { ROTULO_IMPACTO, type Noticia } from "@/types";
import { rotuloTema } from "@/types/rotulos";
import { ImpactoBarras } from "./ImpactoBarras";
import { linkDoAtivo, linkReal } from "./links";
import { OutrasFontes } from "./OutrasFontes";
import { ROTULO_REGIAO, regioesDa } from "./regioes";

type Props = {
  noticias: readonly Noticia[];
  /** Agora (ms), para o "há X min". `null` antes de montar no navegador. */
  agora: number | null;
  /** Ids das notícias que chegaram pelo Realtime nesta visita (ganham o selo "Nova"). */
  novas?: ReadonlySet<number>;
  /** Variação de cada ativo, para mostrar no chip (ex.: na Cripto, a de 24 h). */
  variacoes?: Readonly<Record<string, number | null | undefined>>;
  /** Mostra o tema na linha de etiquetas. Padrão: true. */
  mostrarTema?: boolean;
  /** Mostra a região na linha de etiquetas. Padrão: true. */
  mostrarRegiao?: boolean;
  /** O que mostrar quando a lista está vazia. */
  vazio?: ReactNode;
  className?: string;
};

const SEPARADOR = <span aria-hidden="true">·</span>;

/** Selo do idioma: "traduzido" (com o título original no tooltip) ou "em inglês". */
function SeloIdioma({ n }: { n: Noticia }) {
  const classe = "border border-linha px-1.5 py-px text-[11px] font-semibold uppercase tracking-wide text-tinta";
  if (n.titulo_original) {
    return (
      <span className={classe} title={`Original: ${n.titulo_original}`}>
        traduzido
      </span>
    );
  }
  if (n.idioma && n.idioma !== "pt") return <span className={classe}>em inglês</span>;
  return null;
}

/**
 * Lista de notícias: título com link; etiquetas (impacto em barrinhas e palavra, fonte,
 * "há X min", tema, região, idioma); "AFETA" com os chips dos ativos (links para a página
 * de cada um) e "Também publicado por N veículos". Só exibe: quem chama filtra e ordena.
 * Funciona em Server e Client Components.
 */
export function ListaNoticias({
  noticias,
  agora,
  novas,
  variacoes,
  mostrarTema = true,
  mostrarRegiao = true,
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
        const regioes = mostrarRegiao ? regioesDa(n).map((r) => ROTULO_REGIAO[r]).join(" · ") : null;
        const ativos = n.ativos ?? [];
        return (
          <li key={n.id} className="border-t border-linha-fina px-4 py-3.5 first:border-t-0">
            <article>
              <h3 className="m-0 mb-1.5 text-[17px] leading-[1.3] font-semibold">
                {novas?.has(n.id) && <Selo className="mr-2 align-[2px]">Nova</Selo>}
                {linkReal(n.url) ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {n.titulo}
                  </a>
                ) : (
                  n.titulo
                )}
              </h3>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-mudo">
                <span className="flex items-center gap-1.5 font-semibold text-tinta">
                  <ImpactoBarras impacto={n.impacto} />
                  {ROTULO_IMPACTO[n.impacto]}
                </span>
                {SEPARADOR}
                <span>{n.fonte}</span>
                {agora !== null && (
                  <>
                    {SEPARADOR}
                    <time dateTime={n.publicada_em}>{haQuanto(n.publicada_em, agora)}</time>
                  </>
                )}
                {tema && (
                  <>
                    {SEPARADOR}
                    <span>{tema}</span>
                  </>
                )}
                {regioes && (
                  <>
                    {SEPARADOR}
                    <span>{regioes}</span>
                  </>
                )}
                <SeloIdioma n={n} />
              </div>
              {ativos.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-bold tracking-wider text-mudo">AFETA</span>
                  {ativos.map((id) => (
                    <Link
                      key={id}
                      href={linkDoAtivo(id)}
                      className="bg-realce px-2 py-0.5 text-xs font-semibold text-sobre-realce hover:underline"
                    >
                      {id}
                      {variacoes && id in variacoes && (
                        <>
                          {" "}
                          <Variacao valor={variacoes[id]} casas={1} seta={false} className="font-extrabold" />
                        </>
                      )}
                    </Link>
                  ))}
                </div>
              )}
              <OutrasFontes fontes={n.outras_fontes ?? []} />
            </article>
          </li>
        );
      })}
    </ul>
  );
}
