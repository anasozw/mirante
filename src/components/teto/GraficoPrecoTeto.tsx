"use client";

import { useEffect, useRef, useState } from "react";
import { brl, dataBr } from "@/lib/formato";
import type { PontoPreco } from "./dados";

type Props = {
  pontos: readonly PontoPreco[];
  /** Teto médio atual: linha horizontal tracejada. */
  teto: number | null;
  rotulo: string;
};

const ALTURA = 260;
const M = { topo: 14, dir: 12, base: 26, esq: 68 };

/**
 * Preço do último ano com a linha do teto. Mede o próprio container
 * (ResizeObserver), porque a área de conteúdo muda quando o menu recolhe.
 */
export function GraficoPrecoTeto({ pontos, teto, rotulo }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(640);
  const [foco, setFoco] = useState<number | null>(null);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargura(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (pontos.length < 2) {
    return <div className="p-5 text-mudo">Ainda não há histórico de preço suficiente para o gráfico.</div>;
  }

  const precos = pontos.map((p) => p.preco);
  const valores = teto === null ? precos : [...precos, teto];
  let min = Math.min(...valores);
  let max = Math.max(...valores);
  const folga = (max - min) * 0.08 || max * 0.05 || 1;
  min -= folga;
  max += folga;

  const w = largura - M.esq - M.dir;
  const h = ALTURA - M.topo - M.base;
  const x = (i: number) => M.esq + (i / (pontos.length - 1)) * w;
  const y = (v: number) => M.topo + (1 - (v - min) / (max - min)) * h;
  const linha = pontos.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.preco).toFixed(1)}`).join("");
  const marcas = [0, 0.25, 0.5, 0.75, 1].map((f) => min + f * (max - min));
  const ponto = foco === null ? null : pontos[foco];

  function aoMover(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * largura;
    const i = Math.round(((px - M.esq) / w) * (pontos.length - 1));
    setFoco(Math.max(0, Math.min(pontos.length - 1, i)));
  }

  return (
    <div ref={caixa} className="relative px-1 pt-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-1 text-[13px] text-mudo" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-0.5 w-4 bg-tinta" /> Preço
        </span>
        {teto !== null && (
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-0.5 w-4 border-t-2 border-dashed border-dourado-texto" /> Teto médio {brl(teto)}
          </span>
        )}
        {ponto && (
          <span className="num ms-auto font-semibold text-tinta">
            {dataBr(ponto.ts)} · {brl(ponto.preco)}
          </span>
        )}
      </div>
      <svg
        role="img"
        aria-label={rotulo}
        width={largura}
        height={ALTURA}
        viewBox={`0 0 ${largura} ${ALTURA}`}
        className="block max-w-full touch-pan-y"
        onPointerMove={aoMover}
        onPointerLeave={() => setFoco(null)}
      >
        {marcas.map((v) => (
          <g key={v}>
            <line x1={M.esq} x2={largura - M.dir} y1={y(v)} y2={y(v)} className="stroke-linha-fina" />
            <text x={M.esq - 6} y={y(v) + 4} textAnchor="end" className="fill-mudo text-[11px]">
              {brl(v)}
            </text>
          </g>
        ))}
        <text x={M.esq} y={ALTURA - 6} className="fill-mudo text-[11px]">
          {dataBr(pontos[0].ts)}
        </text>
        <text x={largura - M.dir} y={ALTURA - 6} textAnchor="end" className="fill-mudo text-[11px]">
          {dataBr(pontos[pontos.length - 1].ts)}
        </text>
        <path d={linha} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-tinta" />
        {teto !== null && (
          <line
            x1={M.esq}
            x2={largura - M.dir}
            y1={y(teto)}
            y2={y(teto)}
            strokeWidth={2}
            strokeDasharray="6 4"
            className="stroke-dourado-texto"
          />
        )}
        {foco !== null && ponto && (
          <>
            <line x1={x(foco)} x2={x(foco)} y1={M.topo} y2={M.topo + h} className="stroke-mudo" strokeDasharray="2 3" />
            <circle cx={x(foco)} cy={y(ponto.preco)} r={4} className="fill-dourado stroke-tinta" strokeWidth={2} />
          </>
        )}
      </svg>
    </div>
  );
}
