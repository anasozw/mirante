"use client";

import { useMemo, useState } from "react";
import { Chip, Segmentado, Variacao } from "@/components/ui";
import { pontosDiarios, variacaoIntervalo } from "@/components/ui/grafico";
import { brl, usd } from "@/lib/formato";
import type { PontoDiario } from "@/types/banco";
import { PERIODOS, ROTULO_PERIODO, casasPreco, converterParaBrl, mediaMovel, recortarPeriodo, type Periodo } from "./calculos";
import { GraficoEscala } from "./GraficoEscala";

type Moeda = "USD" | "BRL";

type Props = {
  id: string;
  nome: string;
  diario: readonly PontoDiario[];
  cambio: readonly PontoDiario[];
  /** USDBRL de agora (para os dias sem câmbio no histórico). */
  taxaAtual: number | null;
};

const OPCOES_PERIODO = PERIODOS.map((p) => ({ valor: p, rotulo: ROTULO_PERIODO[p] }));
const OPCOES_MOEDA = [
  { valor: "USD", rotulo: "US$" },
  { valor: "BRL", rotulo: "R$" },
] as const;

/** Aba "Gráfico": preço por dia, períodos, US$/R$, média de 200 dias, escala log e arrastar. */
export function AbaGrafico({ id, nome, diario, cambio, taxaAtual }: Props) {
  const [periodo, setPeriodo] = useState<Periodo>("1A");
  const [moeda, setMoeda] = useState<Moeda>("USD");
  const [media, setMedia] = useState(false);
  const [log, setLog] = useState(false);

  const emBrl = moeda === "BRL" && taxaAtual !== null;
  const todos = useMemo(() => {
    const usdPontos = pontosDiarios(diario);
    return emBrl ? converterParaBrl(usdPontos, pontosDiarios(cambio), taxaAtual ?? 1) : usdPontos;
  }, [diario, cambio, emBrl, taxaAtual]);
  const pontos = useMemo(() => recortarPeriodo(todos, periodo), [todos, periodo]);
  // a média é calculada na série toda, para já existir no começo do período
  const linhaMedia = useMemo(() => {
    if (!media || pontos.length === 0) return undefined;
    const inicio = pontos[0].t;
    return { rotulo: "Média de 200 dias", valor: mediaMovel(todos, 200).filter((p) => p.t >= inicio) };
  }, [media, todos, pontos]);

  const casas = casasPreco(pontos.at(-1)?.v);
  const formatar = useMemo(() => (emBrl ? (v: number) => brl(v, casas) : (v: number) => usd(v, casas)), [emBrl, casas]);
  const resumo = pontos.length > 1 ? variacaoIntervalo(pontos, 0, pontos.length - 1) : null;
  const diasDisponiveis = diario.length;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <Segmentado rotulo="Período" esconderRotulo opcoes={OPCOES_PERIODO} valor={periodo} aoMudar={setPeriodo} className="min-w-[260px] flex-1 sm:flex-none" />
        <Segmentado rotulo="Moeda" esconderRotulo opcoes={OPCOES_MOEDA} valor={moeda} aoMudar={setMoeda} className="w-[120px]" />
        <Chip ativo={media} onClick={() => setMedia((m) => !m)}>
          Média 200 dias
        </Chip>
        <Chip ativo={log} onClick={() => setLog((l) => !l)}>
          Escala log
        </Chip>
      </div>

      <div className="border-2 border-linha p-3">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[13px] text-mudo">Arraste no gráfico para ver a variação de um intervalo.</span>
          {resumo && (
            <span className="text-[15px] font-semibold">
              {ROTULO_PERIODO[periodo]}: <Variacao valor={resumo.pct} />
            </span>
          )}
        </div>
        <GraficoEscala
          pontos={pontos}
          rotulo={`Preço de ${nome} (${id}) em ${emBrl ? "reais" : "dólares"}`}
          altura={320}
          area
          diario
          log={log}
          formatar={formatar}
          linhaExtra={linhaMedia}
        />
        <p className="m-0 mt-2 text-[13px] text-mudo">
          {diasDisponiveis === 0 ? "O histórico diário é guardado só para as 20 maiores criptos." : "Um fechamento por dia (UTC)."}
          {diasDisponiveis > 0 && diasDisponiveis < 400 && " O histórico disponível vai até 1 ano atrás (limite da fonte gratuita)."}
          {emBrl && " Em R$ pelo dólar de cada dia (sem o dólar do dia, pelo de hoje)."}
          {media && mediaMovel(todos, 200).length === 0 && " Ainda não há 200 dias para a média."}
        </p>
      </div>
    </div>
  );
}
