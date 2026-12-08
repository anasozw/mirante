"use client";

import { useMemo, useState } from "react";
import { GraficoLinha, Segmentado, pontosDiarios } from "@/components/ui";
import { brl } from "@/lib/formato";
import type { PontoDiario } from "@/types";
import { PERIODOS, recortarPeriodo, type Periodo } from "./contas";

type Props = {
  ticker: string;
  diario: readonly PontoDiario[];
  /** Teto médio de hoje: linha dourada tracejada. */
  teto: number | null;
};

/** Preço diário (1M, 6M, 1A, 5A; 1A por padrão) com a linha do teto médio. */
export function GraficoAcao({ ticker, diario, teto }: Props) {
  const [periodo, setPeriodo] = useState<Periodo>("1A");
  const todos = useMemo(() => pontosDiarios(diario), [diario]);
  const pontos = useMemo(() => recortarPeriodo(todos, periodo), [todos, periodo]);

  return (
    <div className="p-3">
      <Segmentado
        rotulo="Período do gráfico"
        esconderRotulo
        opcoes={PERIODOS}
        valor={periodo}
        aoMudar={setPeriodo}
        className="mb-3 max-w-[320px]"
      />
      {pontos.length < 2 ? (
        <p className="m-0 py-8 text-center text-mudo">Ainda não há histórico diário suficiente para o gráfico.</p>
      ) : (
        <GraficoLinha
          pontos={pontos}
          diario
          area
          formatar={(v) => brl(v)}
          linhaExtra={teto === null ? undefined : { rotulo: "Teto médio", valor: teto }}
          rotulo={`Preço de ${ticker} (${periodo}) comparado ao teto médio de ${brl(teto)}`}
        />
      )}
    </div>
  );
}
