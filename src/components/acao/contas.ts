/**
 * Contas da página da ação (sem React): cartões de indicadores e recorte do gráfico.
 * Fórmulas vêm de `src/lib/teto.ts`; aqui só se junta e formata.
 */
import type { PontoGrafico } from "@/components/ui";
import type { LinhaAcao } from "@/components/teto/calculos";
import { brl, compacto, num, pct } from "@/lib/formato";
import { pl } from "@/lib/teto";
import type { Fundamentos } from "@/types";

export type CartaoIndicador = {
  chave: string;
  nome: string;
  /** Já formatado ("–" sem dado). */
  valor: string;
  /** Uma frase simples sobre o indicador (o "?"). */
  ajuda: string;
};

/** Dinheiro grande abreviado: "R$ 543,65 bi". */
export function brlCompacto(x: number | null | undefined): string {
  const c = compacto(x);
  return c === "–" ? c : `R$ ${c}`;
}

/** Os 12 cartões de "Indicadores de mercado", na ordem da tela. */
export function cartoesIndicadores(l: LinhaAcao, f: Fundamentos | null): CartaoIndicador[] {
  const porcento = (x: number | null | undefined) => pct(x, 1, { sinal: false });
  return [
    {
      chave: "pl",
      nome: "P/L",
      valor: num(pl(l.cotacao, l.lpa), 1),
      ajuda: "Quantos anos de lucro, no ritmo atual, pagariam o preço da ação. Com prejuízo, não se calcula.",
    },
    {
      chave: "pvp",
      nome: "P/VP",
      valor: num(l.pvp, 2),
      ajuda: "Preço da ação dividido pelo patrimônio de cada ação. Abaixo de 1, a bolsa paga menos que o valor contábil.",
    },
    {
      chave: "dy",
      nome: "DY",
      valor: porcento(l.dy === null ? null : l.dy * 100),
      ajuda: "Dividendos pagos nos últimos 12 meses em relação ao preço de hoje.",
    },
    {
      chave: "roe",
      nome: "ROE",
      valor: porcento(f?.roe),
      ajuda: "Quanto a empresa lucra por ano para cada R$ 100 do patrimônio dos acionistas.",
    },
    {
      chave: "lpa",
      nome: "LPA",
      valor: brl(l.lpa),
      ajuda: "Lucro dos últimos 12 meses dividido pelo número de ações.",
    },
    {
      chave: "vpa",
      nome: "VPA",
      valor: brl(l.vpa),
      ajuda: "Patrimônio da empresa dividido pelo número de ações.",
    },
    {
      chave: "dpa",
      nome: "DPA 12m",
      valor: brl(l.dpa),
      ajuda: "Dividendos e JCP pagos por ação nos últimos 12 meses.",
    },
    {
      chave: "payout",
      nome: "Payout",
      valor: porcento(f?.payout),
      ajuda: "Parte do lucro que virou dividendo. Acima de 100%, pagou mais do que lucrou.",
    },
    {
      chave: "valor_mercado",
      nome: "Valor de mercado",
      valor: brlCompacto(f?.valor_mercado),
      ajuda: "Quanto valem todas as ações da empresa juntas, pelo preço da bolsa.",
    },
    {
      chave: "lucro",
      nome: "Lucro líquido",
      valor: brlCompacto(f?.lucro_liquido),
      ajuda: "O que sobrou para os acionistas nos últimos 12 meses, depois de custos, juros e impostos.",
    },
    {
      chave: "patrimonio",
      nome: "Patrimônio líquido",
      valor: brlCompacto(f?.patrimonio_liquido),
      ajuda: "Tudo o que a empresa tem menos tudo o que ela deve.",
    },
    {
      chave: "liquidez",
      nome: "Liquidez média 2m",
      valor: brlCompacto(f?.liquidez_media_2m),
      ajuda: "Quanto dinheiro a ação negociou por dia, em média, nos últimos 2 meses. Mais liquidez, mais fácil comprar e vender.",
    },
  ];
}

// ---------------------------------------------------------------- gráfico

export type Periodo = "1M" | "6M" | "1A" | "5A";

export const PERIODOS: readonly { valor: Periodo; rotulo: string }[] = [
  { valor: "1M", rotulo: "1M" },
  { valor: "6M", rotulo: "6M" },
  { valor: "1A", rotulo: "1A" },
  { valor: "5A", rotulo: "5A" },
];

const DIAS: Record<Periodo, number> = { "1M": 31, "6M": 183, "1A": 366, "5A": 5 * 366 };

/** Pontos do período, contado a partir do último ponto (não de "agora": servidor e navegador batem). */
export function recortarPeriodo(pontos: readonly PontoGrafico[], periodo: Periodo): PontoGrafico[] {
  if (pontos.length === 0) return [];
  const fim = pontos[pontos.length - 1].t;
  const inicio = fim - DIAS[periodo] * 86_400_000;
  return pontos.filter((p) => p.t >= inicio);
}
