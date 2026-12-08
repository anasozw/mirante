"use client";

import { useEffect, useRef, useState } from "react";
import type { Ativo } from "@/types/banco";

type Props = {
  ativo: Pick<Ativo, "id" | "nome" | "logo_url">;
  /** Diâmetro em px. Padrão: 28. */
  tamanho?: number;
  className?: string;
};

const LIGACOES = new Set(["de", "do", "da", "dos", "das", "e", "&"]);

/**
 * Até 2 letras para o círculo sem logo: iniciais do nome quando ele tem duas
 * palavras ou mais ("Banco do Brasil" → "BB"), senão o começo do id ("BTC" → "BT").
 */
export function iniciais(ativo: Pick<Ativo, "id" | "nome">): string {
  const palavras = ativo.nome
    .split(/[\s/-]+/)
    .filter((p) => p && !LIGACOES.has(p.toLowerCase()) && /^\p{L}/u.test(p));
  if (palavras.length >= 2) return (palavras[0][0] + palavras[1][0]).toUpperCase();
  return ativo.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
}

/**
 * Logo do ativo (`ativos.logo_url`), redondo. Sem logo, ou se a imagem não carrega,
 * um círculo com as iniciais. É decorativo: o nome do ativo vai ao lado, em texto.
 */
export function LogoAtivo({ ativo, tamanho = 28, className = "" }: Props) {
  const [falhou, setFalhou] = useState<string | null>(null);
  const url = ativo.logo_url && falhou !== ativo.logo_url ? ativo.logo_url : null;
  const img = useRef<HTMLImageElement>(null);

  // a imagem pode falhar antes da hidratação (o onError ainda não existia): confere ao montar
  useEffect(() => {
    const el = img.current;
    if (el && url && el.complete && el.naturalWidth === 0) setFalhou(url);
  }, [url]);
  const estilo = { width: tamanho, height: tamanho };
  if (url) {
    return (
      // logos vêm de domínios variados (CoinGecko, brapi): <img> simples, sem otimização do Next
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={img}
        src={url}
        alt=""
        aria-hidden="true"
        width={tamanho}
        height={tamanho}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFalhou(url)}
        className={`inline-block shrink-0 rounded-full bg-cartao object-contain ${className}`}
        style={estilo}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-full bg-realce font-extrabold text-sobre-realce ${className}`}
      style={{ ...estilo, fontSize: Math.max(9, Math.round(tamanho * 0.38)) }}
    >
      {iniciais(ativo)}
    </span>
  );
}
