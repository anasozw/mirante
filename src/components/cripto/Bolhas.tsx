"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { pct } from "@/lib/formato";
import estilos from "./Bolhas.module.css";
import { posicionarBolhas } from "./posicionarBolhas";

type Props = { itens: readonly CotacaoViva[] };

/** Durações e atrasos diferentes, para as bolhas não flutuarem juntas. */
const DURACOES = [6, 7.5, 8.5, 6.8, 9.2, 7.1];

/**
 * Bolhas: tamanho = variação 24 h em módulo, cor = sinal.
 * Observa o próprio container (ResizeObserver): o menu lateral recolhe sem a janela mudar.
 */
export function Bolhas({ itens }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [tamanho, setTamanho] = useState({ largura: 0, altura: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      const largura = el.clientWidth;
      const altura = el.clientHeight;
      setTamanho((t) => (t.largura === largura && t.altura === altura ? t : { largura, altura }));
    };
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const entradas = itens
    .filter((i) => i.cotacao)
    .map((i) => ({ id: i.ativo.id, variacao: i.cotacao?.var_dia ?? 0 }));
  const assinatura = entradas.map((e) => `${e.id}:${e.variacao.toFixed(2)}`).join("|");

  const posicoes = useMemo(
    () => new Map(posicionarBolhas(entradas, tamanho.largura, tamanho.altura).map((b) => [b.id, b])),
    // `assinatura` resume `entradas`: só recalcula quando a variação muda de verdade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assinatura, tamanho.largura, tamanho.altura],
  );

  return (
    <div className="@container">
      <div ref={ref} className={estilos.area}>
        <ul aria-label="Variação em 24 h de cada cripto" className="m-0 list-none p-0">
          {itens.map(({ ativo, cotacao }, i) => {
            const b = posicoes.get(ativo.id);
            if (!b || !cotacao) return null;
            const v = cotacao.var_dia ?? 0;
            return (
              <li
                key={ativo.id}
                className={`${estilos.bolha} ${v >= 0 ? estilos.sobe : estilos.cai}`}
                style={{
                  left: b.x - b.r,
                  top: b.y - b.r,
                  width: 2 * b.r,
                  height: 2 * b.r,
                  fontSize: Math.max(11, b.r / 3.2),
                  animationDuration: `${DURACOES[i % DURACOES.length]}s`,
                  animationDelay: `${-((i * 1.3) % 5)}s`,
                }}
              >
                {ativo.id}
                <span className={`${estilos.variacao} num`}>{pct(v, 1)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
