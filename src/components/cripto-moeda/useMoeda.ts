"use client";

import { startTransition, useEffect, useState } from "react";
import {
  ativosExemplo,
  criptoDetalhesExemplo,
  criptosTop50Exemplo,
  historicoDiarioExemplo,
  noticiasExemplo,
  usarExemplo,
} from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Ativo, Cotacao, CriptoDetalhes, Noticia, PontoDiario } from "@/types/banco";
import { JANELA_NOTICIAS_MS, noticiasDoAtivo } from "./calculos";

export type DadosMoeda = {
  /** `null` se a moeda não existe (ou ainda está carregando). */
  ativo: Ativo | null;
  /** Cotação inicial, só das moedas de exemplo fora do seed (as outras vêm do `useCotacoes`). */
  cotacaoFixa: Cotacao | null;
  detalhes: CriptoDetalhes | null;
  /** Fechamentos diários em US$, do mais antigo ao mais novo. */
  diario: PontoDiario[];
  /** Fechamentos diários do USDBRL (para o gráfico em R$). */
  cambio: PontoDiario[];
  carregando: boolean;
  erro: string | null;
  exemplo: boolean;
};

const VAZIO: DadosMoeda = {
  ativo: null,
  cotacaoFixa: null,
  detalhes: null,
  diario: [],
  cambio: [],
  carregando: true,
  erro: null,
  exemplo: false,
};

const num = (x: unknown) => Number(x);

/** O PostgREST devolve no máximo 1000 linhas por vez: lê em páginas. */
async function lerDiario(id: string): Promise<PontoDiario[]> {
  const db = supabaseNavegador();
  const linhas: PontoDiario[] = [];
  for (let de = 0; de < 20_000; de += 1000) {
    const { data, error } = await db
      .from("historico_diario")
      .select("*")
      .eq("ativo_id", id)
      .order("data", { ascending: true })
      .range(de, de + 999);
    if (error) throw error;
    linhas.push(...data.map((l) => ({ ...l, fechamento: num(l.fechamento) })));
    if (data.length < 1000) break;
  }
  return linhas;
}

const numOuNulo = (x: unknown) => (x === null || x === undefined ? null : Number(x));

function normalizarDetalhes(d: CriptoDetalhes): CriptoDetalhes {
  return {
    ...d,
    circulante: numOuNulo(d.circulante),
    oferta_total: numOuNulo(d.oferta_total),
    oferta_max: numOuNulo(d.oferta_max),
    fdv: numOuNulo(d.fdv),
    ath: numOuNulo(d.ath),
    atl: numOuNulo(d.atl),
  };
}

/** Ativo, detalhes e histórico diário de uma cripto (Supabase ou dados de exemplo). */
export function useMoeda(id: string): DadosMoeda {
  // guarda de qual moeda são os dados: ao trocar de moeda, volta a "carregando" sem setState no efeito
  const [dados, setDados] = useState<DadosMoeda & { de: string | null }>({ ...VAZIO, de: null });

  useEffect(() => {
    let vivo = true;
    const pronto = (d: DadosMoeda) => {
      if (vivo) startTransition(() => setDados({ ...d, de: id }));
    };

    if (usarExemplo()) {
      const ativo =
        ativosExemplo.find((a) => a.id === id && a.tipo === "cripto") ??
        criptosTop50Exemplo.ativos.find((a) => a.id === id) ??
        null;
      pronto({
        ativo,
        cotacaoFixa: criptosTop50Exemplo.cotacoes.find((c) => c.ativo_id === id) ?? null,
        detalhes: criptoDetalhesExemplo.find((d) => d.ativo_id === id) ?? null,
        diario: historicoDiarioExemplo(id),
        cambio: historicoDiarioExemplo("USDBRL"),
        carregando: false,
        erro: null,
        exemplo: true,
      });
      return () => {
        vivo = false;
      };
    }

    (async () => {
      const db = supabaseNavegador();
      const [ativo, detalhes, diario, cambio] = await Promise.all([
        db.from("ativos").select("*").eq("id", id).eq("tipo", "cripto").maybeSingle(),
        db.from("cripto_detalhes").select("*").eq("ativo_id", id).maybeSingle(),
        lerDiario(id),
        lerDiario("USDBRL"),
      ]);
      if (ativo.error) throw ativo.error;
      pronto({
        ativo: ativo.data,
        cotacaoFixa: null,
        detalhes: detalhes.data ? normalizarDetalhes(detalhes.data) : null,
        diario,
        cambio,
        carregando: false,
        erro: null,
        exemplo: false,
      });
    })().catch(() => pronto({ ...VAZIO, carregando: false, erro: "Não foi possível carregar os dados da moeda." }));

    return () => {
      vivo = false;
    };
  }, [id]);

  const { de, ...resto } = dados;
  return de === id ? resto : VAZIO;
}

export type NoticiasMoeda = { noticias: Noticia[]; agora: number | null; carregando: boolean; erro: string | null };

/**
 * Notícias das últimas 72 h que citam a moeda. Lê uma vez e recebe as novas pelo Realtime.
 * (O `NoticiasRecentes` ainda não filtra por ativo nem aceita 72 h: pedido no PENDENCIAS.md.)
 */
export function useNoticiasMoeda(id: string): NoticiasMoeda {
  const [estado, setEstado] = useState<NoticiasMoeda>({ noticias: [], agora: null, carregando: true, erro: null });

  useEffect(() => {
    let vivo = true;
    const atualizar = (fn: (e: NoticiasMoeda) => NoticiasMoeda) => {
      if (vivo) startTransition(() => setEstado(fn));
    };

    if (usarExemplo()) {
      const agora = Date.now();
      atualizar(() => ({ noticias: noticiasDoAtivo(noticiasExemplo(new Date(agora)), id, agora), agora, carregando: false, erro: null }));
      return () => {
        vivo = false;
      };
    }

    const db = supabaseNavegador();
    const desde = new Date(Date.now() - JANELA_NOTICIAS_MS).toISOString();
    db.from("noticias")
      .select("*")
      .contains("ativos", [id])
      .gte("publicada_em", desde)
      .order("publicada_em", { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        const agora = Date.now();
        atualizar((e) =>
          error
            ? { ...e, agora, carregando: false, erro: "Não foi possível carregar as notícias." }
            : { agora, carregando: false, erro: null, noticias: noticiasDoAtivo([...e.noticias, ...(data ?? [])], id, agora) },
        );
      });

    const canal = db
      .channel(`noticias-moeda-${id}-${Math.round(Date.now() % 1e6)}`)
      .on<Noticia>("postgres_changes", { event: "INSERT", schema: "public", table: "noticias" }, ({ new: n }) => {
        if (!(n.ativos ?? []).includes(id)) return;
        const agora = Date.now();
        atualizar((e) => ({ ...e, agora, noticias: noticiasDoAtivo([n, ...e.noticias.filter((x) => x.id !== n.id)], id, agora) }));
      })
      .subscribe();

    return () => {
      vivo = false;
      void db.removeChannel(canal);
    };
  }, [id]);

  return estado;
}
