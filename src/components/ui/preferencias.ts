/**
 * Preferências guardadas no navegador (localStorage) e o script que as aplica
 * no <html> antes da primeira pintura, para não piscar ao recarregar.
 * Sem "use client": o layout (Server Component) importa SCRIPT_INICIAL daqui.
 */

export const CHAVE_TEMA = "bullio-tema";
export const CHAVE_MENU = "bullio-menu-recolhido";

/** Aplica tema (data-theme) e menu recolhido (data-menu) salvos. */
export const SCRIPT_INICIAL = `(function(){var d=document.documentElement;try{var t=localStorage.getItem("${CHAVE_TEMA}");if(t==="light"||t==="dark")d.setAttribute("data-theme",t)}catch(e){}try{if(localStorage.getItem("${CHAVE_MENU}")==="1")d.setAttribute("data-menu","recolhido")}catch(e){}})()`;
