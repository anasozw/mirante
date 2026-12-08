import type { ReactNode } from "react";
import { Variacao } from "@/components/ui";
import { compacto, dataBr, num, pct, usd } from "@/lib/formato";
import type { Ativo, Cotacao, CriptoDetalhes } from "@/types/banco";
import { casasPreco, desde, parte, usdCompacto } from "./calculos";

type Props = {
  ativo: Ativo;
  cotacao: Cotacao | null;
  detalhes: CriptoDetalhes | null;
};

function Cartao({ titulo, valor, extra }: { titulo: string; valor: ReactNode; extra?: ReactNode }) {
  return (
    <div className="border-2 border-linha bg-cartao px-3 py-2.5">
      <div className="text-[13px] font-semibold text-mudo">{titulo}</div>
      <div className="num mt-0.5 text-xl font-extrabold">{valor}</div>
      {extra !== undefined && <div className="mt-0.5 text-[13px] text-mudo">{extra}</div>}
    </div>
  );
}

/** Cartões da aba "Visão geral". */
export function CartoesVisaoGeral({ ativo, cotacao, detalhes: d }: Props) {
  const preco = cotacao?.preco ?? null;
  const fdv = d?.fdv ?? (preco !== null && d?.oferta_max ? preco * d.oferta_max : null);
  const pctVolume = parte(cotacao?.volume_24h, cotacao?.valor_mercado);
  const pctOferta = parte(d?.circulante, d?.oferta_max);
  const desdeAth = desde(preco, d?.ath);
  const desdeAtl = desde(preco, d?.atl);

  if (!d) {
    // fora do top 20 o coletor não guarda oferta nem máxima/mínima: só os cartões com dado
    return (
      <div className="grid gap-2">
        <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 min-[1000px]:grid-cols-4">
          <Cartao titulo="Valor de mercado" valor={usdCompacto(cotacao?.valor_mercado)} extra={ativo.rank ? `nº ${ativo.rank} no ranking` : "fora do top 100"} />
          <Cartao
            titulo="Volume 24 h"
            valor={usdCompacto(cotacao?.volume_24h)}
            extra={pctVolume !== null ? `${pct(pctVolume, 1, { sinal: false })} do valor de mercado` : undefined}
          />
          <Cartao titulo="Variação em 30 dias" valor={<Variacao valor={cotacao?.var_30d} />} />
          <Cartao titulo="Variação em 1 ano" valor={<Variacao valor={cotacao?.var_1a} />} />
        </div>
        <p className="m-0 text-[13px] text-mudo">Oferta, valor diluído e máxima e mínima históricas são guardados só para as 20 maiores criptos.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 min-[1000px]:grid-cols-4">
      <Cartao
        titulo="Valor de mercado"
        valor={usdCompacto(cotacao?.valor_mercado)}
        extra={ativo.rank ? `nº ${ativo.rank} no ranking` : "fora do top 100"}
      />
      <Cartao
        titulo="Volume 24 h"
        valor={usdCompacto(cotacao?.volume_24h)}
        extra={pctVolume !== null ? `${pct(pctVolume, 1, { sinal: false })} do valor de mercado` : undefined}
      />
      <Cartao
        titulo="Em circulação"
        valor={d.circulante !== null ? `${compacto(d.circulante)} ${ativo.id}` : "–"}
        extra={
          pctOferta !== null
            ? `${pct(pctOferta, 1, { sinal: false })} da oferta máxima`
            : d.circulante !== null
              ? "sem oferta máxima"
              : undefined
        }
      />
      <Cartao titulo="Valor totalmente diluído" valor={usdCompacto(fdv)} extra="se todas as moedas existissem hoje" />
      <Cartao
        titulo="Máxima histórica"
        valor={usd(d?.ath, casasPreco(d?.ath))}
        extra={
          d?.ath_data ? (
            <>
              {dataBr(d.ath_data)} · <span className="num">{desdeAth !== null ? `${pct(desdeAth, 1)} desde então` : ""}</span>
            </>
          ) : undefined
        }
      />
      <Cartao
        titulo="Mínima histórica"
        valor={usd(d?.atl, casasPreco(d?.atl))}
        extra={
          d?.atl_data ? (
            <>
              {dataBr(d.atl_data)} · <span className="num">{desdeAtl !== null ? `${pct(desdeAtl, 0)} desde então` : ""}</span>
            </>
          ) : undefined
        }
      />
      <Cartao titulo="Variação em 30 dias" valor={<Variacao valor={cotacao?.var_30d} />} />
      <Cartao titulo="Variação em 1 ano" valor={<Variacao valor={cotacao?.var_1a} />} />
    </div>
  );
}

/** Oferta máxima por extenso para "O projeto". */
export function textoOferta(d: CriptoDetalhes | null, simbolo: string): string {
  if (!d) return "–";
  if (d.oferta_max) return `${num(d.oferta_max, 0)} ${simbolo}`;
  return "Sem oferta máxima: novas moedas continuam sendo criadas.";
}
