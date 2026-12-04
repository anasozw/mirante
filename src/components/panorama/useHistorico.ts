"use client";

import { useEffect, useState } from "react";
import { historicoExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { PontoHistorico } from "@/types/banco";

/** Pontos de cada ativo, do mais antigo para o mais novo. */
export type Historico = Readonly<Record<string, readonly number[]>>;

/** Máximo de pontos por ativo no mini gráfico (o resto é amostrado). */
const MAX_PONTOS = 96;
/** De quanto em quanto tempo buscar o histórico de novo. */
const RECARREGAR_MS = 5 * 60_000;

/** Agrupa por ativo, em ordem de horário, e reduz para no máximo `max` pontos. Exportado para teste. */
export function agruparHistorico(pontos: readonly PontoHistorico[], max = MAX_PONTOS): Record<string, number[]> {
  const porAtivo = new Map<string, PontoHistorico[]>();
  for (const p of pontos) {
    const lista = porAtivo.get(p.ativo_id);
    if (lista) lista.push(p);
    else porAtivo.set(p.ativo_id, [p]);
  }
  const saida: Record<string, number[]> = {};
  for (const [id, lista] of porAtivo) {
    lista.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
    const precos = lista.map((p) => p.preco);
    if (precos.length <= max) {
      saida[id] = precos;
    } else {
      const passo = (precos.length - 1) / (max - 1);
      saida[id] = Array.from({ length: max }, (_, i) => precos[Math.round(i * passo)]);
    }
  }
  return saida;
}

/**
 * Histórico das últimas 24 h (tabela `historico`) para os mini gráficos.
 * Sem Supabase, usa `historicoExemplo()`.
 */
export function useHistorico(ids: readonly string[]): Historico {
  const exemplo = usarExemplo();
  const chave = [...ids].sort().join(",");
  const [historico, setHistorico] = useState<Historico>(() =>
    exemplo ? agruparHistorico(historicoExemplo().filter((p) => ids.includes(p.ativo_id))) : {},
  );

  useEffect(() => {
    if (exemplo || chave === "") return;
    const lista = chave.split(",");
    const sb = supabaseNavegador();
    let vivo = true;

    const carregar = async () => {
      const desde = new Date(Date.now() - 24 * 3_600_000).toISOString();
      // Um pedido por ativo: o PostgREST devolve no máximo 1000 linhas por vez,
      // então pegamos as 1000 mais recentes de cada um.
      const respostas = await Promise.all(
        lista.map((id) =>
          sb
            .from("historico")
            .select("ativo_id, ts, preco")
            .eq("ativo_id", id)
            .gte("ts", desde)
            .order("ts", { ascending: false })
            .limit(1000),
        ),
      );
      if (!vivo) return;
      const pontos = respostas.flatMap((r) => r.data ?? []);
      setHistorico(agruparHistorico(pontos));
    };

    void carregar();
    const intervalo = setInterval(() => void carregar(), RECARREGAR_MS);
    return () => {
      vivo = false;
      clearInterval(intervalo);
    };
  }, [chave, exemplo]);

  return historico;
}
