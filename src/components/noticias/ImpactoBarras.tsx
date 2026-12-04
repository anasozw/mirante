import type { NivelImpacto } from "@/types";
import { ROTULO_IMPACTO } from "@/types";

const NIVEL: Record<NivelImpacto, number> = { baixo: 1, medio: 2, alto: 3 };
const ALTURAS = ["h-2", "h-[13px]", "h-[18px]"] as const;

/** Três barrinhas: 1 dourada = baixo, 2 = médio, 3 = alto. */
export function ImpactoBarras({ impacto }: { impacto: NivelImpacto }) {
  const n = NIVEL[impacto];
  return (
    <div
      role="img"
      aria-label={`Impacto ${ROTULO_IMPACTO[impacto].toLowerCase()}`}
      title={`Impacto ${ROTULO_IMPACTO[impacto].toLowerCase()}`}
      className="flex h-[22px] items-end gap-[3px] pt-1"
    >
      {ALTURAS.map((altura, i) => (
        <i key={altura} className={`block w-[7px] ${altura} ${i < n ? "bg-dourado" : "bg-trilho"}`} />
      ))}
    </div>
  );
}
