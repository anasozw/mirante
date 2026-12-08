import type { ReactNode } from "react";
import { Medidor, Variacao } from "@/components/ui";
import { compacto, dataBr, num, pct } from "@/lib/formato";
import { dataHalving, rotuloMedoGanancia, type ResumoMercado } from "./calculos";

type Props = {
  resumo: ResumoMercado;
  medo: number | null;
  medoOntem: number | null;
  medoSemana: number | null;
  taxaSatvB: number | null;
  halvingDias: number | null;
  /** ISO de quando `halvingDias` foi calculado. */
  halvingDesde: string | null;
  /** Dados de exemplo: marca cada número estimado. */
  exemplo: boolean;
};

function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 flex-col gap-1 bg-fundo px-4 py-3">
      <h2 className="m-0 text-sm font-semibold text-mudo">{titulo}</h2>
      {children}
    </li>
  );
}

function Passado({ rotulo, valor }: { rotulo: string; valor: number | null }) {
  return (
    <div className="flex flex-col">
      <span className="text-[12px] text-mudo">{rotulo}</span>
      <span className="num text-lg leading-tight font-extrabold">{num(valor, 0)}</span>
      <span className="text-[12px] leading-tight">{valor === null ? "Sem dado" : rotuloMedoGanancia(valor)}</span>
    </div>
  );
}

/** Os 4 cartões do topo: valor de mercado, dominância, medo e ganância, rede Bitcoin. */
export function FaixaMercado({ resumo, medo, medoOntem, medoSemana, taxaSatvB, halvingDias, halvingDesde, exemplo }: Props) {
  const halving = halvingDias !== null && halvingDesde ? dataHalving(halvingDesde, halvingDias) : null;
  const marca = exemplo ? " (exemplo)" : resumo.estimado ? " (estimado)" : "";
  return (
    <div className="@container">
      <ul className="m-0 grid list-none grid-cols-1 gap-[2px] border-2 border-linha bg-linha p-0 @min-[520px]:grid-cols-2 @min-[860px]:grid-cols-[1fr_1fr_1.5fr_1fr]">
        <Cartao titulo="Valor de mercado total">
          <span className="num text-[26px] leading-tight font-extrabold">US$ {compacto(resumo.valorTotal, 2)}</span>
          <span className="text-sm">
            <Variacao valor={resumo.varTotal} className="font-semibold" /> <span className="text-mudo">em 24 h</span>
          </span>
          {marca && <span className="text-[12px] text-mudo">{marca.trim()}</span>}
        </Cartao>

        <Cartao titulo="Dominância do Bitcoin">
          <span className="num text-[26px] leading-tight font-extrabold">{pct(resumo.dominanciaBtc, 1, { sinal: false })}</span>
          <span className="text-sm text-mudo">
            Ethereum <span className="num font-semibold text-tinta">{pct(resumo.dominanciaEth, 1, { sinal: false })}</span>
          </span>
          <span className="text-sm text-mudo">
            Volume 24 h <span className="num font-semibold text-tinta">US$ {compacto(resumo.volumeTotal, 0)}</span>
          </span>
        </Cartao>

        <Cartao titulo="Medo e ganância">
          <div className="flex items-center gap-3">
            <Medidor
              valor={medo}
              rotulo={medo === null ? undefined : rotuloMedoGanancia(medo)}
              titulo="Índice de medo e ganância"
              largura={150}
              className="[&_figcaption>span:first-child]:text-[30px] [&_figcaption>span:last-child]:text-sm"
            />
            <div className="flex shrink-0 flex-col gap-1.5">
              <Passado rotulo="Ontem" valor={medoOntem} />
              <Passado rotulo="Há 7 dias" valor={medoSemana} />
            </div>
          </div>
        </Cartao>

        <Cartao titulo="Rede Bitcoin">
          <span className="text-[26px] leading-tight font-extrabold">
            <span className="num">{num(taxaSatvB, 0)}</span> <span className="text-base font-semibold">sat/vB</span>
          </span>
          <span className="text-sm text-mudo">Taxa recomendada para uma transação</span>
          <span className="text-sm">
            Próximo halving em{" "}
            <span className="num font-semibold">~{num(halvingDias, 0)}</span> dias
            {halving && <span className="num text-mudo"> ({dataBr(halving).slice(3)})</span>}
          </span>
          {exemplo && <span className="text-[12px] text-mudo">(exemplo)</span>}
        </Cartao>
      </ul>
    </div>
  );
}
