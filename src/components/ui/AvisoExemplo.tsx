type Props = { texto?: string; className?: string };

/** Marca de "dados de exemplo". Obrigatória em toda tela que usa `src/dados-exemplo/`. */
export function AvisoExemplo({ texto = "Dados de exemplo", className = "" }: Props) {
  return (
    <span className={`inline-block bg-rosa px-2 py-0.5 text-[13px] font-semibold text-rosa-tinta ${className}`}>
      {texto}
    </span>
  );
}
