import { Variacao } from "@/components/ui";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { BandeirasAtivo } from "./Bandeira";
import { MiniGrafico } from "./MiniGrafico";
import { PrecoVivo } from "./PrecoVivo";
import type { Historico } from "./useHistorico";

type Props = {
  itens: readonly CotacaoViva[];
  historico: Historico;
  /** Ativo com o gráfico aberto (ou `null`). */
  escolhido: string | null;
  /** Clicar no cartão abre (ou fecha) o gráfico do ativo. */
  aoEscolher: (id: string) => void;
  /** id do painel do gráfico, para `aria-controls`. */
  idPainel: string;
};

/** Variação acima da qual (em módulo) o cartão fica em destaque. */
const DESTAQUE = 2;

/** Os 6 cartões do topo do Panorama, com mini gráfico das últimas 24 h. Clicar abre o gráfico longo. */
export function CartoesTopo({ itens, historico, escolhido, aoEscolher, idPainel }: Props) {
  return (
    <div className="@container">
      <ul className="m-0 grid list-none grid-cols-2 gap-[2px] border-2 border-linha bg-linha p-0 @min-[560px]:grid-cols-3 @min-[1080px]:grid-cols-6">
        {itens.map(({ ativo, cotacao, direcao, marca }) => {
          const variacao = cotacao?.var_dia ?? null;
          const destaque = variacao !== null && Math.abs(variacao) > DESTAQUE;
          const hist = historico[ativo.id] ?? [];
          const pontos = cotacao && hist.at(-1) !== cotacao.preco ? [...hist, cotacao.preco] : hist;
          return (
            <li key={ativo.id} className="flex">
              <button
                type="button"
                aria-expanded={escolhido === ativo.id}
                aria-controls={escolhido === ativo.id ? idPainel : undefined}
                title={`Ver o gráfico de ${ativo.nome}`}
                onClick={() => aoEscolher(ativo.id)}
                className={`flex w-full min-w-0 cursor-pointer flex-col border-0 px-3 py-2.5 text-left hover:bg-suave ${
                  escolhido === ativo.id
                    ? "outline-3 -outline-offset-3 outline-dourado"
                    : ""
                } ${destaque ? "bg-realce text-sobre-realce" : "bg-fundo text-tinta"}`}
              >
              <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                <BandeirasAtivo id={ativo.id} altura={11} />
                <span className="truncate">{ativo.nome}</span>
                {ativo.tipo === "cripto" && <span className="font-normal text-mudo"> · US$</span>}
              </span>
              <PrecoVivo
                preco={cotacao?.preco}
                casas={ativo.casas}
                direcao={direcao}
                marca={marca}
                className="self-start text-[clamp(19px,1.9vw,24px)] leading-tight font-extrabold"
              />
              <Variacao valor={variacao} className="text-sm font-semibold" />
              <MiniGrafico pontos={pontos} sobe={(variacao ?? 0) >= 0} className="mt-1 h-7 w-full" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
