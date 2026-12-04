import type { ReactNode } from "react";

/** Título da página com algo à direita (como .hd do protótipo). */
export function Cabecalho({ titulo, children }: { titulo: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-[18px] flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <h1>{titulo}</h1>
      {children}
    </div>
  );
}
