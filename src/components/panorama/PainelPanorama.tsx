"use client";

import { useId, useState } from "react";
import { Bloco } from "@/components/ui";
import { useCotacoes, type CotacaoViva, type FiltroCotacoes } from "@/hooks/useCotacoes";
import { CARTOES_PANORAMA, GRUPOS_PANORAMA, ROTULO_GRUPO } from "@/types/rotulos";
import { Atualizado } from "./Atualizado";
import { CartoesTopo } from "./CartoesTopo";
import { PainelGrafico } from "./PainelGrafico";
import { TabelaGrupo } from "./TabelaGrupo";
import { useHistorico } from "./useHistorico";

const FILTRO: FiltroCotacoes = { grupos: GRUPOS_PANORAMA, ids: CARTOES_PANORAMA };

/** Tela "O mercado agora": cartões do topo e tabelas por grupo, ao vivo. */
export function PainelPanorama() {
  const { itens, porId, atualizadoEm, exemplo, carregando, erro } = useCotacoes(FILTRO);
  const historico = useHistorico(CARTOES_PANORAMA);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const idPainel = `${useId()}-grafico`;
  const ativoEscolhido = escolhido ? porId.get(escolhido)?.ativo : undefined;

  const cartoes = CARTOES_PANORAMA.map((id) => porId.get(id)).filter((c): c is CotacaoViva => c !== undefined);
  const grupos = GRUPOS_PANORAMA.map((g) => ({
    grupo: g,
    itens: itens.filter((i) => i.ativo.grupo === g),
  })).filter((g) => g.itens.length > 0);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h1 className="m-0">O mercado agora</h1>
        <Atualizado em={atualizadoEm} exemplo={exemplo} />
      </div>

      {erro && (
        <p role="alert" className="mb-4 border-2 border-linha px-3 py-2 font-semibold">
          {erro}
        </p>
      )}

      {carregando && itens.length === 0 ? (
        <Bloco className="p-4">
          <p className="m-0 text-mudo">Carregando cotações…</p>
        </Bloco>
      ) : (
        <>
          <CartoesTopo
            itens={cartoes}
            historico={historico}
            escolhido={escolhido}
            aoEscolher={(id) => setEscolhido((atual) => (atual === id ? null : id))}
            idPainel={idPainel}
          />
          {ativoEscolhido && (
            <PainelGrafico ativo={ativoEscolhido} id={idPainel} aoFechar={() => setEscolhido(null)} />
          )}
          <div className="@container mt-4">
            <div className="grid grid-cols-1 gap-3.5 @min-[560px]:grid-cols-2 @min-[880px]:grid-cols-3">
              {grupos.map(({ grupo, itens: linhas }) => (
                <TabelaGrupo
                  key={grupo}
                  titulo={ROTULO_GRUPO[grupo]}
                  itens={linhas}
                  extra={exemplo ? "a cada 2 s" : "ao vivo"}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
