import { AoVivo, AvisoExemplo } from "@/components/ui";
import { hora } from "@/lib/formato";

type Props = {
  /** ISO da última atualização; `null` antes de carregar. */
  em: string | null;
  exemplo: boolean;
};

/**
 * De quanto em quanto tempo as cotações mudam sozinhas: o coletor de mercado busca
 * a cada 30 s (`MERCADO_INTERVALO_MS`) e o Realtime traz na hora; o exemplo simula a cada 2 s.
 */
export const INTERVALO_TEXTO = { real: "30 s", exemplo: "2 s" } as const;

/** "Atualiza sozinho a cada X · última verificação HH:MM", com a bolinha de ao vivo. */
export function Atualizado({ em, exemplo }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <AoVivo>
        <span aria-live="off">
          Atualiza sozinho a cada {exemplo ? INTERVALO_TEXTO.exemplo : INTERVALO_TEXTO.real}
          {" · "}
          {em ? (
            <>
              última verificação <span className="num">{hora(em).slice(0, 5)}</span>
            </>
          ) : (
            "carregando…"
          )}
          {exemplo && " (simulado)"}
        </span>
      </AoVivo>
      {exemplo && <AvisoExemplo />}
    </div>
  );
}
