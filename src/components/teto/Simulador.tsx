"use client";

import { useId } from "react";
import { Segmentado } from "@/components/ui";
import { brl, num, pct } from "@/lib/formato";
import { margemDe, tetoDoModelo, type LinhaAcao, type Modelo } from "./calculos";
import { salvarSimulador, useSimuladorSalvo } from "./simuladorSalvo";
import { RENDIMENTO_MAX, RENDIMENTO_MIN, RENDIMENTO_PASSO, fraseFolga } from "./util";

const MODELOS = [
  { valor: "bazin", rotulo: "Bazin" },
  { valor: "graham", rotulo: "Graham" },
] as const;

type Props = {
  linhas: readonly LinhaAcao[];
  /** Página da ação: ação fixa, sem o seletor. */
  fixa?: LinhaAcao;
  /** Título acessível do bloco. */
  titulo?: string;
};

/** Simulador de preço-teto (ação + modelo + rendimento), com o resultado grande. */
export function Simulador({ linhas, fixa, titulo = "Simulador de preço-teto" }: Props) {
  const salvo = useSimuladorSalvo();
  const id = useId();
  const padrao = linhas.find((l) => l.ticker === "BBAS3") ?? linhas[0];
  const acao = fixa ?? linhas.find((l) => l.ticker === salvo.ticker) ?? padrao;
  const { modelo, rendimento } = salvo;

  if (!acao) return null;

  const teto = tetoDoModelo(acao, modelo, rendimento);
  const margem = margemDe(teto, acao.cotacao);
  const rotulo =
    modelo === "bazin" ? `Preço-teto de ${acao.ticker} a ${num(rendimento, 1)}%` : `Preço-teto de ${acao.ticker} por Graham`;

  return (
    <section aria-label={titulo} className="@container mb-[26px] border-2 border-linha">
      <div className="grid grid-cols-1 @min-[820px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-4 bg-cartao p-5">
          {fixa ? (
            <p className="m-0 font-semibold">
              Simulador · {acao.ticker} <span className="font-normal text-mudo">{acao.nome}</span>
            </p>
          ) : (
            <div>
              <label htmlFor={`${id}-acao`} className="mb-1.5 block font-semibold">
                Simular uma ação
              </label>
              <select
                id={`${id}-acao`}
                value={acao.ticker}
                onChange={(e) => salvarSimulador({ ticker: e.target.value })}
                className="min-h-[46px] w-full cursor-pointer rounded-none border-2 border-linha bg-cartao px-3 text-base text-tinta"
              >
                {linhas.map((l) => (
                  <option key={l.ticker} value={l.ticker}>
                    {l.ticker} · {l.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Segmentado<Modelo>
            rotulo="Modelo"
            opcoes={MODELOS}
            valor={modelo}
            aoMudar={(m) => salvarSimulador({ modelo: m })}
          />

          {modelo === "bazin" && (
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label htmlFor={`${id}-rend`} className="font-semibold">
                  Rendimento que você quer
                </label>
                <b className="num">{num(rendimento, 1)}%</b>
              </div>
              <input
                id={`${id}-rend`}
                type="range"
                min={RENDIMENTO_MIN}
                max={RENDIMENTO_MAX}
                step={RENDIMENTO_PASSO}
                value={rendimento}
                aria-valuetext={`${num(rendimento, 1)}% ao ano`}
                onChange={(e) => salvarSimulador({ rendimento: Number(e.target.value) })}
                className="h-10 w-full cursor-pointer"
              />
              <div className="flex justify-between text-[13px] text-mudo">
                <span>{num(RENDIMENTO_MIN, 0)}%</span>
                <span>{num(RENDIMENTO_MAX, 0)}%</span>
              </div>
            </div>
          )}
          {modelo === "graham" && (
            <p className="m-0 text-[13px] text-mudo">Graham: √(22,5 × LPA × VPA). Não depende do rendimento.</p>
          )}
        </div>

        <div aria-live="polite" className="flex flex-col justify-center gap-3 bg-marca p-5 text-sobre-marca">
          <div>
            <div className="font-semibold">{rotulo}</div>
            <div className="text-[clamp(46px,11cqw,84px)] leading-none font-extrabold whitespace-nowrap">{brl(teto)}</div>
          </div>
          <div className="grid grid-cols-3 border-t-2 border-current">
            <div className="pt-2.5">
              <span className="text-[13px]">Cotação</span>
              <b className="block text-xl whitespace-nowrap">{brl(acao.cotacao)}</b>
            </div>
            <div className="pt-2.5">
              <span className="text-[13px]">{modelo === "bazin" ? "Dividendo 12m" : "LPA · VPA"}</span>
              <b className="block text-xl whitespace-nowrap">
                {modelo === "bazin" ? brl(acao.dpa) : `${num(acao.lpa)} · ${num(acao.vpa)}`}
              </b>
            </div>
            <div className="pt-2.5">
              <span className="text-[13px]">Margem</span>
              <b className="block text-xl whitespace-nowrap">{pct(margem === null ? null : margem * 100, 1)}</b>
            </div>
          </div>
          <div className="bg-realce px-3 py-2.5 font-semibold text-sobre-realce">{fraseFolga(margem)}</div>
        </div>
      </div>
    </section>
  );
}
