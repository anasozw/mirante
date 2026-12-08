"use client";

import type { ReactNode } from "react";
import { ListaNoticias } from "./ListaNoticias";
import { useNoticias } from "./useNoticias";

type Props = {
  /** Só um tema (ex.: "cripto"). */
  tema?: string;
  /** Só as que citam este ativo (ex.: "BTC" na página da cripto, "PETR4" na da ação). */
  ativo?: string;
  /** Máximo de itens. Padrão: 5. */
  limite?: number;
  /** Variação de cada ativo para mostrar nos chips (ex.: a de 24 h na Cripto). */
  variacoes?: Readonly<Record<string, number | null | undefined>>;
  /** Mostra o tema em cada item. Padrão: false (quem filtra por tema já sabe qual é). */
  mostrarTema?: boolean;
  vazio?: ReactNode;
  className?: string;
};

/**
 * Lista curta e ao vivo das notícias das últimas 24 h, para usar em outras telas
 * (ex.: "Por que o cripto está assim" na Cripto: `<NoticiasRecentes tema="cripto" limite={5} />`;
 * na página de um ativo: `<NoticiasRecentes ativo="BTC" />`).
 */
export function NoticiasRecentes({ tema, ativo, limite = 5, variacoes, mostrarTema = false, vazio, className }: Props) {
  const { noticias, agora, novas, carregando, erro } = useNoticias({ tema, ativo, limite });
  if (carregando) return <div className={`border-2 border-linha px-4 py-6 text-mudo ${className ?? ""}`}>Carregando…</div>;
  return (
    <ListaNoticias
      noticias={noticias}
      agora={agora}
      novas={novas}
      variacoes={variacoes}
      mostrarTema={mostrarTema}
      vazio={erro ?? vazio ?? "Nenhuma notícia nas últimas 24 h."}
      className={className}
    />
  );
}
