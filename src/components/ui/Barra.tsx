type Props = {
  /** 0 a 100 (valores fora disso são cortados). */
  valor: number;
  /** Rótulo para leitores de tela. */
  rotulo: string;
  /** Altura em px. Padrão: 10. */
  altura?: number;
  className?: string;
};

/** Barra de progresso dourada sobre trilho (notas do Comparar, margem no Preço-teto). */
export function Barra({ valor, rotulo, altura = 10, className = "" }: Props) {
  const v = Number.isFinite(valor) ? Math.max(0, Math.min(100, valor)) : 0;
  return (
    <div
      role="meter"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      className={`bg-trilho ${className}`}
      style={{ height: altura }}
    >
      <i className="block h-full bg-dourado" style={{ width: `${v}%` }} />
    </div>
  );
}
