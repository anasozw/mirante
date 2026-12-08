"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { Chip, Segmentado, type OpcaoSegmentado } from "@/components/ui";
import type { NivelImpacto, RegiaoNoticia } from "@/types";
import { FILTROS_INICIAIS, filtrarNoticias, type Filtros } from "./filtrar";
import { ListaNoticias } from "./ListaNoticias";
import { ROTULO_TEMA, TEMAS_NOTICIA } from "@/types/rotulos";
import { PARAM_REGIAO, REGIOES_NOTICIA, ROTULO_REGIAO, alternarRegiao, escreverRegioes, lerRegioes } from "./regioes";
import { useNoticias } from "./useNoticias";

type FiltrosDaTela = Omit<Filtros, "regioes">;

const OPCOES_IMPACTO: readonly OpcaoSegmentado<NivelImpacto | "todos">[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "alto", rotulo: "Alto" },
  { valor: "medio", rotulo: "Médio" },
  { valor: "baixo", rotulo: "Baixo" },
];

/**
 * Tela /noticias: busca, filtros por impacto, tema e região, e a lista ao vivo.
 * As regiões ficam na URL (`?reg=brasil,eua`), para o link guardar o filtro.
 * Usa `useSearchParams`: quem renderiza precisa estar dentro de `<Suspense>`.
 */
export function PainelNoticias() {
  const { noticias, agora, novas, carregando, erro } = useNoticias();
  const [filtrosTela, setFiltros] = useState<FiltrosDaTela>(FILTROS_INICIAIS);
  const params = useSearchParams();
  const caminho = usePathname();
  const idBusca = useId();
  const idTemas = useId();
  const idRegioes = useId();

  const regioes = useMemo(() => lerRegioes(params.get(PARAM_REGIAO)), [params]);
  const filtros: Filtros = useMemo(() => ({ ...filtrosTela, regioes }), [filtrosTela, regioes]);
  const visiveis = useMemo(() => filtrarNoticias(noticias, filtros), [noticias, filtros]);
  const mudar = (parte: Partial<FiltrosDaTela>) => setFiltros((f) => ({ ...f, ...parte }));
  const filtrando =
    filtros.busca !== "" || filtros.impacto !== "todos" || filtros.tema !== "todos" || regioes.length > 0;

  /** Troca as regiões na URL sem recarregar (o Next sincroniza `useSearchParams` com o history). */
  const mudarRegioes = (novas: readonly RegiaoNoticia[]) => {
    const p = new URLSearchParams(params.toString());
    const valor = escreverRegioes(novas);
    if (valor) p.set(PARAM_REGIAO, valor);
    else p.delete(PARAM_REGIAO);
    const busca = p.toString().replace(/%2C/gi, ",");
    window.history.replaceState(null, "", busca ? `${caminho}?${busca}` : caminho);
  };

  const limpar = () => {
    setFiltros(FILTROS_INICIAIS);
    mudarRegioes([]);
  };

  return (
    <div>
      <div className="mb-3.5 grid gap-3 min-[700px]:grid-cols-[minmax(0,1fr)_minmax(0,360px)] min-[700px]:items-end">
        <div>
          <label htmlFor={idBusca} className="mb-1.5 block font-semibold">
            Buscar
          </label>
          <input
            id={idBusca}
            type="search"
            value={filtros.busca}
            onChange={(e) => mudar({ busca: e.target.value })}
            placeholder="Título, ativo ou fonte"
            className="min-h-[46px] w-full rounded-none border-2 border-linha bg-cartao px-3 py-2 text-base"
          />
        </div>
        <Segmentado
          rotulo="Impacto"
          opcoes={OPCOES_IMPACTO}
          valor={filtros.impacto}
          aoMudar={(impacto) => mudar({ impacto })}
        />
      </div>

      <div role="group" aria-labelledby={idTemas} className="mb-3.5 flex flex-wrap gap-2">
        <span id={idTemas} className="sr-only">
          Tema
        </span>
        <Chip ativo={filtros.tema === "todos"} onClick={() => mudar({ tema: "todos" })}>
          Todos os temas
        </Chip>
        {TEMAS_NOTICIA.map((t) => (
          <Chip key={t} ativo={filtros.tema === t} onClick={() => mudar({ tema: t })}>
            {ROTULO_TEMA[t]}
          </Chip>
        ))}
      </div>

      <div role="group" aria-labelledby={idRegioes} className="mb-3.5 flex flex-wrap items-center gap-2">
        <span id={idRegioes} className="mr-1 font-semibold">
          Região
        </span>
        <Chip ativo={regioes.length === 0} onClick={() => mudarRegioes([])}>
          Todas
        </Chip>
        {REGIOES_NOTICIA.map((r) => (
          <Chip key={r} ativo={regioes.includes(r)} onClick={() => mudarRegioes(alternarRegiao(regioes, r))}>
            {ROTULO_REGIAO[r]}
          </Chip>
        ))}
      </div>

      <p className="mt-0 mb-2 text-[13px] text-mudo" aria-live="polite">
        {carregando
          ? "Carregando notícias…"
          : `${visiveis.length} ${visiveis.length === 1 ? "notícia" : "notícias"}${
              filtrando ? ` de ${noticias.length}` : ""
            }`}
      </p>

      {erro ? (
        <div role="alert" className="border-2 border-linha px-4 py-6">
          {erro} Tente recarregar a página.
        </div>
      ) : carregando ? (
        <div className="border-2 border-linha px-4 py-6 text-mudo">Carregando…</div>
      ) : (
        <ListaNoticias
          noticias={visiveis}
          agora={agora}
          novas={novas}
          vazio={
            filtrando ? (
              <>
                Nenhuma notícia com esses filtros.{" "}
                <button
                  type="button"
                  onClick={limpar}
                  className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-tinta underline"
                >
                  Limpar filtros
                </button>
              </>
            ) : (
              "Nenhuma notícia que mexe com o mercado nas últimas 24 h."
            )
          }
        />
      )}
    </div>
  );
}
