import type { ButtonHTMLAttributes } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> & {
  /** Escolhido: fica preto (invertido). */
  ativo?: boolean;
};

/** Botão de escolha (ex.: tickers no Comparar). Use dentro de componente "use client". */
export function Chip({ ativo = false, className = "", type = "button", ...resto }: Props) {
  return (
    <button
      type={type}
      aria-pressed={ativo}
      className={`min-h-11 cursor-pointer border-2 border-linha px-3.5 py-2 font-semibold ${
        ativo ? "bg-marca text-sobre-marca" : "bg-cartao text-tinta"
      } ${className}`}
      {...resto}
    />
  );
}
