"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { num, pct } from "@/lib/formato";
import {
  DESLOCAMENTO_BRASILIA,
  caminhoArea,
  caminhoLinha,
  eixoValores,
  escalaLinear,
  extremos,
  indiceMaisProximo,
  marcasTempo,
  textoData,
  variacaoIntervalo,
  type PontoGrafico,
} from "@/components/ui/grafico";
import { marcasLog } from "./calculos";

type LinhaExtra = {
  /** Nome na legenda e no tooltip (ex.: "Teto médio", "Média 200 dias"). */
  rotulo: string;
  /** Um valor fixo (linha reta, ex.: o teto) ou uma série (ex.: média móvel). */
  valor: number | readonly PontoGrafico[];
};

type Props = {
  /** Pontos em ordem de data (`pontosDiarios`, `pontosHistorico`). */
  pontos: readonly PontoGrafico[];
  /** Descrição para leitores de tela (ex.: "Preço de PETR4 no último ano"). */
  rotulo: string;
  /** Altura em px. Padrão: 260. */
  altura?: number;
  /** Pinta a área sob a linha. */
  area?: boolean;
  /** Linha tracejada dourada (média, teto). */
  linhaExtra?: LinhaExtra;
  /** Formata valores (eixo, tooltip, diferença). Padrão: `num(v, 2)`. */
  formatar?: (v: number) => string;
  /** Pontos de `historico_diario` (datas sem horário). Padrão: horários em Brasília. */
  diario?: boolean;
  /** Escala logarítmica no eixo dos valores (só valores > 0). */
  log?: boolean;
  className?: string;
};

const MARGEM = { topo: 12, base: 26, esquerda: 4 };

const formatarPadrao = (v: number) => num(v, 2);

/** Largura do eixo dos valores (à direita), pelo maior rótulo: ~6,6 px por caractere a 11 px. */
function larguraEixo(rotulos: readonly string[]): number {
  const maior = rotulos.reduce((m, r) => Math.max(m, r.length), 0);
  return Math.max(44, Math.ceil(maior * 6.6) + 14);
}

/**
 * Cópia do `GraficoLinha` (`@/components/ui`) com a opção `log` (escala logarítmica).
 * Temporária: quando o `GraficoLinha` ganhar `log` (pedido no PENDENCIAS.md), apague este arquivo.
 *
 * Gráfico de linha em SVG que mede o próprio container (`ResizeObserver`).
 * Eixo de datas, tooltip ao passar o mouse, área e linha extra opcionais.
 * **Arrastar** sobre o gráfico seleciona um intervalo e mostra a variação entre as
 * duas datas (em % e em valor). Teclado: ←/→ movem o cursor, Shift+←/→ seleciona, Esc limpa.
 * A linha é verde se o período subiu e vermelha se caiu.
 */
export function GraficoEscala({
  pontos,
  rotulo,
  altura = 260,
  area = false,
  linhaExtra,
  formatar = formatarPadrao,
  diario = false,
  log = false,
  className = "",
}: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(0);
  const [cursor, setCursor] = useState<number | null>(null);
  const [selecao, setSelecao] = useState<{ a: number; b: number } | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const idGradiente = `grad-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setLargura(el.clientWidth);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // pontos mudaram (outro período, outro ativo): cursor e seleção antigos não valem mais
  const [pontosAnteriores, setPontosAnteriores] = useState(pontos);
  if (pontosAnteriores !== pontos) {
    setPontosAnteriores(pontos);
    setCursor(null);
    setSelecao(null);
  }

  const extraSerie = linhaExtra && typeof linhaExtra.valor !== "number" ? linhaExtra.valor : null;
  const extraFixo = linhaExtra && typeof linhaExtra.valor === "number" ? linhaExtra.valor : null;

  const geo = useMemo(() => {
    if (pontos.length === 0 || largura === 0) return null;
    const ext = extremos(
      pontos.map((p) => p.v),
      extraSerie ? extraSerie.map((p) => p.v) : [],
      extraFixo !== null ? [extraFixo] : [],
    );
    if (!ext) return null;
    const quantas = Math.max(2, Math.floor(altura / 60));
    const usarLog = log && ext[0] > 0;
    let marcas: number[];
    let y: (v: number) => number;
    if (usarLog) {
      const [a, b] = [Math.log10(ext[0]), Math.log10(ext[1])];
      const folga = (b - a) * 0.08 || 0.01;
      const yLog = escalaLinear([a - folga, b + folga], [altura - MARGEM.base, MARGEM.topo]);
      y = (v) => yLog(Math.log10(Math.max(v, ext[0] / 10)));
      marcas = marcasLog(10 ** (a - folga), 10 ** (b + folga), quantas + 1);
      if (marcas.length < 2) marcas = eixoValores(ext[0], ext[1], quantas).marcas.filter((m) => m > 0);
    } else {
      const eixo = eixoValores(ext[0], ext[1], quantas);
      marcas = eixo.marcas;
      y = escalaLinear(eixo.dominio, [altura - MARGEM.base, MARGEM.topo]);
    }
    const direita = larguraEixo(marcas.map(formatar));
    const t0 = pontos[0].t;
    const t1 = pontos[pontos.length - 1].t;
    const x = escalaLinear([t0, t1], [MARGEM.esquerda, largura - direita]);
    const datas = marcasTempo(t0, t1, Math.max(2, Math.floor((largura - direita) / 90)), diario ? 0 : DESLOCAMENTO_BRASILIA);
    return { x, y, marcas, datas, t0, t1, direita };
  }, [pontos, largura, altura, extraSerie, extraFixo, diario, formatar, log]);

  const sobe = pontos.length > 1 && pontos[pontos.length - 1].v >= pontos[0].v;
  const variacao = selecao && selecao.a !== selecao.b ? variacaoIntervalo(pontos, selecao.a, selecao.b) : null;
  const resumo = pontos.length > 1 ? variacaoIntervalo(pontos, 0, pontos.length - 1) : null;

  function indiceDoEvento(e: PointerEvent<SVGRectElement>): number {
    if (!geo) return -1;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left + MARGEM.esquerda;
    const frac = (px - MARGEM.esquerda) / (largura - geo.direita - MARGEM.esquerda);
    return indiceMaisProximo(pontos, geo.t0 + Math.max(0, Math.min(1, frac)) * (geo.t1 - geo.t0));
  }

  function aoApertar(e: PointerEvent<SVGRectElement>) {
    if (e.button !== 0) return;
    const i = indiceDoEvento(e);
    if (i < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastando(true);
    setSelecao({ a: i, b: i });
    setCursor(i);
  }

  function aoMover(e: PointerEvent<SVGRectElement>) {
    const i = indiceDoEvento(e);
    if (i < 0) return;
    setCursor(i);
    if (arrastando) setSelecao((s) => (s ? { ...s, b: i } : s));
  }

  function aoSoltar() {
    setArrastando(false);
    setSelecao((s) => (s && s.a === s.b ? null : s));
  }

  function aoTeclar(e: KeyboardEvent<SVGSVGElement>) {
    if (pontos.length === 0) return;
    if (e.key === "Escape") {
      setSelecao(null);
      return;
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const atual = cursor ?? pontos.length - 1;
    const passo = Math.max(1, Math.round(pontos.length / 50));
    const prox = Math.max(0, Math.min(pontos.length - 1, atual + (e.key === "ArrowLeft" ? -passo : passo)));
    setCursor(prox);
    if (e.shiftKey) setSelecao((s) => ({ a: s?.a ?? atual, b: prox }));
    else setSelecao(null);
  }

  const comSinal = (v: number) => (v > 0 ? `+${formatar(v)}` : formatar(v));
  const pontoCursor = cursor !== null ? pontos[cursor] : undefined;
  const extraNoCursor =
    pontoCursor && extraSerie && extraSerie.length > 0
      ? extraSerie[indiceMaisProximo(extraSerie, pontoCursor.t)]?.v
      : extraFixo ?? undefined;

  return (
    <div className={className}>
      <div ref={caixa} className="relative w-full select-none" style={{ height: altura }}>
        {geo && (
          <svg
            width={largura}
            height={altura}
            role="img"
            aria-label={
              resumo
                ? `${rotulo}: de ${formatar(resumo.inicio.v)} em ${textoData(resumo.inicio.t, diario)} a ${formatar(resumo.fim.v)} em ${textoData(resumo.fim.t, diario)} (${pct(resumo.pct)})`
                : rotulo
            }
            tabIndex={0}
            onKeyDown={aoTeclar}
            onBlur={() => setCursor(null)}
            className={`block touch-pan-y outline-none focus-visible:outline-2 focus-visible:outline-dourado ${sobe ? "text-sobe" : "text-cai"}`}
          >
            <defs>
              <linearGradient id={idGradiente} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
                <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
              </linearGradient>
            </defs>

            {/* grade e eixo dos valores (à direita) */}
            {geo.marcas.map((m) => (
              <g key={m}>
                <line
                  x1={MARGEM.esquerda}
                  x2={largura - geo.direita}
                  y1={geo.y(m)}
                  y2={geo.y(m)}
                  className="stroke-linha-fina"
                  strokeWidth={1}
                />
                <text x={largura - geo.direita + 8} y={geo.y(m) + 4} className="num fill-mudo text-[11px]">
                  {formatar(m)}
                </text>
              </g>
            ))}

            {/* eixo das datas */}
            <line
              x1={MARGEM.esquerda}
              x2={largura - geo.direita}
              y1={altura - MARGEM.base}
              y2={altura - MARGEM.base}
              className="stroke-linha"
              strokeWidth={2}
            />
            {geo.datas.map((d) => (
              <text key={d.t} x={geo.x(d.t)} y={altura - 8} textAnchor="middle" className="num fill-mudo text-[11px]">
                {d.texto}
              </text>
            ))}

            {/* intervalo selecionado */}
            {selecao && selecao.a !== selecao.b && (
              <rect
                x={Math.min(geo.x(pontos[selecao.a].t), geo.x(pontos[selecao.b].t))}
                width={Math.abs(geo.x(pontos[selecao.b].t) - geo.x(pontos[selecao.a].t))}
                y={MARGEM.topo}
                height={altura - MARGEM.base - MARGEM.topo}
                className="fill-dourado"
                opacity={0.18}
              />
            )}

            {area && pontos.length > 1 && (
              <path d={caminhoArea(pontos, geo.x, geo.y, altura - MARGEM.base)} fill={`url(#${idGradiente})`} />
            )}
            {extraFixo !== null && (
              <line
                x1={MARGEM.esquerda}
                x2={largura - geo.direita}
                y1={geo.y(extraFixo)}
                y2={geo.y(extraFixo)}
                className="stroke-dourado"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
            {extraSerie && extraSerie.length > 1 && (
              <path
                d={caminhoLinha(extraSerie, geo.x, geo.y)}
                fill="none"
                className="stroke-dourado"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
            <path
              d={caminhoLinha(pontos, geo.x, geo.y)}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinejoin="round"
            />

            {/* cursor */}
            {pontoCursor && (
              <g>
                <line
                  x1={geo.x(pontoCursor.t)}
                  x2={geo.x(pontoCursor.t)}
                  y1={MARGEM.topo}
                  y2={altura - MARGEM.base}
                  className="stroke-tinta"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <circle cx={geo.x(pontoCursor.t)} cy={geo.y(pontoCursor.v)} r={4} className="fill-fundo" stroke="currentColor" strokeWidth={2} />
              </g>
            )}

            {/* área que recebe o mouse e o dedo */}
            <rect
              x={MARGEM.esquerda}
              y={0}
              width={Math.max(0, largura - geo.direita - MARGEM.esquerda)}
              height={altura - MARGEM.base}
              fill="transparent"
              className="cursor-crosshair"
              onPointerDown={aoApertar}
              onPointerMove={aoMover}
              onPointerUp={aoSoltar}
              onPointerCancel={aoSoltar}
              onPointerLeave={() => !arrastando && setCursor(null)}
            />
          </svg>
        )}

        {/* tooltip */}
        {geo && pontoCursor && !variacao && (
          <div
            className="pointer-events-none absolute top-1 z-10 border-2 border-linha bg-cartao px-2 py-1 text-[13px] whitespace-nowrap"
            style={posicaoCaixa(geo.x(pontoCursor.t), largura)}
          >
            <div className="text-mudo">{textoData(pontoCursor.t, diario)}</div>
            <div className="num font-bold">{formatar(pontoCursor.v)}</div>
            {linhaExtra && extraNoCursor !== undefined && (
              <div className="num text-mudo">
                {linhaExtra.rotulo}: {formatar(extraNoCursor)}
              </div>
            )}
          </div>
        )}

        {/* resultado da seleção */}
        {geo && variacao && (
          <div
            className="pointer-events-none absolute top-1 z-10 border-2 border-linha bg-cartao px-2 py-1 text-[13px] whitespace-nowrap"
            style={posicaoCaixa((geo.x(variacao.inicio.t) + geo.x(variacao.fim.t)) / 2, largura)}
          >
            <div className="text-mudo">
              {textoData(variacao.inicio.t, diario)} → {textoData(variacao.fim.t, diario)}
            </div>
            <div className={`num font-bold ${variacao.diferenca >= 0 ? "text-sobe" : "text-cai"}`}>
              {pct(variacao.pct)} · {comSinal(variacao.diferenca)}
            </div>
          </div>
        )}
        {pontos.length === 0 && (
          <p className="m-0 grid h-full place-items-center text-mudo">Sem dados para o gráfico.</p>
        )}
      </div>

      {linhaExtra && (
        <p className="m-0 mt-1 flex items-center gap-2 text-[13px] text-mudo">
          <svg width="22" height="6" aria-hidden="true">
            <line x1="0" x2="22" y1="3" y2="3" className="stroke-dourado" strokeWidth={2} strokeDasharray="6 4" />
          </svg>
          {linhaExtra.rotulo}
        </p>
      )}
      {/* para leitores de tela: o resultado da seleção */}
      <p className="sr-only" aria-live="polite">
        {variacao
          ? `De ${textoData(variacao.inicio.t, diario)} a ${textoData(variacao.fim.t, diario)}: ${pct(variacao.pct)}, ${comSinal(variacao.diferenca)}`
          : ""}
      </p>
    </div>
  );
}

/** Caixa centrada em `x`, sem sair do gráfico. */
function posicaoCaixa(x: number, largura: number): { left?: number; right?: number; transform?: string } {
  if (x < 80) return { left: 0 };
  if (x > largura - 140) return { right: 0 };
  return { left: x, transform: "translateX(-50%)" };
}
