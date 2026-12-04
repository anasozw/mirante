import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Carrega `.env.local` (e depois `.env`) da raiz do projeto, sem sobrescrever
 * variáveis que já existem no ambiente (no servidor, elas vêm de lá).
 */
let carregado = false;

export function carregarAmbiente(): void {
  if (carregado) return;
  carregado = true;
  for (const nome of [".env.local", ".env"]) {
    const caminho = fileURLToPath(new URL(`../../${nome}`, import.meta.url));
    if (!existsSync(caminho)) continue;
    // process.loadEnvFile não sobrescreve o que já está em process.env
    process.loadEnvFile(caminho);
  }
}

/** Lê uma variável obrigatória; sem ela, para com uma mensagem clara. */
export function exigirVariavel(nome: string): string {
  carregarAmbiente();
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variável de ambiente ${nome} não definida. Preencha em .env.local (veja .env.example).`);
  }
  return valor;
}

/** Lê uma variável numérica opcional (ex.: intervalos em ms). */
export function variavelNumero(nome: string, padrao: number): number {
  carregarAmbiente();
  const bruto = process.env[nome];
  if (bruto === undefined || bruto === "") return padrao;
  const n = Number(bruto);
  if (!Number.isFinite(n)) throw new Error(`Variável ${nome} deveria ser um número, veio "${bruto}".`);
  return n;
}
