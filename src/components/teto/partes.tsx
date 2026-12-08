import { Barra } from "@/components/ui";
import { brl, pct } from "@/lib/formato";
import type { Pisca } from "./dados";

/** Selo de status: "Margem positiva" (verde) ou "Sem margem" (vermelho), sobre o realce. */
export function SeloStatus({ margem, texto }: { margem: number | null; texto: string }) {
  const positiva = margem !== null && margem > 0;
  return (
    <span
      className={`inline-block bg-realce px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap ${
        positiva ? "text-sobe" : "text-cai"
      }`}
    >
      {texto}
    </span>
  );
}

/** Margem em % com cor e, se positiva, a barrinha dourada embaixo. `margem` em fração. */
export function MargemComBarra({ margem }: { margem: number | null }) {
  if (margem === null) return <span className="num text-mudo">{pct(null)}</span>;
  return (
    <span className="inline-block min-w-16">
      <span className={`num ${margem >= 0 ? "text-sobe" : "text-cai"}`}>{pct(margem * 100)}</span>
      {margem > 0 && <Barra valor={Math.min(100, margem * 150)} rotulo="Tamanho da margem" altura={4} className="mt-[3px]" />}
    </span>
  );
}

/** Preço que pisca verde/vermelho quando muda (a `key` reinicia a animação). */
export function PrecoPiscante({ valor, pisca, className = "" }: { valor: number | null; pisca?: Pisca; className?: string }) {
  return (
    <span
      key={pisca?.versao ?? 0}
      className={`num ${pisca ? (pisca.direcao === "sobe" ? "pisca-sobe" : "pisca-cai") : ""} ${className}`}
    >
      {brl(valor)}
    </span>
  );
}
