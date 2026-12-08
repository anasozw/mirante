import Link from "next/link";
import { LogoAtivo, Variacao } from "@/components/ui";
import { MiniGrafico } from "@/components/panorama/MiniGrafico";
import { PrecoVivo } from "@/components/panorama/PrecoVivo";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { brl, pct } from "@/lib/formato";
import { comPrecoAtual, distanciaDaMaxima } from "./calculos";

type Props = {
  /** Na ordem dos cartões: BTC, ETH, SOL, BNB, XRP. */
  itens: readonly CotacaoViva[];
  /** Cotação do dólar em reais (USDBRL). */
  dolar: number | null;
  semana: Readonly<Record<string, number[]>>;
  maximas: Readonly<Record<string, number | null>>;
};

/** Fundo do cartão: um toque bem fraco de verde ou vermelho conforme a variação 24 h. */
const FUNDO_SOBE = "bg-[color-mix(in_oklab,var(--emk)_7%,var(--bg))]";
const FUNDO_CAI = "bg-[color-mix(in_oklab,var(--neg)_7%,var(--bg))]";

function Rodape({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <span className="flex items-baseline gap-1 whitespace-nowrap">
      <span className="text-mudo">{rotulo}</span>
      {children}
    </span>
  );
}

/** Cartões grandes das 5 maiores: BTC e ETH numa linha, SOL, BNB e XRP na outra. */
export function CartoesMaiores({ itens, dolar, semana, maximas }: Props) {
  return (
    <div className="@container">
      <ul className="m-0 grid list-none grid-cols-1 gap-[2px] border-2 border-linha bg-linha p-0 @min-[520px]:grid-cols-2 @min-[860px]:grid-cols-6">
        {itens.map(({ ativo, cotacao, direcao, marca }, i) => {
          const v24 = cotacao?.var_dia ?? null;
          const sobe = (v24 ?? 0) >= 0;
          const pontos = comPrecoAtual(semana[ativo.id] ?? [], cotacao?.preco);
          const semanaSobe = pontos.length >= 2 ? pontos[pontos.length - 1] >= pontos[0] : sobe;
          const daMaxima = distanciaDaMaxima(cotacao?.preco, maximas[ativo.id]);
          const largura = i < 2 ? "@min-[860px]:col-span-3" : "@min-[860px]:col-span-2";
          // no tablet (2 colunas), o último fica sozinho na linha: ocupa as duas
          const ultimo = i === itens.length - 1 && itens.length % 2 === 1 ? "@min-[520px]:col-span-2" : "";
          return (
            <li key={ativo.id} className={`${largura} ${ultimo} min-w-0`}>
              <Link
                href={`/cripto/${encodeURIComponent(ativo.id)}`}
                className={`flex h-full flex-col gap-1 px-4 py-3 text-tinta no-underline hover:outline-2 hover:-outline-offset-4 hover:outline-dourado focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-dourado ${
                  v24 === null ? "bg-fundo" : sobe ? FUNDO_SOBE : FUNDO_CAI
                }`}
              >
                <span className="flex items-center gap-2">
                  <LogoAtivo ativo={ativo} tamanho={28} />
                  <span className="min-w-0 truncate font-extrabold">{ativo.nome}</span>
                  <span className="text-sm text-mudo">{ativo.id}</span>
                  <span
                    className={`ml-auto shrink-0 px-1.5 py-0.5 text-sm font-semibold ${sobe ? "bg-pisca-sobe" : "bg-pisca-cai"}`}
                  >
                    <Variacao valor={v24} casas={1} className="text-tinta!" />
                  </span>
                </span>
                <span className="flex items-end justify-between gap-3">
                  <span className="flex min-w-0 flex-col">
                    <PrecoVivo
                      preco={cotacao?.preco}
                      casas={ativo.casas}
                      direcao={direcao}
                      marca={marca}
                      prefixo="US$ "
                      className="self-start text-[24px] leading-tight font-extrabold"
                    />
                    <span className="num text-sm text-mudo">
                      {cotacao && dolar ? brl(cotacao.preco * dolar, ativo.casas) : brl(null)}
                    </span>
                  </span>
                  <MiniGrafico
                    pontos={pontos}
                    sobe={semanaSobe}
                    className={`h-10 shrink-0 ${i < 2 ? "w-40" : "w-24"} max-w-[45%]`}
                  />
                </span>
                <span className="flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
                  <Rodape rotulo="7d">
                    <Variacao valor={cotacao?.var_7d} casas={1} seta={false} />
                  </Rodape>
                  <Rodape rotulo="30d">
                    <Variacao valor={cotacao?.var_30d} casas={1} seta={false} />
                  </Rodape>
                  <Rodape rotulo="máx:">
                    <span className="num">{pct(daMaxima, 0)}</span>
                  </Rodape>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
