"use client";

import { useMemo, useState } from "react";
import { AvisoExemplo, GraficoLinha, Segmentado, pontosDiarios } from "@/components/ui";
import { num } from "@/lib/formato";
import type { Ativo } from "@/types/banco";
import { BandeirasAtivo } from "./Bandeira";
import { PERIODOS, recortarPeriodo, useHistoricoDiario, type Periodo } from "./useHistoricoDiario";

type Props = {
  ativo: Ativo;
  /** id do painel (o cartão aponta para ele com `aria-controls`). */
  id: string;
  aoFechar: () => void;
};

/** Gráfico do ativo escolhido nos cartões do topo (`historico_diario`, 1M a 5A). */
export function PainelGrafico({ ativo, id, aoFechar }: Props) {
  const [periodo, setPeriodo] = useState<Periodo>("1A");
  const { pontos, estado, exemplo } = useHistoricoDiario(ativo.id);
  const serie = useMemo(() => pontosDiarios(recortarPeriodo(pontos, periodo)), [pontos, periodo]);
  const formatar = useMemo(() => (v: number) => num(v, ativo.casas), [ativo.casas]);

  return (
    <section id={id} aria-label={`Gráfico de ${ativo.nome}`} className="mt-3 border-2 border-linha p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 flex items-center gap-2 text-lg font-extrabold">
          <BandeirasAtivo id={ativo.id} altura={14} />
          {ativo.nome}
          {ativo.tipo === "cripto" && <span className="text-sm font-normal text-mudo">US$</span>}
          {exemplo && <AvisoExemplo />}
        </h2>
        <div className="flex items-center gap-2">
          <Segmentado
            rotulo="Período"
            esconderRotulo
            opcoes={PERIODOS}
            valor={periodo}
            aoMudar={setPeriodo}
            className="w-56"
          />
          <button
            type="button"
            onClick={aoFechar}
            className="min-h-11 cursor-pointer border-2 border-linha bg-cartao px-3 font-semibold text-tinta"
          >
            Fechar
          </button>
        </div>
      </div>
      {estado === "carregando" ? (
        <p className="m-0 grid h-[260px] place-items-center text-mudo">Carregando o histórico…</p>
      ) : serie.length < 2 ? (
        <p className="m-0 grid h-[260px] place-items-center text-center text-mudo">
          {estado === "erro" ? "Não foi possível carregar o histórico agora." : "Ainda sem histórico diário deste ativo."}
        </p>
      ) : (
        <GraficoLinha
          pontos={serie}
          rotulo={`Fechamento diário de ${ativo.nome}, período ${periodo}`}
          area
          diario
          formatar={formatar}
        />
      )}
      <p className="mt-2 mb-0 text-[13px] text-mudo">Um fechamento por dia. Arraste sobre o gráfico para ver a variação entre duas datas.</p>
    </section>
  );
}
