/**
 * Lista de ativos sem banco (modo `--seco` e testes), lida de `supabase/seed.sql`,
 * que é a mesma lista de `src/dados-exemplo/ativos.ts`.
 * Rodando de verdade, o coletor lê a tabela `ativos`.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { TipoAtivo } from "../../src/types/banco";
import type { AtivoClassificavel } from "./classificar";

/** Lê as linhas `('PETR4', 'Petrobras', 'acao', ...)` do seed. */
export function lerAtivosDoSeed(sql: string): AtivoClassificavel[] {
  const ativos: AtivoClassificavel[] = [];
  for (const m of sql.matchAll(/\(\s*'([^']+)'\s*,\s*'((?:[^']|'')+)'\s*,\s*'([a-z]+)'/g)) {
    ativos.push({ id: m[1], nome: m[2].replace(/''/g, "'"), tipo: m[3] as TipoAtivo });
  }
  return ativos;
}

export function ativosDoSeed(): AtivoClassificavel[] {
  const caminho = fileURLToPath(new URL("../../supabase/seed.sql", import.meta.url));
  return lerAtivosDoSeed(readFileSync(caminho, "utf-8"));
}
