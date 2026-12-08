"use client";

import { useEffect, useState } from "react";
import { historicoDiarioExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { PontoDiario } from "@/types/banco";

export type Periodo = "1M" | "6M" | "1A" | "5A";
export const PERIODOS: readonly { valor: Periodo; rotulo: string }[] = [
  { valor: "1M", rotulo: "1M" },
  { valor: "6M", rotulo: "6M" },
  { valor: "1A", rotulo: "1A" },
  { valor: "5A", rotulo: "5A" },
];

const MESES: Record<Periodo, number> = { "1M": 1, "6M": 6, "1A": 12, "5A": 60 };

/** "AAAA-MM-DD" `meses` antes de `data` (dia 31 em mês curto cai no fim do mês). */
export function mesesAntes(data: string, meses: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 - meses, 1));
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimoDia));
  return alvo.toISOString().slice(0, 10);
}

/** Pontos do período, contado a partir do último ponto da série (não de hoje). */
export function recortarPeriodo<T extends { data: string }>(serie: readonly T[], periodo: Periodo): T[] {
  const ultimo = serie.at(-1);
  if (!ultimo) return [];
  const inicio = mesesAntes(ultimo.data, MESES[periodo]);
  return serie.filter((p) => p.data >= inicio);
}

type Resultado = { pontos: PontoDiario[]; estado: "carregando" | "pronto" | "erro"; exemplo: boolean };

/** Lê 5 anos de `historico_diario` de um ativo, em páginas de 1000 (limite do PostgREST). */
async function buscar(id: string): Promise<PontoDiario[]> {
  const sb = supabaseNavegador();
  const desde = mesesAntes(new Date().toISOString().slice(0, 10), 60);
  const saida: PontoDiario[] = [];
  for (let de = 0; de < 5000; de += 1000) {
    const { data, error } = await sb
      .from("historico_diario")
      .select("ativo_id, data, fechamento")
      .eq("ativo_id", id)
      .gte("data", desde)
      .order("data", { ascending: true })
      .range(de, de + 999);
    if (error) throw error;
    saida.push(...data.map((p) => ({ ...p, fechamento: Number(p.fechamento) })));
    if (data.length < 1000) break;
  }
  return saida;
}

/** Série diária de um ativo (até 5 anos). Sem Supabase, a série de exemplo (2 anos). */
export function useHistoricoDiario(id: string): Resultado {
  const exemplo = usarExemplo();
  const [real, setReal] = useState<{ id: string; pontos: PontoDiario[]; estado: Resultado["estado"] }>({
    id: "",
    pontos: [],
    estado: "carregando",
  });

  useEffect(() => {
    if (exemplo) return;
    let vivo = true;
    buscar(id)
      .then((pontos) => vivo && setReal({ id, pontos, estado: "pronto" }))
      .catch(() => vivo && setReal({ id, pontos: [], estado: "erro" }));
    return () => {
      vivo = false;
    };
  }, [exemplo, id]);

  if (exemplo) return { pontos: historicoDiarioExemplo(id), estado: "pronto", exemplo };
  // outro ativo escolhido: até chegar, "carregando" (e não a série do anterior)
  if (real.id !== id) return { pontos: [], estado: "carregando", exemplo };
  return { pontos: real.pontos, estado: real.estado, exemplo };
}
