"use client";

import { useSyncExternalStore } from "react";

/**
 * Ações favoritas do calendário (estrela), guardadas no localStorage.
 * Mesmo jeito de `src/components/teto/simuladorSalvo.ts`: sem localStorage
 * (modo privado, bloqueado), vale só até recarregar.
 */

export const CHAVE_FAVORITAS = "bullio-favoritas";

const NENHUMA: readonly string[] = [];

/** Converte o texto salvo numa lista de tickers; ignora o que vier inválido. */
export function lerFavoritas(bruto: string | null): readonly string[] {
  if (!bruto) return NENHUMA;
  try {
    const x: unknown = JSON.parse(bruto);
    if (!Array.isArray(x)) return NENHUMA;
    const validos = x.filter((t): t is string => typeof t === "string" && /^[A-Z0-9]{4,8}$/.test(t));
    return [...new Set(validos)];
  } catch {
    return NENHUMA;
  }
}

/** Liga ou desliga um ticker na lista. */
export function alternar(lista: readonly string[], ticker: string): string[] {
  return lista.includes(ticker) ? lista.filter((t) => t !== ticker) : [...lista, ticker];
}

const ouvintes = new Set<() => void>();
let memoria: string | null = null; // usado quando o localStorage falha
let ultimoBruto: string | null | undefined;
let ultimaLista: readonly string[] = NENHUMA;

function lerBruto(): string | null {
  try {
    return localStorage.getItem(CHAVE_FAVORITAS) ?? memoria;
  } catch {
    return memoria;
  }
}

function instantaneo(): readonly string[] {
  const bruto = lerBruto();
  if (bruto !== ultimoBruto) {
    ultimoBruto = bruto;
    ultimaLista = lerFavoritas(bruto);
  }
  return ultimaLista;
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE_FAVORITAS) ouvinte();
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}

export function alternarFavorita(ticker: string): void {
  const bruto = JSON.stringify(alternar(instantaneo(), ticker));
  memoria = bruto;
  try {
    localStorage.setItem(CHAVE_FAVORITAS, bruto);
  } catch {
    // sem localStorage: fica só na memória
  }
  for (const o of ouvintes) o();
}

/** Tickers favoritos. No servidor (e na hidratação), nenhum. */
export function useFavoritas(): readonly string[] {
  return useSyncExternalStore(assinar, instantaneo, () => NENHUMA);
}
