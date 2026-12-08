"use client";

import { startTransition, useEffect, useId, useState } from "react";
import { noticiasExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Noticia } from "@/types";

/** A tela mostra as notícias das últimas 24 h. */
export const JANELA_MS = 24 * 60 * 60 * 1000;
/** De quanto em quanto tempo o "há X min" é refeito. */
const RELOGIO_MS = 30_000;

export type OpcoesNoticias = {
  /** Só um tema (ex.: "cripto"). */
  tema?: string;
  /** Só as que citam este ativo (id da tabela `ativos`, ex.: "BTC", "PETR4"). */
  ativo?: string;
  /** Máximo de notícias. Padrão: 300. */
  limite?: number;
};

export type EstadoNoticias = {
  /** Mais novas primeiro; as que chegaram pelo Realtime nesta visita vêm no topo. */
  noticias: Noticia[];
  /** Agora (ms), para o "há X min". `null` até montar no navegador. */
  agora: number | null;
  /** Ids das que chegaram pelo Realtime nesta visita. */
  novas: ReadonlySet<number>;
  carregando: boolean;
  erro: string | null;
  /** `true` com os dados de exemplo (sem Supabase). */
  exemplo: boolean;
};

const porData = (a: Noticia, b: Noticia) => Date.parse(b.publicada_em) - Date.parse(a.publicada_em);

/** Ordem da tela: as que chegaram agora (a mais recente primeiro), depois o resto por data. */
export function ordenar(noticias: readonly Noticia[], chegada: ReadonlyMap<number, number>): Noticia[] {
  return [...noticias].sort((a, b) => {
    const ca = chegada.get(a.id);
    const cb = chegada.get(b.id);
    if (ca !== undefined || cb !== undefined) return (cb ?? -1) - (ca ?? -1);
    return porData(a, b);
  });
}

/** Tira as notícias com mais de 24 h. */
export function dentroDaJanela(noticias: readonly Noticia[], agora: number): Noticia[] {
  return noticias.filter((n) => agora - Date.parse(n.publicada_em) <= JANELA_MS);
}

const INICIAL: EstadoNoticias = {
  noticias: [],
  agora: null,
  novas: new Set(),
  carregando: true,
  erro: null,
  exemplo: false,
};

/**
 * Notícias das últimas 24 h, lidas no navegador. Com Supabase, novas entram pelo Realtime
 * (INSERT) e as fontes juntadas pelo coletor chegam por UPDATE. Sem Supabase, usa os dados de exemplo.
 */
export function useNoticias({ tema, ativo, limite = 300 }: OpcoesNoticias = {}): EstadoNoticias {
  const [estado, setEstado] = useState<EstadoNoticias>(INICIAL);
  const idCanal = useId();

  useEffect(() => {
    let montado = true;
    const idAtivo = ativo?.toUpperCase();
    // o Realtime não filtra dentro de arrays: quem pede um ativo filtra aqui
    const serve = (n: Noticia) => !idAtivo || (n.ativos ?? []).includes(idAtivo);
    const chegada = new Map<number, number>();
    const atualizar = (fn: (e: EstadoNoticias) => EstadoNoticias) => {
      if (montado) startTransition(() => setEstado(fn));
    };
    const relogio = setInterval(() => {
      const agora = Date.now();
      atualizar((e) => ({ ...e, agora, noticias: dentroDaJanela(e.noticias, agora) }));
    }, RELOGIO_MS);

    if (usarExemplo()) {
      const agora = Date.now();
      const lista = noticiasExemplo(new Date(agora)).filter((n) => (!tema || n.tema === tema) && serve(n));
      atualizar(() => ({ ...INICIAL, noticias: lista.slice(0, limite), agora, carregando: false, exemplo: true }));
      return () => {
        montado = false;
        clearInterval(relogio);
      };
    }

    const db = supabaseNavegador();
    const desde = new Date(Date.now() - JANELA_MS).toISOString();

    let consulta = db.from("noticias").select("*").gte("publicada_em", desde);
    if (tema) consulta = consulta.eq("tema", tema);
    if (idAtivo) consulta = consulta.contains("ativos", [idAtivo]);
    consulta
      .order("publicada_em", { ascending: false })
      .limit(limite)
      .then(({ data, error }) => {
        const agora = Date.now();
        atualizar((e) => {
          if (error) return { ...e, agora, carregando: false, erro: "Não foi possível carregar as notícias." };
          // junta com o que o Realtime já trouxe enquanto a consulta rodava
          const ids = new Set(e.noticias.map((n) => n.id));
          const todas = [...e.noticias, ...(data ?? []).filter((n) => !ids.has(n.id))];
          return { ...e, agora, carregando: false, erro: null, noticias: ordenar(todas, chegada).slice(0, limite) };
        });
      });

    const filtro = tema ? { filter: `tema=eq.${tema}` } : {};
    const canal = db
      .channel(`noticias${idCanal}`)
      .on<Noticia>("postgres_changes", { event: "INSERT", schema: "public", table: "noticias", ...filtro }, ({ new: n }) => {
        const agora = Date.now();
        if (agora - Date.parse(n.publicada_em) > JANELA_MS || !serve(n)) return;
        chegada.set(n.id, agora);
        atualizar((e) => {
          const novas = new Set(e.novas).add(n.id);
          const todas = [n, ...e.noticias.filter((x) => x.id !== n.id)];
          return { ...e, agora, novas, noticias: ordenar(todas, chegada).slice(0, limite) };
        });
      })
      .on<Noticia>("postgres_changes", { event: "UPDATE", schema: "public", table: "noticias", ...filtro }, ({ new: n }) => {
        atualizar((e) => ({ ...e, noticias: e.noticias.map((x) => (x.id === n.id ? { ...x, ...n } : x)) }));
      })
      .subscribe();

    return () => {
      montado = false;
      clearInterval(relogio);
      void db.removeChannel(canal);
    };
  }, [tema, ativo, limite, idCanal]);

  return estado;
}
