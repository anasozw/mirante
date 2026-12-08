"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
  ativosExemplo,
  cotacoesExemplo,
  dividendosExemplo,
  fundamentosExemplo,
  usarExemplo,
} from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Ativo, Cotacao, Dividendo, Fundamentos } from "@/types";
import { montarLinha, type LinhaAcao } from "./calculos";
import { serieAnoExemplo } from "./exemplo";

/**
 * Leitura dos dados das telas da tarefa 05, no navegador.
 * Sem Supabase (ou com NEXT_PUBLIC_USAR_EXEMPLO=1): dados de exemplo, na hora.
 * Com Supabase: busca ativos (ações), cotações e fundamentos e ouve as
 * mudanças de `cotacoes` pelo Realtime para o preço piscar.
 */

export type Estado = "carregando" | "pronto" | "erro";

/** Último movimento de preço de cada ação, para piscar. `versao` muda a cada pisca. */
export type Pisca = { direcao: "sobe" | "cai"; versao: number };

type Base = { ativos: Ativo[]; cotacoes: Map<string, Cotacao>; fundamentos: Map<string, Fundamentos> };

function porId<T extends { ativo_id: string }>(lista: readonly T[]): Map<string, T> {
  return new Map(lista.map((x) => [x.ativo_id, x]));
}

function baseExemplo(): Base {
  return {
    ativos: ativosExemplo.filter((a) => a.tipo === "acao").sort((a, b) => a.ordem - b.ordem),
    cotacoes: porId(cotacoesExemplo),
    fundamentos: porId(fundamentosExemplo),
  };
}

async function buscarBase(): Promise<Base> {
  const sb = supabaseNavegador();
  const ativos = await sb.from("ativos").select("*").eq("tipo", "acao").order("ordem");
  if (ativos.error) throw ativos.error;
  const ids = ativos.data.map((a) => a.id);
  const [cot, fund] = await Promise.all([
    sb.from("cotacoes").select("*").in("ativo_id", ids),
    sb.from("fundamentos").select("*").in("ativo_id", ids),
  ]);
  if (cot.error) throw cot.error;
  if (fund.error) throw fund.error;
  return { ativos: ativos.data, cotacoes: porId(cot.data), fundamentos: porId(fund.data) };
}

export type DadosAcoes = {
  linhas: LinhaAcao[];
  estado: Estado;
  exemplo: boolean;
  piscas: ReadonlyMap<string, Pisca>;
  /** Põe na lista uma ação que acabou de ser criada (botão "Nova ação"), sem recarregar. */
  acrescentar: (ativo: Ativo, cotacao: Cotacao | null) => void;
};

/** Todas as ações com teto, margem, DY etc., ao vivo. */
export function useAcoes(): DadosAcoes {
  const exemplo = usarExemplo();
  const [base, setBase] = useState<Base | null>(() => (exemplo ? baseExemplo() : null));
  const [estado, setEstado] = useState<Estado>(exemplo ? "pronto" : "carregando");
  const [piscas, setPiscas] = useState<ReadonlyMap<string, Pisca>>(() => new Map());
  const idCanal = useId().replace(/[^a-zA-Z0-9]/g, "");

  useEffect(() => {
    if (exemplo) return;
    let ativo = true;
    buscarBase()
      .then((b) => {
        if (!ativo) return;
        setBase(b);
        setEstado("pronto");
      })
      .catch(() => {
        if (ativo) setEstado("erro");
      });

    const sb = supabaseNavegador();
    const canal = sb
      .channel(`teto-cotacoes-${idCanal}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cotacoes" }, (msg) => {
        const nova = msg.new as Partial<Cotacao>;
        if (!nova || typeof nova.ativo_id !== "string" || typeof nova.preco !== "number") return;
        const cot = nova as Cotacao;
        setBase((b) => {
          if (!b || !b.ativos.some((a) => a.id === cot.ativo_id)) return b;
          const antiga = b.cotacoes.get(cot.ativo_id);
          if (antiga && antiga.preco !== cot.preco) {
            const direcao = cot.preco > antiga.preco ? "sobe" : "cai";
            setPiscas((p) => {
              const m = new Map(p);
              m.set(cot.ativo_id, { direcao, versao: (p.get(cot.ativo_id)?.versao ?? 0) + 1 });
              return m;
            });
          }
          const cotacoes = new Map(b.cotacoes);
          cotacoes.set(cot.ativo_id, cot);
          return { ...b, cotacoes };
        });
      })
      .subscribe();

    return () => {
      ativo = false;
      void sb.removeChannel(canal);
    };
  }, [exemplo, idCanal]);

  const linhas = useMemo(
    () => (base ? base.ativos.map((a) => montarLinha(a, base.cotacoes.get(a.id), base.fundamentos.get(a.id))) : []),
    [base],
  );

  const acrescentar = useCallback((ativo: Ativo, cotacao: Cotacao | null) => {
    setBase((b) => {
      if (!b || b.ativos.some((a) => a.id === ativo.id)) return b;
      const cotacoes = new Map(b.cotacoes);
      if (cotacao) cotacoes.set(ativo.id, cotacao);
      return { ...b, ativos: [...b.ativos, ativo], cotacoes };
    });
  }, []);

  return { linhas, estado, exemplo, piscas, acrescentar };
}

type Resultado<T> = { dados: T; estado: Estado };

/** Proventos dos últimos 5 anos, do mais novo para o mais antigo. */
export function useDividendos(ticker: string): Resultado<Dividendo[]> {
  const exemplo = usarExemplo();
  const doExemplo = useMemo(
    () =>
      dividendosExemplo
        .filter((d) => d.ativo_id === ticker)
        .sort((a, b) => b.data_com.localeCompare(a.data_com)),
    [ticker],
  );
  const [real, setReal] = useState<Resultado<Dividendo[]>>({ dados: [], estado: "carregando" });

  useEffect(() => {
    if (exemplo) return;
    let ativo = true;
    const desde = new Date();
    desde.setFullYear(desde.getFullYear() - 5);
    supabaseNavegador()
      .from("dividendos")
      .select("*")
      .eq("ativo_id", ticker)
      .gte("data_com", desde.toISOString().slice(0, 10))
      .order("data_com", { ascending: false })
      .then(({ data, error }) => {
        if (!ativo) return;
        setReal(error ? { dados: [], estado: "erro" } : { dados: data, estado: "pronto" });
      });
    return () => {
      ativo = false;
    };
  }, [exemplo, ticker]);

  return exemplo ? { dados: doExemplo, estado: "pronto" } : real;
}

export type PontoPreco = { ts: string; preco: number };

/** Preço do último ano (tabela `historico`). No modo exemplo, uma série inventada. */
export function useHistoricoAno(ticker: string, precoAtual: number | null): Resultado<PontoPreco[]> {
  const exemplo = usarExemplo();
  const doExemplo = useMemo(
    () => (precoAtual === null ? [] : serieAnoExemplo(ticker, precoAtual)),
    [ticker, precoAtual],
  );
  const [real, setReal] = useState<Resultado<PontoPreco[]>>({ dados: [], estado: "carregando" });

  useEffect(() => {
    if (exemplo) return;
    let ativo = true;
    const desde = new Date(Date.now() - 365 * 86_400_000).toISOString();
    supabaseNavegador()
      .from("historico")
      .select("ts,preco")
      .eq("ativo_id", ticker)
      .gte("ts", desde)
      .order("ts", { ascending: false })
      .limit(2000)
      .then(({ data, error }) => {
        if (!ativo) return;
        setReal(error ? { dados: [], estado: "erro" } : { dados: [...data].reverse(), estado: "pronto" });
      });
    return () => {
      ativo = false;
    };
  }, [exemplo, ticker]);

  return exemplo ? { dados: doExemplo, estado: "pronto" } : real;
}
