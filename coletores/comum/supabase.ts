import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/banco";
import { exigirVariavel } from "./ambiente";

export type ClienteServico = SupabaseClient<Database>;

let cliente: ClienteServico | null = null;

/**
 * Cliente do Supabase com a chave de serviço (pode escrever).
 * Só para os coletores: nunca importe isto em `src/`.
 */
export function supabaseServico(): ClienteServico {
  if (!cliente) {
    const url = exigirVariavel("NEXT_PUBLIC_SUPABASE_URL");
    const chave = exigirVariavel("SUPABASE_SERVICE_ROLE_KEY");
    cliente = createClient<Database>(url, chave, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cliente;
}
