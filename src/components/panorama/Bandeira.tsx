import type { ReactNode } from "react";

/**
 * Bandeirinhas do Panorama: SVG simples (faixas e formas básicas, sem emoji), ao lado
 * de cada índice e moeda. Decorativas: o nome do ativo vai ao lado, em texto.
 */

export type Pais = "br" | "us" | "ca" | "gb" | "de" | "fr" | "eu" | "es" | "ch" | "jp" | "hk" | "cn" | "kr" | "in" | "au";

/** País de cada índice; moedas têm duas (base e cotada: USDBRL = EUA e Brasil). */
export const PAISES_ATIVO: Readonly<Record<string, readonly Pais[]>> = {
  IBOV: ["br"],
  IFIX: ["br"],
  SMLL: ["br"],
  IBXL: ["br"],
  SPX: ["us"],
  IXIC: ["us"],
  DJI: ["us"],
  VIX: ["us"],
  RUT: ["us"],
  DXY: ["us"],
  GSPTSE: ["ca"],
  FTSE: ["gb"],
  DAX: ["de"],
  CAC40: ["fr"],
  STOXX50E: ["eu"],
  IBEX: ["es"],
  SMI: ["ch"],
  N225: ["jp"],
  HSI: ["hk"],
  SSEC: ["cn"],
  SZSE: ["cn"],
  KOSPI: ["kr"],
  NIFTY50: ["in"],
  BSESN: ["in"],
  ASX200: ["au"],
  USDBRL: ["us", "br"],
  EURBRL: ["eu", "br"],
  GBPBRL: ["gb", "br"],
  EURUSD: ["eu", "us"],
  USDJPY: ["us", "jp"],
};

/**
 * Cores das bandeiras. São conteúdo (a bandeira de cada país), não tema: por isso
 * ficam aqui, num lugar só, e não em `globals.css`.
 */
const COR = {
  verde: "#009c3b",
  amarelo: "#ffdf00",
  azulBr: "#002776",
  vermelho: "#d52b1e",
  branco: "#ffffff",
  azulUs: "#3c3b6e",
  vermelhoUs: "#b22234",
  azulGb: "#012169",
  vermelhoGb: "#c8102e",
  preto: "#000000",
  vermelhoDe: "#dd0000",
  ouroDe: "#ffce00",
  azulFr: "#0055a4",
  vermelhoFr: "#ef4135",
  azulEu: "#003399",
  amareloEu: "#ffcc00",
  vermelhoEs: "#aa151b",
  amareloEs: "#f1bf00",
  vermelhoJp: "#bc002d",
  vermelhoHk: "#de2910",
  azulKr: "#0047a0",
  vermelhoKr: "#cd2e3a",
  acafrao: "#ff9933",
  verdeIn: "#138808",
  azulIn: "#000080",
  azulAu: "#00008b",
} as const;

const NOME_PAIS: Record<Pais, string> = {
  br: "Brasil",
  us: "Estados Unidos",
  ca: "Canadá",
  gb: "Reino Unido",
  de: "Alemanha",
  fr: "França",
  eu: "União Europeia",
  es: "Espanha",
  ch: "Suíça",
  jp: "Japão",
  hk: "Hong Kong",
  cn: "China",
  kr: "Coreia do Sul",
  in: "Índia",
  au: "Austrália",
};

const faixasH = (cores: readonly string[]) =>
  cores.map((c, i) => <rect key={i} x={0} y={(20 / cores.length) * i} width={30} height={20 / cores.length} fill={c} />);
const faixasV = (cores: readonly string[]) =>
  cores.map((c, i) => <rect key={i} x={10 * i} y={0} width={10} height={20} fill={c} />);

/** 12 estrelas (pontos) em círculo, coordenadas arredondadas (hidratação igual). */
const estrelasEu = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * 2 * Math.PI;
  return { x: Number((15 + 6 * Math.cos(a)).toFixed(2)), y: Number((10 + 6 * Math.sin(a)).toFixed(2)) };
});

function cruzUniao(escala = 1): ReactNode {
  // Union Jack simplificada, num retângulo 30×20 (ou menor, para o canto da Austrália)
  return (
    <g transform={escala === 1 ? undefined : `scale(${escala})`}>
      <rect width={30} height={20} fill={COR.azulGb} />
      <path d="M0 0L30 20M30 0L0 20" stroke={COR.branco} strokeWidth={4} />
      <path d="M0 0L30 20M30 0L0 20" stroke={COR.vermelhoGb} strokeWidth={1.4} />
      <path d="M15 0V20M0 10H30" stroke={COR.branco} strokeWidth={6} />
      <path d="M15 0V20M0 10H30" stroke={COR.vermelhoGb} strokeWidth={3.4} />
    </g>
  );
}

const DESENHO: Record<Pais, () => ReactNode> = {
  br: () => (
    <>
      <rect width={30} height={20} fill={COR.verde} />
      <polygon points="15,3 27,10 15,17 3,10" fill={COR.amarelo} />
      <circle cx={15} cy={10} r={4} fill={COR.azulBr} />
    </>
  ),
  us: () => (
    <>
      {faixasH([COR.vermelhoUs, COR.branco, COR.vermelhoUs, COR.branco, COR.vermelhoUs, COR.branco, COR.vermelhoUs])}
      <rect width={13} height={11.43} fill={COR.azulUs} />
    </>
  ),
  ca: () => (
    <>
      <rect width={30} height={20} fill={COR.branco} />
      <rect width={7.5} height={20} fill={COR.vermelho} />
      <rect x={22.5} width={7.5} height={20} fill={COR.vermelho} />
      <polygon points="15,5 18,10 16.5,10 16.5,15 13.5,15 13.5,10 12,10" fill={COR.vermelho} />
    </>
  ),
  gb: () => cruzUniao(),
  de: () => faixasH([COR.preto, COR.vermelhoDe, COR.ouroDe]),
  fr: () => faixasV([COR.azulFr, COR.branco, COR.vermelhoFr]),
  eu: () => (
    <>
      <rect width={30} height={20} fill={COR.azulEu} />
      {estrelasEu.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={0.9} fill={COR.amareloEu} />
      ))}
    </>
  ),
  es: () => (
    <>
      <rect width={30} height={20} fill={COR.vermelhoEs} />
      <rect y={5} width={30} height={10} fill={COR.amareloEs} />
    </>
  ),
  ch: () => (
    <>
      <rect width={30} height={20} fill={COR.vermelho} />
      <rect x={13} y={4} width={4} height={12} fill={COR.branco} />
      <rect x={9} y={8} width={12} height={4} fill={COR.branco} />
    </>
  ),
  jp: () => (
    <>
      <rect width={30} height={20} fill={COR.branco} />
      <circle cx={15} cy={10} r={6} fill={COR.vermelhoJp} />
    </>
  ),
  hk: () => (
    <>
      <rect width={30} height={20} fill={COR.vermelhoHk} />
      <circle cx={15} cy={10} r={5} fill="none" stroke={COR.branco} strokeWidth={1.6} />
      <circle cx={15} cy={10} r={1.4} fill={COR.branco} />
    </>
  ),
  cn: () => (
    <>
      <rect width={30} height={20} fill={COR.vermelhoHk} />
      <polygon points="6,2 7.2,5.4 10.8,5.4 7.9,7.5 9,10.9 6,8.8 3,10.9 4.1,7.5 1.2,5.4 4.8,5.4" fill={COR.amarelo} />
    </>
  ),
  kr: () => (
    <>
      <rect width={30} height={20} fill={COR.branco} />
      <path d="M10 10A5 5 0 0 1 20 10Z" fill={COR.vermelhoKr} />
      <path d="M10 10A5 5 0 0 0 20 10Z" fill={COR.azulKr} />
      <path d="M4 4L7 6M23 4L26 6M4 16L7 14M23 16L26 14" stroke={COR.preto} strokeWidth={1.2} />
    </>
  ),
  in: () => (
    <>
      {faixasH([COR.acafrao, COR.branco, COR.verdeIn])}
      <circle cx={15} cy={10} r={2.4} fill="none" stroke={COR.azulIn} strokeWidth={0.8} />
    </>
  ),
  au: () => (
    <>
      <rect width={30} height={20} fill={COR.azulAu} />
      {cruzUniao(0.5)}
      <circle cx={7.5} cy={15} r={1.6} fill={COR.branco} />
      <circle cx={23} cy={5} r={1} fill={COR.branco} />
      <circle cx={20} cy={10} r={1} fill={COR.branco} />
      <circle cx={26} cy={9} r={1} fill={COR.branco} />
      <circle cx={23} cy={16} r={1} fill={COR.branco} />
    </>
  ),
};

/** Uma bandeira 3:2 (altura em px; padrão 12). */
export function Bandeira({ pais, altura = 12 }: { pais: Pais; altura?: number }) {
  return (
    <svg
      viewBox="0 0 30 20"
      width={altura * 1.5}
      height={altura}
      aria-hidden="true"
      className="inline-block shrink-0 overflow-hidden outline outline-1 -outline-offset-1 outline-linha-fina"
    >
      <title>{NOME_PAIS[pais]}</title>
      {DESENHO[pais]()}
    </svg>
  );
}

/** Bandeiras de um ativo (nenhuma, uma ou duas); vazio quando o ativo não tem país. */
export function BandeirasAtivo({ id, altura }: { id: string; altura?: number }) {
  const paises = PAISES_ATIVO[id];
  if (!paises) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5" title={paises.map((p) => NOME_PAIS[p]).join(" / ")}>
      {paises.map((p) => (
        <Bandeira key={p} pais={p} altura={altura} />
      ))}
    </span>
  );
}
