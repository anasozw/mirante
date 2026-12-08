type Props = {
  pontos: readonly number[];
  /** Cor da linha: alta (verde) ou queda (vermelho). */
  sobe: boolean;
  className?: string;
};

/** Mini gráfico de linha (só desenho, sem eixos), como nos cartões do protótipo. */
export function MiniGrafico({ pontos, sobe, className = "" }: Props) {
  // <span> (e não <div>): o cartão do Panorama é um <button>, que só aceita conteúdo em linha
  if (pontos.length < 2) return <span className={`block ${className}`} aria-hidden="true" />;
  let min = Infinity;
  let max = -Infinity;
  for (const p of pontos) {
    if (p < min) min = p;
    if (p > max) max = p;
  }
  const faixa = max - min || 1;
  const ultimo = pontos.length - 1;
  const linha = pontos
    .map((p, i) => `${((i / ultimo) * 100).toFixed(2)},${(33 - ((p - min) / faixa) * 30).toFixed(2)}`)
    .join(" ");
  return (
    <span className={`block ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 36" preserveAspectRatio="none" className={`block size-full ${sobe ? "text-sobe" : "text-cai"}`}>
        <polyline
          points={linha}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
