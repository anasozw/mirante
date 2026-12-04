import { useId } from "react";

export type OpcaoSegmentado<T extends string> = { valor: T; rotulo: string };

type Props<T extends string> = {
  /** Texto do rótulo acima (também usado para acessibilidade). */
  rotulo: string;
  /** Esconde o rótulo visualmente, mantendo para leitores de tela. */
  esconderRotulo?: boolean;
  opcoes: readonly OpcaoSegmentado<T>[];
  valor: T;
  aoMudar: (valor: T) => void;
  className?: string;
};

/** Botões lado a lado, um escolhido (ex.: Bazin | Graham). Use dentro de componente "use client". */
export function Segmentado<T extends string>({
  rotulo,
  esconderRotulo = false,
  opcoes,
  valor,
  aoMudar,
  className = "",
}: Props<T>) {
  const id = useId();
  return (
    <div className={className}>
      <span id={id} className={esconderRotulo ? "sr-only" : "mb-1.5 block font-semibold"}>
        {rotulo}
      </span>
      <div
        role="group"
        aria-labelledby={id}
        className="grid border-2 border-linha"
        style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}
      >
        {opcoes.map((o) => {
          const ativo = o.valor === valor;
          return (
            <button
              key={o.valor}
              type="button"
              aria-pressed={ativo}
              onClick={() => aoMudar(o.valor)}
              className={`min-h-11 cursor-pointer border-0 font-semibold ${
                ativo ? "bg-marca text-sobre-marca" : "bg-cartao text-tinta"
              }`}
            >
              {o.rotulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}
