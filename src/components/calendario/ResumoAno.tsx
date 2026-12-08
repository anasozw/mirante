"use client";

import { useId, useState } from "react";
import { Barra, Bloco } from "@/components/ui";
import { VAZIO, brl, pct } from "@/lib/formato";
import { NOME_MES, filtrarProventos, totaisPorMes, type FiltroTipo } from "./contas";
import { useDividendos, type AtivoCalendario, type Base } from "./dados";
import { BotaoNav, Estrela } from "./partes";

type Props = {
  base: Base | null;
  hoje: string;
  favoritas: readonly string[];
  tipo: FiltroTipo;
};

/** Total pago por mês de uma ação escolhida, no ano e no ano anterior (barras). */
export function ResumoAno({ base, hoje, favoritas, tipo }: Props) {
  const idSelect = useId();
  const anoHoje = Number(hoje.slice(0, 4));
  const acoes: AtivoCalendario[] = base
    ? [...base.ativos.values()].filter((a) => a.tipo === "acao").sort((a, b) => a.ordem - b.ordem)
    : [];
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [ano, setAno] = useState(anoHoje);
  const ticker = escolhido ?? favoritas.find((f) => acoes.some((a) => a.id === f)) ?? acoes[0]?.id ?? null;

  const { lista, estado } = useDividendos(
    ticker ? { de: `${ano - 1}-01-01`, ate: `${ano}-12-31`, ativo: ticker } : null,
  );
  const filtrada = filtrarProventos(lista, { tipo, favoritas: null });
  const atual = totaisPorMes(filtrada, ano);
  const anterior = totaisPorMes(filtrada, ano - 1);
  const maior = Math.max(...atual, ...anterior);
  const somaAtual = atual.reduce((s, v) => s + v, 0);
  const somaAnterior = anterior.reduce((s, v) => s + v, 0);
  const escala = (v: number) => (maior > 0 ? (v / maior) * 100 : 0);

  return (
    <Bloco nivel="h2" titulo="Resumo do ano" extra="por ação" className="mt-5">
      <div className="flex flex-wrap items-end gap-3 border-b-2 border-linha p-3">
        <div>
          <label htmlFor={idSelect} className="mb-1.5 block font-semibold">
            Ação
          </label>
          <div className="flex items-center gap-1">
            <select
              id={idSelect}
              value={ticker ?? ""}
              onChange={(e) => setEscolhido(e.target.value)}
              className="min-h-11 border-2 border-linha bg-cartao px-2 font-semibold text-tinta"
            >
              {acoes.map((a) => (
                <option key={a.id} value={a.id}>
                  {favoritas.includes(a.id) ? "★ " : ""}
                  {a.id} · {a.nome}
                </option>
              ))}
            </select>
            {ticker && <Estrela ticker={ticker} ativa={favoritas.includes(ticker)} className="size-11" />}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block font-semibold">Ano</span>
          <div className="flex items-center gap-1.5">
            <BotaoNav rotulo="Ano anterior" onClick={() => setAno(ano - 1)}>
              <span aria-hidden="true">‹</span>
            </BotaoNav>
            <span className="num min-w-12 text-center font-bold" aria-live="polite">
              {ano}
            </span>
            <BotaoNav rotulo="Ano seguinte" onClick={() => setAno(ano + 1)} disabled={ano >= anoHoje + 1}>
              <span aria-hidden="true">›</span>
            </BotaoNav>
          </div>
        </div>
        <p className="m-0 flex items-center gap-3 text-[13px] text-mudo sm:ml-auto">
          <span className="flex items-center gap-1.5">
            <i className="inline-block size-3 bg-dourado" aria-hidden="true" />
            <span className="num">{ano}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <i className="inline-block size-3 bg-dourado opacity-40" aria-hidden="true" />
            <span className="num">{ano - 1}</span>
          </span>
        </p>
      </div>

      {estado === "erro" && <p className="m-0 p-4">Não foi possível carregar os proventos agora.</p>}
      {!ticker && estado !== "erro" && <p className="m-0 p-4 text-mudo">Carregando as ações…</p>}
      {ticker && (
        <div className="p-3" aria-busy={estado === "carregando"}>
          <ul className="m-0 grid list-none gap-2 p-0">
            {NOME_MES.map((nome, i) => (
              <li key={nome} className="grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(5.5rem,auto)] items-center gap-x-3">
                <span className="font-semibold first-letter:uppercase">{nome.slice(0, 3)}</span>
                <span className="grid gap-1">
                  <Barra valor={escala(atual[i])} rotulo={`${ticker}, ${nome} de ${ano}`} />
                  <Barra
                    valor={escala(anterior[i])}
                    rotulo={`${ticker}, ${nome} de ${ano - 1}`}
                    altura={6}
                    className="opacity-40"
                  />
                </span>
                <span className="text-right text-[13px] leading-tight">
                  <span className="num block font-semibold">{atual[i] > 0 ? brl(atual[i], 4) : VAZIO}</span>
                  <span className="num block text-mudo">{anterior[i] > 0 ? brl(anterior[i], 4) : VAZIO}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 mb-0 border-t border-linha-fina pt-2">
            Total por ação em <span className="num">{ano}</span>:{" "}
            <strong className="num">{brl(somaAtual, 4)}</strong>
            <span className="text-mudo">
              {" "}
              · em <span className="num">{ano - 1}</span>: <span className="num">{brl(somaAnterior, 4)}</span>
              {somaAnterior > 0 && somaAtual > 0 && (
                <>
                  {" "}
                  (<span className="num">{pct((somaAtual / somaAnterior - 1) * 100, 1)}</span>)
                </>
              )}
            </span>
          </p>
          {ano >= anoHoje && (
            <p className="mt-1 mb-0 text-[12px] text-mudo">Inclui os proventos já anunciados com data com futura.</p>
          )}
          {estado === "pronto" && somaAtual === 0 && somaAnterior === 0 && (
            <p className="mt-1 mb-0 text-mudo">Sem proventos de {ticker} nesses dois anos.</p>
          )}
        </div>
      )}
    </Bloco>
  );
}
