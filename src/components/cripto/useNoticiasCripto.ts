"use client";

import { useEffect, useState } from "react";
import { REFERENCIA_EXEMPLO, noticiasExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Noticia } from "@/types/banco";

const LIMITE = 5;
const DIA_MS = 24 * 3_600_000;
/** De quanto em quanto tempo o "há X min" anda. */
const RELOGIO_MS = 30_000;

/** As `limite` mais recentes de cripto das últimas 24 h. Exportado para teste. */
export function filtrarNoticiasCripto(noticias: readonly Noticia[], agora: number, limite = LIMITE): Noticia[] {
  return noticias
    .filter((n) => n.tema === "cripto")
    .filter((n) => {
      const t = new Date(n.publicada_em).getTime();
      return t <= agora + 60_000 && agora - t <= DIA_MS;
    })
    .sort((a, b) => (a.publicada_em < b.publicada_em ? 1 : a.publicada_em > b.publicada_em ? -1 : 0))
    .slice(0, limite);
}

export type NoticiasCripto = {
  noticias: Noticia[];
  /** Horário (ms) usado no "há X min"; `null` antes de montar. */
  agora: number | null;
  carregando: boolean;
};

/**
 * Notícias de cripto das últimas 24 h (tabela `noticias`, tema `cripto`), com Realtime.
 * Sem Supabase, usa `noticiasExemplo()`; o relógio parte do horário de referência dos
 * exemplos e anda junto com o tempo real, para o "há X min" mudar.
 */
export function useNoticiasCripto(): NoticiasCripto {
  const exemplo = usarExemplo();
  const [todas, setTodas] = useState<Noticia[]>(() => (exemplo ? noticiasExemplo() : []));
  const [agora, setAgora] = useState<number | null>(() => (exemplo ? REFERENCIA_EXEMPLO.getTime() : null));
  const [carregando, setCarregando] = useState(!exemplo);

  // Relógio do "há X min".
  useEffect(() => {
    const montagem = Date.now();
    const andar = () =>
      setAgora(exemplo ? REFERENCIA_EXEMPLO.getTime() + (Date.now() - montagem) : Date.now());
    const primeiro = setTimeout(andar, 0);
    const intervalo = setInterval(andar, RELOGIO_MS);
    return () => {
      clearTimeout(primeiro);
      clearInterval(intervalo);
    };
  }, [exemplo]);

  useEffect(() => {
    if (exemplo) return;
    const sb = supabaseNavegador();
    let vivo = true;
    const carregar = async () => {
      const desde = new Date(Date.now() - DIA_MS).toISOString();
      const { data } = await sb
        .from("noticias")
        .select("*")
        .eq("tema", "cripto")
        .gte("publicada_em", desde)
        .order("publicada_em", { ascending: false })
        .limit(LIMITE);
      if (!vivo) return;
      if (data) setTodas(data);
      setCarregando(false);
    };
    const canal = sb
      .channel(`noticias-cripto-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "noticias" }, () => void carregar())
      .subscribe();
    void carregar();
    return () => {
      vivo = false;
      void sb.removeChannel(canal);
    };
  }, [exemplo]);

  return {
    noticias: agora === null ? [] : filtrarNoticiasCripto(todas, agora),
    agora,
    carregando,
  };
}
