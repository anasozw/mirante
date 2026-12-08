import { num } from "@/lib/formato";

type Props = {
  /** 0 a 100 (fora disso é cortado). `null`: sem dado. */
  valor: number | null | undefined;
  /** Texto da faixa, embaixo do número (ex.: "Medo extremo", "Boa"). */
  rotulo?: string;
  /** Nome do indicador, para leitores de tela (ex.: "Índice de medo e ganância"). */
  titulo: string;
  /** Textos das pontas (ex.: ["Medo extremo", "Ganância extrema"]). */
  pontas?: readonly [string, string];
  /** Largura máxima em px. Padrão: 240. O desenho encolhe com o container. */
  largura?: number;
  className?: string;
};

const CX = 100;
const CY = 100;
const RAIO = 80;

/** Valor entre 0 e 100 (NaN vira 0). */
export function limitar(valor: number): number {
  return Number.isFinite(valor) ? Math.max(0, Math.min(100, valor)) : 0;
}

/**
 * Ponto do arco para um valor 0–100 (0 = esquerda, 100 = direita), no viewBox 200×120.
 * Arredondado em 2 casas: `Math.cos` do servidor e do navegador podem diferir no último
 * dígito, e o atributo do SVG tem de sair igual nos dois (hidratação).
 */
export function pontoNoArco(valor: number, raio = RAIO): { x: number; y: number } {
  const angulo = Math.PI * (1 - limitar(valor) / 100);
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return { x: r2(CX + raio * Math.cos(angulo)), y: r2(CY - raio * Math.sin(angulo)) };
}

/** Caminho do arco de 0 até `valor`. */
export function arcoAte(valor: number): string {
  const ini = pontoNoArco(0);
  const fim = pontoNoArco(valor);
  return `M${ini.x.toFixed(2)},${ini.y.toFixed(2)} A${RAIO},${RAIO} 0 0 1 ${fim.x.toFixed(2)},${fim.y.toFixed(2)}`;
}

/**
 * Velocímetro semicircular 0–100 (medo e ganância, Resiliência a crises):
 * arco dourado até o valor, ponteiro, número grande e o rótulo da faixa.
 */
export function Medidor({ valor, rotulo, titulo, pontas, largura = 240, className = "" }: Props) {
  const tem = typeof valor === "number" && Number.isFinite(valor);
  const v = tem ? limitar(valor) : 0;
  const ponta = pontoNoArco(v, RAIO - 22);
  return (
    <figure
      role="meter"
      aria-label={titulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={tem ? Math.round(v) : undefined}
      aria-valuetext={tem ? `${Math.round(v)} de 100${rotulo ? `, ${rotulo}` : ""}` : "Sem dado"}
      className={`m-0 w-full ${className}`}
      style={{ maxWidth: largura }}
    >
      <svg viewBox="0 0 200 120" className="block w-full" aria-hidden="true">
        <path d={arcoAte(100)} fill="none" className="stroke-trilho" strokeWidth={16} />
        {tem && v > 0 && <path d={arcoAte(v)} fill="none" className="stroke-dourado" strokeWidth={16} />}
        {tem && (
          <>
            <line x1={CX} y1={CY} x2={ponta.x} y2={ponta.y} className="stroke-tinta" strokeWidth={4} strokeLinecap="round" />
            <circle cx={CX} cy={CY} r={7} className="fill-tinta" />
          </>
        )}
      </svg>
      <figcaption className="-mt-1 text-center">
        <span className="num block text-[40px] leading-none font-extrabold">{tem ? num(v, 0) : "–"}</span>
        <span className="block font-semibold">{tem ? (rotulo ?? "") : "Sem dado"}</span>
      </figcaption>
      {pontas && (
        <div className="mt-1 flex justify-between gap-2 text-[12px] text-mudo">
          <span>0 · {pontas[0]}</span>
          <span className="text-right">{pontas[1]} · 100</span>
        </div>
      )}
    </figure>
  );
}
