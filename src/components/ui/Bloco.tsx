import type { ReactNode } from "react";

type Props = {
  /** Título no topo, com linha embaixo (como as tabelas do Panorama). */
  titulo?: ReactNode;
  /** Algo à direita do título (ex.: "a cada 2s"). */
  extra?: ReactNode;
  /** Nível do título. Padrão: h3. */
  nivel?: "h2" | "h3";
  className?: string;
  children?: ReactNode;
};

/** Caixa retangular com borda de 2px, o bloco básico do visual. */
export function Bloco({ titulo, extra, nivel = "h3", className = "", children }: Props) {
  const Titulo = nivel;
  return (
    <section className={`border-2 border-linha ${className}`}>
      {titulo !== undefined && (
        <header className="flex items-baseline justify-between gap-3 border-b-2 border-linha px-3 py-2.5">
          <Titulo className="m-0 text-base font-extrabold">{titulo}</Titulo>
          {extra !== undefined && <span className="text-[13px] text-mudo">{extra}</span>}
        </header>
      )}
      {children}
    </section>
  );
}
