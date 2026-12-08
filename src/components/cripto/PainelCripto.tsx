"use client";

import { useMemo } from "react";
import { Atualizado } from "@/components/panorama/Atualizado";
import { NoticiasRecentes } from "@/components/noticias";
import { Segmentado } from "@/components/ui";
import { REFERENCIA_EXEMPLO, criptosTop50Exemplo } from "@/dados-exemplo";
import { useCotacoes, type CotacaoViva, type FiltroCotacoes } from "@/hooks/useCotacoes";
import { Bolhas } from "./Bolhas";
import { CINCO_MAIORES, PERIODOS, maioresPorRank, medoPassado, resumoMercado } from "./calculos";
import { CartoesMaiores } from "./CartoesMaiores";
import { FaixaMercado } from "./FaixaMercado";
import { definirPreferencias, usePreferenciasBolhas, type PreferenciasBolhas } from "./preferenciasBolhas";
import { TabelaCripto } from "./TabelaCripto";
import { useComplementosCripto } from "./useComplementosCripto";
import { useIndicadores } from "./useIndicadores";

const FILTRO: FiltroCotacoes = { grupos: ["cripto"], ids: ["USDBRL"] };
const INDICADORES = [
  "medo_ganancia",
  "dominancia_btc",
  "dominancia_eth",
  "valor_mercado_total",
  "var_valor_mercado_total",
  "volume_total_24h",
  "btc_taxa_satvb",
  "btc_halving_dias",
] as const;

/** Rede Bitcoin no modo exemplo (os dados de exemplo da Integração ainda não têm esses indicadores). */
const REDE_EXEMPLO = { taxa: 4, halvingDias: 498 };

/** Criptos do rank 13 a 50 do exemplo, paradas (sem simulação), para o Top 50 sem Supabase. */
const EXTRAS_EXEMPLO: CotacaoViva[] = criptosTop50Exemplo.ativos.map((ativo) => ({
  ativo,
  cotacao: criptosTop50Exemplo.cotacoes.find((c) => c.ativo_id === ativo.id) ?? null,
  anterior: null,
  direcao: null,
  marca: 0,
}));

const OPCOES_VISTA = [
  { valor: "bolhas", rotulo: "Bolhas" },
  { valor: "lista", rotulo: "Lista" },
] as const;
const OPCOES_PERIODO = PERIODOS.map((p) => ({ valor: p, rotulo: p }));
const OPCOES_TAMANHO = [
  { valor: "variacao", rotulo: "variação" },
  { valor: "mercado", rotulo: "valor de mercado" },
] as const;
const OPCOES_TOP = [
  { valor: "20", rotulo: "Top 20" },
  { valor: "50", rotulo: "Top 50" },
  { valor: "100", rotulo: "Top 100" },
] as const;

/** Tela "Panorama cripto": faixa do mercado, 5 maiores, bolhas (ou lista) e notícias, ao vivo. */
export function PainelCripto() {
  const { itens: todos, porId, atualizadoEm, exemplo, carregando, erro } = useCotacoes(FILTRO);
  const indicadores = useIndicadores(INDICADORES);
  const complementos = useComplementosCripto(CINCO_MAIORES);
  const pref = usePreferenciasBolhas();

  const criptos = useMemo(() => {
    const lista = todos.filter((i) => i.ativo.grupo === "cripto");
    return exemplo ? [...lista, ...EXTRAS_EXEMPLO.filter((e) => !porId.has(e.ativo.id))] : lista;
  }, [todos, porId, exemplo]);
  const dolar = porId.get("USDBRL")?.cotacao?.preco ?? null;
  const maiores = CINCO_MAIORES.map((id) => porId.get(id)).filter((i): i is CotacaoViva => i !== undefined);
  const topo = useMemo(() => maioresPorRank(criptos, pref.top), [criptos, pref.top]);
  const resumo = useMemo(() => resumoMercado(criptos, indicadores), [criptos, indicadores]);
  const passado = medoPassado(complementos.medoHistorico);

  // variação 24 h de cada cripto, para os chips das notícias
  const variacoes = useMemo(
    () => Object.fromEntries(criptos.map((v) => [v.ativo.id, v.cotacao?.var_dia ?? null])),
    [criptos],
  );

  const taxa = indicadores.btc_taxa_satvb?.valor ?? (exemplo ? REDE_EXEMPLO.taxa : null);
  const halving = indicadores.btc_halving_dias;
  const halvingDias = halving?.valor ?? (exemplo ? REDE_EXEMPLO.halvingDias : null);
  const halvingDesde = halving?.atualizado_em ?? (exemplo ? REFERENCIA_EXEMPLO.toISOString() : null);
  const mudar = <K extends keyof PreferenciasBolhas>(k: K) => (v: PreferenciasBolhas[K]) => definirPreferencias({ [k]: v });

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

      <FaixaMercado
        resumo={resumo}
        medo={indicadores.medo_ganancia?.valor ?? null}
        medoOntem={passado.ontem}
        medoSemana={passado.semana}
        taxaSatvB={taxa}
        halvingDias={halvingDias}
        halvingDesde={halvingDesde}
        exemplo={exemplo}
      />

      <h2 className="sr-only">As 5 maiores</h2>
      <div className="mt-3">
        {carregando && maiores.length === 0 ? (
          <p className="m-0 grid h-[200px] place-items-center border-2 border-linha text-mudo">Carregando criptos…</p>
        ) : (
          <CartoesMaiores itens={maiores} dolar={dolar} semana={complementos.semana} maximas={complementos.maximas} />
        )}
      </div>

      <h2 className="mt-6 mb-2">Todas as criptos</h2>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 [&_button]:min-h-9 [&_button]:px-3 [&_button]:text-sm [&_button]:whitespace-nowrap">
        <Segmentado rotulo="Ver como" esconderRotulo opcoes={OPCOES_VISTA} valor={pref.vista} aoMudar={mudar("vista")} />
        {pref.vista === "bolhas" && (
          <>
            <Segmentado
              rotulo="Período da variação"
              esconderRotulo
              opcoes={OPCOES_PERIODO}
              valor={pref.periodo}
              aoMudar={mudar("periodo")}
            />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span aria-hidden="true" className="text-sm font-semibold">
                Tamanho:
              </span>
              <Segmentado
                rotulo="Tamanho das bolhas"
                esconderRotulo
                opcoes={OPCOES_TAMANHO}
                valor={pref.tamanho}
                aoMudar={mudar("tamanho")}
              />
            </div>
          </>
        )}
        <Segmentado
          rotulo="Quantas criptos"
          esconderRotulo
          opcoes={OPCOES_TOP}
          valor={String(pref.top) as "20" | "50" | "100"}
          aoMudar={(v) => definirPreferencias({ top: Number(v) as PreferenciasBolhas["top"] })}
        />
      </div>

      {pref.vista === "bolhas" ? (
        <figure className="m-0">
          <Bolhas itens={topo} periodo={pref.periodo} tamanho={pref.tamanho} />
          <figcaption className="text-[13px] text-mudo">
            {pref.tamanho === "mercado" ? "Bolha maior = maior valor de mercado" : `Bolha maior = mexeu mais em ${pref.periodo}`}
            {` · verde subiu, vermelho caiu em ${pref.periodo} · clique para ver a moeda`}
            {exemplo && topo.length < pref.top && ` · o exemplo tem só ${topo.length} criptos`}
          </figcaption>
        </figure>
      ) : (
        <TabelaCripto itens={topo} />
      )}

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
    </>
  );
}
