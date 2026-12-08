import { Bloco, Variacao } from "@/components/ui";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { BandeirasAtivo } from "./Bandeira";
import { PrecoVivo } from "./PrecoVivo";

type Props = {
  titulo: string;
  itens: readonly CotacaoViva[];
  /** À direita do título (ex.: "a cada 2 s"). */
  extra?: string;
};

/** Tabela compacta de um grupo do Panorama: Ativo · Últ. preço · Var. */
export function TabelaGrupo({ titulo, itens, extra }: Props) {
  return (
    <Bloco titulo={titulo} extra={extra}>
      <table className="w-full table-fixed border-collapse text-[14px]">
        <caption className="sr-only">{titulo}</caption>
        <colgroup>
          <col />
          <col className="w-[36%]" />
          <col className="w-[25%]" />
        </colgroup>
        <thead>
          <tr className="text-[13px] text-mudo">
            <th scope="col" className="px-2.5 py-1.5 text-left font-semibold max-sm:px-2">
              Ativo
            </th>
            <th scope="col" className="px-2.5 py-1.5 text-right font-semibold max-sm:px-2">
              Últ. preço
            </th>
            <th scope="col" className="px-2.5 py-1.5 text-right font-semibold max-sm:px-2">
              Var.
            </th>
          </tr>
        </thead>
        <tbody>
          {itens.map(({ ativo, cotacao, direcao, marca }) => (
            <tr key={ativo.id} className="border-t border-linha-fina">
              <th
                scope="row"
                title={ativo.nome}
                className="px-2.5 py-[5px] text-left font-semibold max-sm:px-2"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <BandeirasAtivo id={ativo.id} altura={11} />
                  <span className="truncate">{ativo.nome}</span>
                </span>
              </th>
              <td className="px-2.5 py-[5px] text-right max-sm:px-2">
                <PrecoVivo preco={cotacao?.preco} casas={ativo.casas} direcao={direcao} marca={marca} />
              </td>
              <td className="px-2.5 py-[5px] text-right max-sm:px-2">
                <Variacao valor={cotacao?.var_dia} seta={false} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Bloco>
  );
}
