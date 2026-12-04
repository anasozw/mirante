import { pct } from "@/lib/formato";

type Props = {
  /** Variação em % (0.8 = 0,8%). */
  valor: number | null | undefined;
  casas?: number;
  /** Mostra ▲/▼ antes do número. Padrão: true. */
  seta?: boolean;
  className?: string;
};

/** Variação com cor: verde (▲) se ≥ 0, vermelho (▼) se < 0. */
export function Variacao({ valor, casas = 2, seta = true, className = "" }: Props) {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) {
    return <span className={`num text-mudo ${className}`}>{pct(null)}</span>;
  }
  const sobe = valor >= 0;
  return (
    <span className={`num ${sobe ? "text-sobe" : "text-cai"} ${className}`}>
      {seta && (
        <>
          <span aria-hidden="true">{sobe ? "▲" : "▼"}</span>{" "}
        </>
      )}
      {pct(valor, casas)}
    </span>
  );
}
