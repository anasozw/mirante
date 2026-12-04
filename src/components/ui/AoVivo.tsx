import type { ReactNode } from "react";

/** Bolinha verde piscando + texto (ex.: "Atualizado às 14:03:22"). */
export function AoVivo({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-mudo">
      <b aria-hidden="true" className="pulso inline-block size-2 rounded-full bg-esmeralda" />
      {children}
    </span>
  );
}
