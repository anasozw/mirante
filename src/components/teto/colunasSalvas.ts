"use client";

import { useSyncExternalStore } from "react";
import { COLUNAS_PADRAO, lerColunas, type ChaveColuna } from "./opcoesTabela";

/**
 * Colunas ligadas na tabela do Preço-teto, guardadas no localStorage.
 * Mesmo jeito do `simuladorSalvo.ts`: no servidor e na hidratação, o padrão.
 */

export const CHAVE_COLUNAS = "bullio-teto-colunas";

const ouvintes = new Set<() => void>();
let memoria: string | null = null;
let ultimoBruto: string | null | undefined;
let ultimo: readonly ChaveColuna[] = COLUNAS_PADRAO;

function lerBruto(): string | null {
  try {
    return localStorage.getItem(CHAVE_COLUNAS) ?? memoria;
  } catch {
    return memoria;
  }
}

function instantaneo(): readonly ChaveColuna[] {
  const bruto = lerBruto();
  if (bruto !== ultimoBruto) {
    ultimoBruto = bruto;
    ultimo = lerColunas(bruto);
  }
  return ultimo;
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE_COLUNAS) ouvinte();
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}

export function salvarColunas(colunas: readonly ChaveColuna[]): void {
  const bruto = JSON.stringify(colunas);
  memoria = bruto;
  try {
    localStorage.setItem(CHAVE_COLUNAS, bruto);
  } catch {
    // sem localStorage: fica só na memória
  }
  for (const o of ouvintes) o();
}

export function useColunasSalvas(): readonly ChaveColuna[] {
  return useSyncExternalStore(assinar, instantaneo, () => COLUNAS_PADRAO);
}
