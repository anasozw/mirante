"use client";

export const CHAVE_TEMA = "mirante-tema";

/**
 * Script que roda antes da pintura (no <head>) e aplica o tema salvo,
 * evitando piscar claro→escuro.
 */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("${CHAVE_TEMA}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

function temaAtual(): "light" | "dark" {
  const salvo = document.documentElement.getAttribute("data-theme");
  if (salvo === "light" || salvo === "dark") return salvo;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Alterna claro/escuro e lembra a escolha. */
export function BotaoTema() {
  function alternar() {
    const novo = temaAtual() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", novo);
    try {
      localStorage.setItem(CHAVE_TEMA, novo);
    } catch {
      // sem localStorage: vale só até recarregar
    }
  }
  return (
    <button
      type="button"
      onClick={alternar}
      title="Alternar tema claro/escuro"
      aria-label="Alternar tema claro/escuro"
      className="min-h-10 cursor-pointer border-2 border-linha bg-cartao px-2.5 font-semibold"
    >
      <span aria-hidden="true">◐</span>
    </button>
  );
}
