import type { ReactNode } from "react";

/** Selo de destaque da marca (ex.: "maior nota" no Comparar). */
export function Selo({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-block bg-dourado px-2 py-0.5 text-xs font-semibold text-preto ${className}`}>
      {children}
    </span>
  );
}
