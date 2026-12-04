import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/banco";

/**
 * Clientes do Supabase para o site. Os dois usam a chave pública (anon):
 * o banco só deixa ler. Escrita é só dos coletores (`coletores/comum/`).
 *
 * Antes de chamar, confira `usarExemplo()` (de `@/dados-exemplo`):
 * sem Supabase configurado, as telas usam os dados de exemplo.
 */

export type ClienteSupabase = SupabaseClient<Database>;

// Lidas de forma literal para o Next embutir os valores no código do navegador.
const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CHAVE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** `true` se as variáveis públicas do Supabase estão preenchidas. */
export function supabaseConfigurado(): boolean {
  return URL_SUPABASE !== "" && CHAVE_ANON !== "";
}

function exigirConfig(): void {
  if (!supabaseConfigurado()) {
    throw new Error(
      "Supabase não configurado: preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY em .env.local (veja .env.example).",
    );
  }
}

let clienteNavegador: ClienteSupabase | null = null;

/**
 * Cliente para componentes do navegador ("use client"), com Realtime.
 * É criado uma vez só e reaproveitado.
 */
export function supabaseNavegador(): ClienteSupabase {
  exigirConfig();
  if (!clienteNavegador) {
    clienteNavegador = createClient<Database>(URL_SUPABASE, CHAVE_ANON, {
      auth: { persistSession: false },
    });
  }
  return clienteNavegador;
}

/**
 * Cliente para Server Components e rotas de API. Um novo a cada chamada
 * (sem sessão guardada), para não misturar requisições.
 */
export function supabaseServidor(): ClienteSupabase {
  exigirConfig();
  return createClient<Database>(URL_SUPABASE, CHAVE_ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
