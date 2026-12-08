"use client";

import { useEffect, useMemo, useState } from "react";
import { ativosExemplo, fundamentosExemplo, historicoDiarioExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Ativo, Fundamentos, PontoDiario } from "@/types";

/**
 * Dados da página da ação que a lista do Preço-teto (`useAcoes`) não traz:
 * a linha de `ativos` (logo), a linha inteira de `fundamentos` (indicadores e Resiliência)
 * e o `historico_diario` de 5 anos. No modo exemplo, de `src/dados-exemplo/`.
 */

export type Estado = "carregando" | "pronto" | "erro";

export type DetalheAcao = {
  ativo: Ativo | null;
  fundamentos: Fundamentos | null;
  /** Do mais antigo ao mais novo. */
  diario: PontoDiario[];
  estado: Estado;
};

/** O PostgREST do Supabase devolve no máximo 1000 linhas por pedido. */
const PAGINA = 1000;

async function buscarDiario(ticker: string): Promise<PontoDiario[]> {
  const sb = supabaseNavegador();
  const desde = new Date();
  desde.setFullYear(desde.getFullYear() - 5);
  const linhas: PontoDiario[] = [];
  for (let de = 0; de < 10 * PAGINA; de += PAGINA) {
    const { data, error } = await sb
      .from("historico_diario")
      .select("*")
      .eq("ativo_id", ticker)
      .gte("data", desde.toISOString().slice(0, 10))
      .order("data", { ascending: false })
      .range(de, de + PAGINA - 1);
    if (error) throw error;
    linhas.push(...data);
    if (data.length < PAGINA) break;
  }
  return linhas.reverse();
}

async function buscar(ticker: string): Promise<Omit<DetalheAcao, "estado">> {
  const sb = supabaseNavegador();
  const [ativo, fund, diario] = await Promise.all([
    sb.from("ativos").select("*").eq("id", ticker).maybeSingle(),
    sb.from("fundamentos").select("*").eq("ativo_id", ticker).maybeSingle(),
    buscarDiario(ticker),
  ]);
  if (ativo.error) throw ativo.error;
  if (fund.error) throw fund.error;
  return { ativo: ativo.data, fundamentos: fund.data, diario };
}

export function useDetalheAcao(ticker: string): DetalheAcao {
  const exemplo = usarExemplo();
  const doExemplo = useMemo<DetalheAcao>(
    () => ({
      ativo: ativosExemplo.find((a) => a.id === ticker) ?? null,
      fundamentos: fundamentosExemplo.find((f) => f.ativo_id === ticker) ?? null,
      diario: historicoDiarioExemplo(ticker),
      estado: "pronto",
    }),
    [ticker],
  );
  const [real, setReal] = useState<DetalheAcao>({ ativo: null, fundamentos: null, diario: [], estado: "carregando" });

  useEffect(() => {
    if (exemplo) return;
    let vivo = true;
    buscar(ticker)
      .then((d) => {
        if (vivo) setReal({ ...d, estado: "pronto" });
      })
      .catch(() => {
        if (vivo) setReal((r) => ({ ...r, estado: "erro" }));
      });
    return () => {
      vivo = false;
    };
  }, [exemplo, ticker]);

  return exemplo ? doExemplo : real;
}
