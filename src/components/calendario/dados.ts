"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { REFERENCIA_EXEMPLO, ativosExemplo, cotacoesExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Ativo, Dividendo } from "@/types";
import { entre, hojeBrasilia, ordenarProventos } from "./contas";
import { dividendosCalendarioExemplo } from "./exemplo";

/**
 * Leitura dos dados do calendário, no navegador.
 * Sem Supabase (ou com NEXT_PUBLIC_USAR_EXEMPLO=1): dados de exemplo, na hora.
 * Com Supabase: `ativos` e `cotacoes` uma vez; `dividendos` por intervalo de datas
 * (a tabela tem milhares de linhas, e o PostgREST devolve no máximo 1000 por vez).
 */

export type Estado = "carregando" | "pronto" | "erro";

export type AtivoCalendario = Pick<Ativo, "id" | "nome" | "logo_url" | "tipo" | "ordem">;

export type Base = {
  ativos: ReadonlyMap<string, AtivoCalendario>;
  /** Último preço de cada ativo, para o DY de cada pagamento. */
  precos: ReadonlyMap<string, number>;
};

const POR_PAGINA = 1000;

function baseExemplo(): Base {
  return {
    ativos: new Map(ativosExemplo.map((a) => [a.id, a])),
    precos: new Map(cotacoesExemplo.map((c) => [c.ativo_id, c.preco])),
  };
}

async function buscarBase(): Promise<Base> {
  const sb = supabaseNavegador();
  const [ativos, cot] = await Promise.all([
    sb.from("ativos").select("id, nome, logo_url, tipo, ordem").neq("tipo", "cripto"),
    sb.from("cotacoes").select("ativo_id, preco"),
  ]);
  if (ativos.error) throw ativos.error;
  if (cot.error) throw cot.error;
  return {
    ativos: new Map(ativos.data.map((a) => [a.id, a])),
    precos: new Map(cot.data.map((c) => [c.ativo_id, c.preco])),
  };
}

export type Pedido = { de: string; ate: string; ativo?: string | null };

async function buscarDividendos({ de, ate, ativo }: Pedido): Promise<Dividendo[]> {
  const sb = supabaseNavegador();
  const todos: Dividendo[] = [];
  for (let inicio = 0; ; inicio += POR_PAGINA) {
    let q = sb.from("dividendos").select("*").gte("data_com", de).lte("data_com", ate);
    if (ativo) q = q.eq("ativo_id", ativo);
    const r = await q
      .order("data_com")
      .order("ativo_id")
      .order("tipo")
      .range(inicio, inicio + POR_PAGINA - 1);
    if (r.error) throw r.error;
    todos.push(...r.data);
    if (r.data.length < POR_PAGINA) return todos;
  }
}

/** Ativos e preços (uma vez). */
export function useBase(): { base: Base | null; estado: Estado } {
  const exemplo = usarExemplo();
  const [base, setBase] = useState<Base | null>(() => (exemplo ? baseExemplo() : null));
  const [erro, setErro] = useState(false);
  useEffect(() => {
    if (exemplo) return;
    let vivo = true;
    buscarBase()
      .then((b) => {
        if (vivo) setBase(b);
      })
      .catch(() => {
        if (vivo) setErro(true);
      });
    return () => {
      vivo = false;
    };
  }, [exemplo]);
  return { base, estado: base ? "pronto" : erro ? "erro" : "carregando" };
}

type Resultado = { chave: string; lista: Dividendo[] | null };

/** Proventos com data com entre `de` e `ate` (de um ativo só, se `ativo`). `null` desliga. */
export function useDividendos(pedido: Pedido | null): { lista: Dividendo[]; estado: Estado } {
  const exemplo = usarExemplo();
  const de = pedido?.de ?? null;
  const ate = pedido?.ate ?? null;
  const ativo = pedido?.ativo ?? null;
  const chave = `${de}|${ate}|${ativo}`;
  const [resultado, setResultado] = useState<Resultado>({ chave: "", lista: [] });

  const doExemplo = useMemo(() => {
    if (!exemplo || !de || !ate) return null;
    const lista = entre(dividendosCalendarioExemplo, de, ate);
    return ordenarProventos(ativo ? lista.filter((d) => d.ativo_id === ativo) : lista);
  }, [exemplo, de, ate, ativo]);

  useEffect(() => {
    if (exemplo || !de || !ate) return;
    let vivo = true;
    const chave = `${de}|${ate}|${ativo}`;
    buscarDividendos({ de, ate, ativo })
      .then((lista) => {
        if (vivo) setResultado({ chave, lista });
      })
      .catch(() => {
        if (vivo) setResultado({ chave, lista: null });
      });
    return () => {
      vivo = false;
    };
  }, [exemplo, de, ate, ativo]);

  if (!de || !ate) return { lista: [], estado: "pronto" };
  if (doExemplo) return { lista: doExemplo, estado: "pronto" };
  if (resultado.chave !== chave) return { lista: [], estado: "carregando" };
  return resultado.lista ? { lista: resultado.lista, estado: "pronto" } : { lista: [], estado: "erro" };
}

const nada = () => () => {};

/**
 * Dia de hoje em Brasília ("AAAA-MM-DD"). No modo exemplo, o dia de `REFERENCIA_EXEMPLO`.
 * No servidor (e na hidratação) com dados reais, `null`: o dia só é lido no navegador.
 */
export function useHoje(): string | null {
  const exemplo = usarExemplo();
  return useSyncExternalStore(
    nada,
    () => hojeBrasilia(exemplo ? REFERENCIA_EXEMPLO : new Date()),
    () => (exemplo ? hojeBrasilia(REFERENCIA_EXEMPLO) : null),
  );
}
