"use client";

import { useSyncExternalStore } from "react";
import { PERIODOS, type Periodo } from "./calculos";

/** Escolhas dos controles das bolhas, guardadas no localStorage. */
export type PreferenciasBolhas = {
  vista: "bolhas" | "lista";
  periodo: Periodo;
  tamanho: "variacao" | "mercado";
  top: 20 | 50 | 100;
};

export const PREFERENCIAS_PADRAO: PreferenciasBolhas = { vista: "bolhas", periodo: "24h", tamanho: "variacao", top: 20 };

const CHAVE = "bullio-cripto-bolhas";

/** Lê o JSON guardado; o que for inválido volta ao padrão. Exportado para teste. */
export function lerPreferencias(texto: string | null): PreferenciasBolhas {
  let p: Partial<Record<keyof PreferenciasBolhas, unknown>> = {};
  try {
    const lido: unknown = texto ? JSON.parse(texto) : {};
    if (lido && typeof lido === "object") p = lido as typeof p;
  } catch {
    // JSON quebrado: padrão
  }
  const d = PREFERENCIAS_PADRAO;
  return {
    vista: p.vista === "lista" || p.vista === "bolhas" ? p.vista : d.vista,
    periodo: PERIODOS.includes(p.periodo as Periodo) ? (p.periodo as Periodo) : d.periodo,
    tamanho: p.tamanho === "mercado" || p.tamanho === "variacao" ? p.tamanho : d.tamanho,
    top: p.top === 20 || p.top === 50 || p.top === 100 ? p.top : d.top,
  };
}

const ouvintes = new Set<() => void>();
let memoria: string | null = null;
let cache: { texto: string | null; valor: PreferenciasBolhas } | null = null;

function lerTexto(): string | null {
  if (memoria !== null) return memoria; // o que foi escolhido nesta visita
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null; // sem localStorage: padrão
  }
}

function instantaneo(): PreferenciasBolhas {
  const texto = lerTexto();
  if (!cache || cache.texto !== texto) cache = { texto, valor: lerPreferencias(texto) };
  return cache.valor;
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function definirPreferencias(mudanca: Partial<PreferenciasBolhas>): void {
  const texto = JSON.stringify({ ...instantaneo(), ...mudanca });
  memoria = texto;
  try {
    localStorage.setItem(CHAVE, texto);
  } catch {
    // sem localStorage: fica em memória
  }
  for (const o of ouvintes) o();
}

/** Escolhas atuais. No servidor (e na hidratação), o padrão. */
export function usePreferenciasBolhas(): PreferenciasBolhas {
  return useSyncExternalStore(assinar, instantaneo, () => PREFERENCIAS_PADRAO);
}
