"use client";

import { useMemo } from "react";
import { Atualizado } from "@/components/panorama/Atualizado";
import { NoticiasRecentes } from "@/components/noticias";
import { useCotacoes, type FiltroCotacoes } from "@/hooks/useCotacoes";
import { Bolhas } from "./Bolhas";
import { MedoGanancia } from "./MedoGanancia";
import { TabelaCripto } from "./TabelaCripto";
import { useIndicadores } from "./useIndicadores";

const FILTRO: FiltroCotacoes = { grupos: ["cripto"] };
const INDICADORES = ["medo_ganancia", "dominancia_btc"] as const;

/** Tela "Panorama cripto": bolhas, medo e ganância, notícias e tabela, ao vivo. */
export function PainelCripto() {
  const { itens, porId, atualizadoEm, exemplo, carregando, erro } = useCotacoes(FILTRO);
  const indicadores = useIndicadores(INDICADORES);
  // variação 24 h de cada cripto, para os chips das notícias
  const variacoes = useMemo(
    () => Object.fromEntries([...porId].map(([id, v]) => [id, v.cotacao?.var_dia ?? null])),
    [porId],
  );

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h1 className="m-0">Panorama cripto</h1>
        <Atualizado em={atualizadoEm} exemplo={exemplo} />
      </div>

      {erro && (
        <p role="alert" className="mb-4 border-2 border-linha px-3 py-2 font-semibold">
          {erro}
        </p>
      )}

      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-4 @min-[760px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {carregando && itens.length === 0 ? (
            <p className="m-0 grid h-[340px] place-items-center text-mudo">Carregando criptos…</p>
          ) : (
            <figure className="m-0">
              <Bolhas itens={itens} />
              <figcaption className="text-[13px] text-mudo">
                Bolha maior = mexeu mais em 24 h · verde subiu, vermelho caiu
              </figcaption>
            </figure>
          )}
          <MedoGanancia
            medoGanancia={indicadores.medo_ganancia}
            dominanciaBtc={indicadores.dominancia_btc}
          />
        </div>
      </div>

      <div className="mt-6 mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 className="m-0">Por que o cripto está assim</h2>
        <span className="text-[13px] text-mudo">
          Notícias de cripto das últimas 24 h{exemplo && " · manchetes de exemplo"}
        </span>
      </div>
      <NoticiasRecentes
        tema="cripto"
        limite={5}
        variacoes={variacoes}
        vazio="Nenhuma notícia de cripto nas últimas 24 h."
      />

      <h2 className="mt-6 mb-3">Todas as criptos</h2>
      <TabelaCripto itens={itens} />
    </>
  );
}
