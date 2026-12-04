/** Utilidades de texto usadas pela classificação e pelo agrupamento. */

/** Tira acentos (mantém maiúsculas): "Petróleo à vista" → "Petroleo a vista". */
export function semAcento(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "");
}

/** Minúsculas e sem acento, para comparar. */
export function normalizar(s: string): string {
  return semAcento(s).toLowerCase();
}

/** Escapa um texto para usar dentro de uma RegExp. */
export function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * RegExp que acha `termo` como palavra inteira (sem pegar pedaço de outra palavra).
 * Espera texto já sem acento (`semAcento`), então `\b` serve.
 */
export function palavra(termo: string, flags = ""): RegExp {
  return new RegExp(`(?<![A-Za-z0-9])${escaparRegex(semAcento(termo))}(?![A-Za-z0-9])`, flags);
}

/** Códigos de ação da B3 no texto: "PETR4", "BRAV3", "TAEE11". */
export function tickersB3(texto: string): string[] {
  return [...new Set(texto.match(/(?<![A-Za-z0-9])[A-Z]{4}\d{1,2}(?![A-Za-z0-9])/g) ?? [])];
}
