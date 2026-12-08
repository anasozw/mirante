"use client";

import { useState } from "react";
import { dataBr } from "@/lib/formato";
import type { Dividendo } from "@/types";
import { BotaoNav, ChipProvento, LinhaProvento } from "./partes";
import { DIAS_SEMANA, agruparPorDia, diaDaSemana, mesDeslocado, numeroDia, semanasDoMes, tituloMes, type Mes } from "./contas";
import type { Base, Estado } from "./dados";

const CHIPS_POR_DIA = 3;

type Props = {
  mes: Mes;
  hoje: string;
  lista: readonly Dividendo[];
  estado: Estado;
  base: Base | null;
  favoritas: ReadonlySet<string>;
  /** Mensagem no lugar da lista vazia (ex.: filtro de favoritas sem nenhuma marcada). */
  vazio: string;
  aoAndar: (meses: number) => void;
  aoHoje: () => void;
};

/**
 * Mês em grade, como um calendário de parede (cada dia com os chips das ações com
 * data com nele). Em container estreito (celular), vira uma lista por dia.
 */
export function GradeMes({ mes, hoje, lista, estado, base, favoritas, vazio, aoAndar, aoHoje }: Props) {
  const [diaAberto, setDiaAberto] = useState<string | null>(null);
  const porDia = agruparPorDia(lista);
  const semanas = semanasDoMes(mes);
  const diasComProvento = semanas
    .flat()
    .filter((c) => c.doMes && porDia.has(c.dia))
    .map((c) => c.dia);
  const aberto = diaAberto && porDia.has(diaAberto) ? diaAberto : null;
  const atual = mesDeslocado(hoje, 0);
  const mesDeHoje = atual.ano === mes.ano && atual.mes === mes.mes;

  return (
    <section className="@container min-w-0 border-2 border-linha" aria-busy={estado === "carregando"}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-linha px-3 py-2">
        <h2 className="m-0 text-lg font-extrabold first-letter:uppercase" aria-live="polite">
          {tituloMes(mes)}
        </h2>
        <div className="flex gap-1.5">
          <BotaoNav rotulo="Mês anterior" onClick={() => aoAndar(-1)}>
            <span aria-hidden="true">‹</span>
          </BotaoNav>
          <BotaoNav onClick={aoHoje} disabled={mesDeHoje}>
            Hoje
          </BotaoNav>
          <BotaoNav rotulo="Mês seguinte" onClick={() => aoAndar(1)}>
            <span aria-hidden="true">›</span>
          </BotaoNav>
        </div>
      </header>

      {estado === "erro" && <p className="m-0 p-4">Não foi possível carregar os proventos agora. Tente recarregar a página.</p>}
      {estado === "carregando" && <p className="m-0 px-3 pt-2 text-[13px] text-mudo">Carregando os proventos…</p>}

      {/* Grade: container largo */}
      <div className="hidden @min-[520px]:block">
        <div className="grid grid-cols-7 border-b border-linha-fina text-center text-[12px] font-semibold text-mudo uppercase">
          {DIAS_SEMANA.map((d) => (
            <span key={d} className="py-1.5">
              {d}
            </span>
          ))}
        </div>
        {semanas.map((semana) => (
          <div key={semana[0].dia} className="grid grid-cols-7">
            {semana.map(({ dia, doMes }) => {
              const doDia = porDia.get(dia) ?? [];
              const ehHoje = dia === hoje;
              const sobra = doDia.length - CHIPS_POR_DIA;
              return (
                <div
                  key={dia}
                  className={`min-h-24 min-w-0 border-r border-b border-linha-fina p-1 last:border-r-0 ${
                    doMes ? "" : "bg-suave opacity-60"
                  }`}
                >
                  <span
                    className={`num mb-1 inline-grid min-w-6 place-items-center px-1 text-[13px] font-semibold ${
                      ehHoje ? "bg-marca text-sobre-marca" : doMes ? "text-tinta" : "text-mudo"
                    }`}
                  >
                    <span className="sr-only">
                      {dataBr(dia)}
                      {ehHoje ? ", hoje" : ""}:{" "}
                    </span>
                    <span aria-hidden="true">{numeroDia(dia)}</span>
                  </span>
                  <ul className="m-0 grid list-none gap-1 p-0">
                    {doDia.slice(0, CHIPS_POR_DIA).map((p) => (
                      <li key={`${p.ativo_id}-${p.tipo}`}>
                        <ChipProvento provento={p} base={base} />
                      </li>
                    ))}
                  </ul>
                  {sobra > 0 && (
                    <button
                      type="button"
                      onClick={() => setDiaAberto(aberto === dia ? null : dia)}
                      aria-expanded={aberto === dia}
                      className="mt-1 w-full cursor-pointer border-0 bg-transparent p-0 text-left text-[12px] font-semibold text-dourado-texto"
                    >
                      +{sobra} {sobra === 1 ? "outra" : "outras"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        {aberto && (
          <div className="border-t-2 border-linha p-3">
            <h3 className="m-0 mb-1 text-base font-extrabold">
              {diaDaSemana(aberto)}, <span className="num">{dataBr(aberto)}</span>
            </h3>
            <ul className="m-0 list-none p-0">
              {(porDia.get(aberto) ?? []).map((p) => (
                <LinhaProvento
                  key={`${p.ativo_id}-${p.tipo}`}
                  provento={p}
                  base={base}
                  favorita={favoritas.has(p.ativo_id)}
                />
              ))}
            </ul>
          </div>
        )}
        {estado === "pronto" && diasComProvento.length === 0 && <p className="m-0 p-3 text-mudo">{vazio}</p>}
      </div>

      {/* Lista por dia: container estreito (celular) */}
      <div className="@min-[520px]:hidden">
        {estado === "pronto" && diasComProvento.length === 0 && <p className="m-0 p-3 text-mudo">{vazio}</p>}
        <ol className="m-0 list-none p-0">
          {diasComProvento.map((dia) => (
            <li key={dia} className="border-b border-linha-fina px-3 py-2 last:border-b-0">
              <h3 className="m-0 flex items-center gap-2 text-[15px] font-extrabold">
                <span className="first-letter:uppercase">{diaDaSemana(dia)}</span>
                <span className="num">{dataBr(dia)}</span>
                {dia === hoje && <span className="bg-marca px-1.5 text-[12px] text-sobre-marca">hoje</span>}
              </h3>
              <ul className="m-0 list-none p-0">
                {(porDia.get(dia) ?? []).map((p) => (
                  <LinhaProvento
                    key={`${p.ativo_id}-${p.tipo}`}
                    provento={p}
                    base={base}
                    favorita={favoritas.has(p.ativo_id)}
                  />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
