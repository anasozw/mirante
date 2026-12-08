"use client";

import { useEffect, useState } from "react";
import { criptoDetalhesExemplo, historicoDiarioExemplo, medoGananciaHistoricoExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { IndicadorHistorico } from "@/types/banco";

export type ComplementosCripto = {
  /** Medo e ganância dos últimos dias (`indicadores_historico`). */
  medoHistorico: IndicadorHistorico[];
  /** Máxima histórica (US$) de cada moeda (`cripto_detalhes.ath`). */
  maximas: Readonly<Record<string, number | null>>;
  /** Preços dos últimos 7 dias, do mais antigo ao mais novo (`historico_diario`, ou `historico` se faltar). */
  semana: Readonly<Record<string, number[]>>;
};

/** Dias de `historico_diario` para o mini gráfico de 7 dias (7 + o de hoje). */
const DIAS_SEMANA = 8;
const RECARREGAR_MS = 10 * 60_000;

function exemplo(ids: readonly string[]): ComplementosCripto {
  return {
    medoHistorico: medoGananciaHistoricoExemplo(10),
    maximas: Object.fromEntries(criptoDetalhesExemplo.filter((d) => ids.includes(d.ativo_id)).map((d) => [d.ativo_id, d.ath])),
    semana: Object.fromEntries(ids.map((id) => [id, historicoDiarioExemplo(id).slice(-DIAS_SEMANA).map((p) => p.fechamento)])),
  };
}

const VAZIO: ComplementosCripto = { medoHistorico: [], maximas: {}, semana: {} };

/**
 * O que a tela Cripto lê além das cotações: histórico do medo e ganância, máximas
 * históricas e a semana de preços das moedas `ids`. Sem Realtime: recarrega a cada 10 min.
 * Tabela que ainda não existe (migration 0002 não aplicada) só deixa o pedaço vazio.
 */
export function useComplementosCripto(ids: readonly string[]): ComplementosCripto {
  const usar = usarExemplo();
  const chave = [...ids].sort().join(",");
  const [dados, setDados] = useState<ComplementosCripto>(() => (usar ? exemplo(ids) : VAZIO));

  useEffect(() => {
    if (usar || chave === "") return;
    const lista = chave.split(",");
    const sb = supabaseNavegador();
    let vivo = true;

    const carregar = async () => {
      const desde = new Date(Date.now() - DIAS_SEMANA * 86_400_000).toISOString().slice(0, 10);
      const [medo, detalhes, diario] = await Promise.all([
        sb.from("indicadores_historico").select("*").eq("chave", "medo_ganancia").order("data", { ascending: false }).limit(10),
        sb.from("cripto_detalhes").select("ativo_id, ath").in("ativo_id", lista),
        sb.from("historico_diario").select("ativo_id, data, fechamento").in("ativo_id", lista).gte("data", desde).order("data"),
      ]);
      const semana: Record<string, number[]> = {};
      for (const p of diario.data ?? []) (semana[p.ativo_id] ??= []).push(Number(p.fechamento));
      // sem fechamentos diários (coletor da rodada 2 ainda não rodou): usa as últimas 24 h
      const faltam = lista.filter((id) => (semana[id]?.length ?? 0) < 2);
      if (faltam.length > 0) {
        const { data } = await sb.from("historico").select("ativo_id, ts, preco").in("ativo_id", faltam).order("ts");
        for (const p of data ?? []) (semana[p.ativo_id] ??= []).push(Number(p.preco));
      }
      if (!vivo) return;
      setDados({
        medoHistorico: (medo.data ?? []).map((p) => ({ ...p, valor: Number(p.valor) })),
        maximas: Object.fromEntries((detalhes.data ?? []).map((d) => [d.ativo_id, d.ath === null ? null : Number(d.ath)])),
        semana,
      });
    };

    void carregar();
    const intervalo = setInterval(() => void carregar(), RECARREGAR_MS);
    return () => {
      vivo = false;
      clearInterval(intervalo);
    };
  }, [chave, usar]);

  return dados;
}
