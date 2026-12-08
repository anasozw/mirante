"use client";

import { useSyncExternalStore } from "react";
import type { Modelo } from "./calculos";
import { RENDIMENTO_MAX, RENDIMENTO_MIN, rendimentoValido } from "./util";

/**
 * Último simulador usado (ação, modelo, rendimento), guardado no localStorage.
 * Vale para o simulador do Preço-teto e o da página da ação.
 * Sem localStorage (modo privado, bloqueado): funciona só até recarregar.
 */

export const CHAVE_SIMULADOR = "bullio-simulador";

export type EstadoSimulador = { ticker: string | null; modelo: Modelo; rendimento: number };

export const SIMULADOR_PADRAO: EstadoSimulador = { ticker: null, modelo: "bazin", rendimento: 6 };

/** Converte o texto salvo; ignora o que vier inválido. */
export function lerEstado(bruto: string | null): EstadoSimulador {
  if (!bruto) return SIMULADOR_PADRAO;
  try {
    const x: unknown = JSON.parse(bruto);
    if (typeof x !== "object" || x === null) return SIMULADOR_PADRAO;
    const o = x as Record<string, unknown>;
    return {
      ticker: typeof o.ticker === "string" && /^[A-Z0-9]{4,8}$/.test(o.ticker) ? o.ticker : null,
      modelo: o.modelo === "graham" ? "graham" : "bazin",
      rendimento: rendimentoValido(o.rendimento) ?? SIMULADOR_PADRAO.rendimento,
    };
  } catch {
    return SIMULADOR_PADRAO;
  }
}

const ouvintes = new Set<() => void>();
let memoria: string | null = null; // usado quando o localStorage falha
let ultimoBruto: string | null | undefined;
let ultimoEstado = SIMULADOR_PADRAO;

function lerBruto(): string | null {
  try {
    return localStorage.getItem(CHAVE_SIMULADOR) ?? memoria;
  } catch {
    return memoria;
  }
}

function instantaneo(): EstadoSimulador {
  const bruto = lerBruto();
  if (bruto !== ultimoBruto) {
    ultimoBruto = bruto;
    ultimoEstado = lerEstado(bruto);
  }
  return ultimoEstado;
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const aoMudarOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE_SIMULADOR) ouvinte();
  };
  window.addEventListener("storage", aoMudarOutraAba);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarOutraAba);
  };
}

export function salvarSimulador(parcial: Partial<EstadoSimulador>): void {
  const novo = { ...instantaneo(), ...parcial };
  novo.rendimento = Math.min(RENDIMENTO_MAX, Math.max(RENDIMENTO_MIN, novo.rendimento));
  const bruto = JSON.stringify(novo);
  memoria = bruto;
  try {
    localStorage.setItem(CHAVE_SIMULADOR, bruto);
  } catch {
    // sem localStorage: fica só na memória
  }
  for (const o of ouvintes) o();
}

/** Estado salvo. No servidor (e na hidratação), o padrão. */
export function useSimuladorSalvo(): EstadoSimulador {
  return useSyncExternalStore(assinar, instantaneo, () => SIMULADOR_PADRAO);
}
