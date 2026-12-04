import { supabaseConfigurado } from "@/lib/supabase";

export { ativosExemplo } from "./ativos";
export {
  REFERENCIA_EXEMPLO,
  cotacoesExemplo,
  dividendosExemplo,
  fundamentosExemplo,
  historicoExemplo,
  indicadoresExemplo,
  noticiasExemplo,
} from "./valores";

/**
 * `true` quando o app está sem Supabase configurado
 * (faltam `NEXT_PUBLIC_SUPABASE_URL` ou `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
 * ou quando `NEXT_PUBLIC_USAR_EXEMPLO=1`. Aí as telas usam os dados daqui.
 */
export function usarExemplo(): boolean {
  return process.env.NEXT_PUBLIC_USAR_EXEMPLO === "1" || !supabaseConfigurado();
}
