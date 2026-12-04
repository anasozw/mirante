"use client";

import { useSyncExternalStore } from "react";
import { CHAVE_MENU } from "./preferencias";

/**
 * Estado "menu recolhido" (desktop). Fica no atributo data-menu do <html>
 * (o CSS usa para a largura) e no localStorage (para continuar ao recarregar).
 */

const ouvintes = new Set<() => void>();

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

function lerRecolhido(): boolean {
  return document.documentElement.getAttribute("data-menu") === "recolhido";
}

export function definirRecolhido(recolhido: boolean): void {
  const raiz = document.documentElement;
  if (recolhido) raiz.setAttribute("data-menu", "recolhido");
  else raiz.removeAttribute("data-menu");
  try {
    localStorage.setItem(CHAVE_MENU, recolhido ? "1" : "0");
  } catch {
    // sem localStorage: vale só até recarregar
  }
  for (const o of ouvintes) o();
}

/** `true` se o menu está recolhido. No servidor, `false`. */
export function useMenuRecolhido(): boolean {
  return useSyncExternalStore(assinar, lerRecolhido, () => false);
}
