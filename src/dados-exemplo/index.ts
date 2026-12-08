import { supabaseConfigurado } from "@/lib/supabase";

export { ativosExemplo } from "./ativos";
export {
  FIM_DIARIO_EXEMPLO,
  IDS_HISTORICO_DIARIO_EXEMPLO,
  REFERENCIA_EXEMPLO,
  cotacoesExemplo,
  dividendosExemplo,
  fundamentosExemplo,
  historicoDiarioExemplo,
  historicoExemplo,
  indicadoresExemplo,
  noticiasExemplo,
} from "./valores";
export { criptoDetalhesExemplo, criptosTop50Exemplo, medoGananciaHistoricoExemplo } from "./cripto";

/**
 * `true` quando o app está sem Supabase configurado
 * (faltam `NEXT_PUBLIC_SUPABASE_URL` ou `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
 * ou quando `NEXT_PUBLIC_USAR_EXEMPLO=1`. Aí as telas usam os dados daqui.
 */
export function usarExemplo(): boolean {
  return process.env.NEXT_PUBLIC_USAR_EXEMPLO === "1" || !supabaseConfigurado();
}
