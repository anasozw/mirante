import { Variacao } from "@/components/ui";
import { PrecoVivo } from "@/components/panorama/PrecoVivo";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { usd } from "@/lib/formato";

const TH = "px-3 py-1.5 text-right font-semibold whitespace-nowrap max-sm:px-2";
const TD = "px-3 py-[5px] text-right max-sm:px-2";

/** Tabela das criptos: preço (US$), 24 h, 7 d, valor de mercado. */
export function TabelaCripto({ itens }: { itens: readonly CotacaoViva[] }) {
  return (
    <div className="overflow-x-auto border-2 border-linha">
      <table className="w-full border-collapse text-[15px]">
        <caption className="sr-only">Criptomoedas: preço, variação e valor de mercado</caption>
        <thead>
          <tr className="text-[13px] text-mudo">
            <th scope="col" className={`${TH} text-left!`}>
              Moeda
            </th>
            <th scope="col" className={TH}>
              Preço (US$)
            </th>
            <th scope="col" className={TH}>
              24 h
            </th>
            <th scope="col" className={TH}>
              7 d
            </th>
            <th scope="col" className={TH}>
              Valor de mercado
            </th>
          </tr>
        </thead>
        <tbody>
          {itens.map(({ ativo, cotacao, direcao, marca }) => (
            <tr key={ativo.id} className="border-t border-linha-fina">
              <th scope="row" className="px-3 py-[5px] text-left font-semibold whitespace-nowrap max-sm:px-2">
                {ativo.id} <span className="text-[13px] font-normal text-mudo max-sm:sr-only">{ativo.nome}</span>
              </th>
              <td className={TD}>
                <PrecoVivo preco={cotacao?.preco} casas={ativo.casas} direcao={direcao} marca={marca} />
              </td>
              <td className={TD}>
                <Variacao valor={cotacao?.var_dia} seta={false} />
              </td>
              <td className={TD}>
                <Variacao valor={cotacao?.var_7d} casas={1} seta={false} />
              </td>
              <td className={`${TD} num`}>
                {cotacao?.valor_mercado != null ? `${usd(cotacao.valor_mercado / 1e9, 0)} bi` : usd(null)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
