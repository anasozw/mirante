import { AoVivo, AvisoExemplo } from "@/components/ui";
import { hora } from "@/lib/formato";

type Props = {
  /** ISO da última atualização; `null` antes de carregar. */
  em: string | null;
  exemplo: boolean;
};

/** "Atualizado às HH:MM:SS" com a bolinha de ao vivo e, se for o caso, o selo de exemplo. */
export function Atualizado({ em, exemplo }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <AoVivo>
        <span aria-live="off">
          {em ? <>Atualizado às <span className="num">{hora(em)}</span></> : "Carregando…"}
          {exemplo && " · simulando ao vivo"}
        </span>
      </AoVivo>
      {exemplo && <AvisoExemplo />}
    </div>
  );
}
