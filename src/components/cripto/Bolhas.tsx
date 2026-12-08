"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogoAtivo } from "@/components/ui";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { pct } from "@/lib/formato";
import estilos from "./Bolhas.module.css";
import { variacaoNoPeriodo, type Periodo } from "./calculos";
import type { PreferenciasBolhas } from "./preferenciasBolhas";
import { posicionarBolhas } from "./posicionarBolhas";

type Props = {
  itens: readonly CotacaoViva[];
  periodo: Periodo;
  tamanho: PreferenciasBolhas["tamanho"];
};

/** Peso arredondado: variação em degraus de 0,25 ponto; valor de mercado com 2 algarismos. */
function degrau(peso: number, tamanho: PreferenciasBolhas["tamanho"]): number {
  if (!Number.isFinite(peso) || peso <= 0) return 0;
  return tamanho === "mercado" ? Number(peso.toPrecision(2)) : Math.round(peso * 4) / 4;
}

/** Durações e atrasos diferentes, para as bolhas não flutuarem juntas. */
const DURACOES = [6, 7.5, 8.5, 6.8, 9.2, 7.1];

/**
 * Bolhas: tamanho = variação do período em módulo (ou valor de mercado), cor = sinal da variação.
 * Observa o próprio container (ResizeObserver): o menu lateral recolhe sem a janela mudar.
 */
export function Bolhas({ itens, periodo, tamanho }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ largura: 0, altura: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      const largura = el.clientWidth;
      const altura = el.clientHeight;
      setArea((t) => (t.largura === largura && t.altura === altura ? t : { largura, altura }));
    };
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const entradas = itens
    .filter((i) => i.cotacao)
    .map((i) => ({
      id: i.ativo.id,
      // valor de mercado: área proporcional (raiz); variação: raio proporcional
      peso:
        tamanho === "mercado"
          ? Math.sqrt(i.cotacao?.valor_mercado ?? 0)
          : Math.abs(variacaoNoPeriodo(i.cotacao, periodo) ?? 0),
    }));
  // degraus largos: as bolhas não mudam de lugar a cada pisca de preço
  const assinatura = entradas.map((e) => `${e.id}:${degrau(e.peso, tamanho)}`).join("|");

  const posicoes = useMemo(
    () => new Map(posicionarBolhas(entradas.map((e) => ({ ...e, peso: degrau(e.peso, tamanho) })), area.largura, area.altura).map((b) => [b.id, b])),
    // `assinatura` resume `entradas`: só recalcula quando o tamanho muda de verdade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assinatura, area.largura, area.altura],
  );

  const muitas = itens.length > 50 ? estilos.cem : itens.length > 20 ? estilos.cinquenta : "";

  return (
    <div className="@container">
      <div ref={ref} className={`${estilos.area} ${muitas}`}>
        <ul aria-label={`Variação em ${periodo} de cada cripto`} className="m-0 list-none p-0">
          {itens.map(({ ativo, cotacao }, i) => {
            const b = posicoes.get(ativo.id);
            if (!b || !cotacao) return null;
            const v = variacaoNoPeriodo(cotacao, periodo);
            const texto = `${ativo.nome} (${ativo.id}): ${pct(v, 1)} em ${periodo}`;
            const fonte = Math.max(10, Math.min(22, b.r / 3));
            return (
              <li
                key={ativo.id}
                className={`${estilos.bolha} ${(v ?? 0) >= 0 ? estilos.sobe : estilos.cai}`}
                style={{
                  left: b.x - b.r,
                  top: b.y - b.r,
                  width: 2 * b.r,
                  height: 2 * b.r,
                  fontSize: fonte,
                  animationDuration: `${DURACOES[i % DURACOES.length]}s`,
                  animationDelay: `${-((i * 1.3) % 5)}s`,
                }}
              >
                <Link href={`/cripto/${encodeURIComponent(ativo.id)}`} title={texto} aria-label={texto} className={estilos.link}>
                  {b.r >= 34 && <LogoAtivo ativo={ativo} tamanho={Math.round(Math.min(32, b.r / 2.4))} />}
                  {b.r >= 15 && <span>{ativo.id}</span>}
                  {b.r >= 24 && <span className={`${estilos.variacao} num`}>{pct(v, 1)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
