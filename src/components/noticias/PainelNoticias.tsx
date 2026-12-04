"use client";

import { useId, useMemo, useState } from "react";
import { Chip, Segmentado, type OpcaoSegmentado } from "@/components/ui";
import type { NivelImpacto } from "@/types";
import { FILTROS_INICIAIS, filtrarNoticias, type Filtros } from "./filtrar";
import { ListaNoticias } from "./ListaNoticias";
import { ROTULO_TEMA, TEMAS_NOTICIA } from "@/types/rotulos";
import { useNoticias } from "./useNoticias";

const OPCOES_IMPACTO: readonly OpcaoSegmentado<NivelImpacto | "todos">[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "alto", rotulo: "Alto" },
  { valor: "medio", rotulo: "Médio" },
  { valor: "baixo", rotulo: "Baixo" },
];

/** Tela /noticias: busca, filtros por impacto e tema, e a lista ao vivo. */
export function PainelNoticias() {
  const { noticias, agora, novas, carregando, erro } = useNoticias();
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIAIS);
  const idBusca = useId();
  const idTemas = useId();

  const visiveis = useMemo(() => filtrarNoticias(noticias, filtros), [noticias, filtros]);
  const mudar = (parte: Partial<Filtros>) => setFiltros((f) => ({ ...f, ...parte }));
  const filtrando = filtros.busca !== "" || filtros.impacto !== "todos" || filtros.tema !== "todos";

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
                  onClick={() => setFiltros(FILTROS_INICIAIS)}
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
