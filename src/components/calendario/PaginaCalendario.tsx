"use client";

import { useMemo, useState } from "react";
import { AvisoExemplo, Bloco, Cabecalho, Chip, Segmentado, type OpcaoSegmentado } from "@/components/ui";
import { usarExemplo } from "@/dados-exemplo";
import { filtrarProventos, limitesGrade, mesDeslocado, somarDias, type FiltroTipo } from "./contas";
import { useBase, useDividendos, useHoje } from "./dados";
import { useFavoritas } from "./favoritas";
import { GradeMes } from "./GradeMes";
import { Proximos } from "./Proximos";
import { ResumoAno } from "./ResumoAno";

const OPCOES_TIPO: readonly OpcaoSegmentado<FiltroTipo>[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "dividendo", rotulo: "Dividendos" },
  { valor: "jcp", rotulo: "JCP" },
];

const DIAS_PROXIMOS = 30;

/** Conteúdo de /calendario: mês em grade, próximos 30 dias e resumo do ano de uma ação. */
export function PaginaCalendario() {
  const exemplo = usarExemplo();
  const hoje = useHoje();
  const { base, estado: estadoBase } = useBase();
  const listaFavoritas = useFavoritas();
  const favoritas = useMemo(() => new Set(listaFavoritas), [listaFavoritas]);
  const [deslocamento, setDeslocamento] = useState(0);
  const [tipo, setTipo] = useState<FiltroTipo>("todos");
  const [soFavoritas, setSoFavoritas] = useState(false);

  const mes = hoje ? mesDeslocado(hoje, deslocamento) : null;
  const ateProximos = hoje ? somarDias(hoje, DIAS_PROXIMOS) : null;
  const grade = useDividendos(mes ? limitesGrade(mes) : null);
  const proximos = useDividendos(hoje && ateProximos ? { de: hoje, ate: ateProximos } : null);

  const filtros = { tipo, favoritas: soFavoritas ? favoritas : null };
  const vazio =
    soFavoritas && favoritas.size === 0
      ? "Nenhuma favorita ainda: toque na estrela ☆ de uma ação para marcar."
      : soFavoritas || tipo !== "todos"
        ? "Nenhum provento com esses filtros."
        : "Nenhum provento com data com neste período.";

  return (
    <>
      <Cabecalho titulo="Calendário de proventos">
        {exemplo ? (
          <AvisoExemplo texto="Dados de exemplo · não é recomendação" />
        ) : (
          <span className="text-[13px] text-mudo">Não é recomendação</span>
        )}
      </Cabecalho>
      <p className="mt-0 mb-4 max-w-[70ch] text-mudo">
        <strong className="text-tinta">Data com</strong>: quem tiver a ação no fim desse dia recebe o provento,
        mesmo que venda depois; quem comprar a partir do dia seguinte, não.
      </p>

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Segmentado rotulo="Tipo" opcoes={OPCOES_TIPO} valor={tipo} aoMudar={setTipo} className="min-w-[16rem]" />
        <Chip ativo={soFavoritas} onClick={() => setSoFavoritas(!soFavoritas)}>
          <span aria-hidden="true">{soFavoritas ? "★" : "☆"}</span> Só favoritas
          {favoritas.size > 0 && <span className="num"> ({favoritas.size})</span>}
        </Chip>
      </div>

      {estadoBase === "erro" && (
        <Bloco className="mb-5 p-4">Não foi possível carregar as ações agora. Tente recarregar a página.</Bloco>
      )}

      {!hoje || !mes || !ateProximos ? (
        <Bloco className="p-5 text-mudo">Carregando o calendário…</Bloco>
      ) : (
        <>
          <div className="@container">
            <div className="grid items-start gap-5 @4xl:grid-cols-[minmax(0,1fr)_18rem]">
              <GradeMes
                mes={mes}
                hoje={hoje}
                lista={filtrarProventos(grade.lista, filtros)}
                estado={grade.estado}
                base={base}
                favoritas={favoritas}
                vazio={vazio}
                aoAndar={(n) => setDeslocamento((d) => d + n)}
                aoHoje={() => setDeslocamento(0)}
              />
              <Proximos
                ate={ateProximos}
                lista={filtrarProventos(proximos.lista, filtros)}
                estado={proximos.estado}
                base={base}
                favoritas={favoritas}
                vazio={vazio}
              />
            </div>
          </div>
          <ResumoAno base={base} hoje={hoje} favoritas={listaFavoritas} tipo={tipo} />
        </>
      )}
    </>
  );
}
