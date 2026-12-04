"use client";

import { useEffect, useState } from "react";
import { indicadoresExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Indicador } from "@/types/banco";

const RECARREGAR_MS = 60_000;

/**
 * Indicadores soltos (`medo_ganancia`, `dominancia_btc`…), por chave.
 * Sem Supabase, usa `indicadoresExemplo`. A tabela não tem Realtime: busca a cada minuto.
 */
export function useIndicadores(chaves: readonly string[]): Readonly<Record<string, Indicador>> {
  const exemplo = usarExemplo();
  const chave = [...chaves].sort().join(",");
  const [indicadores, setIndicadores] = useState<Record<string, Indicador>>(() =>
    exemplo ? Object.fromEntries(indicadoresExemplo.filter((i) => chaves.includes(i.chave)).map((i) => [i.chave, i])) : {},
  );

  useEffect(() => {
    if (exemplo || chave === "") return;
    const sb = supabaseNavegador();
    let vivo = true;
    const carregar = async () => {
      const { data } = await sb.from("indicadores").select("*").in("chave", chave.split(","));
      if (!vivo || !data) return;
      setIndicadores(Object.fromEntries(data.map((i) => [i.chave, { ...i, valor: Number(i.valor) }])));
    };
    void carregar();
    const intervalo = setInterval(() => void carregar(), RECARREGAR_MS);
    return () => {
      vivo = false;
      clearInterval(intervalo);
    };
  }, [chave, exemplo]);

  return indicadores;
}
