import { buscarJson, comRetry, logar, logarAviso } from "../comum";
import type { NovaLinha } from "../../src/types/banco";
import { numeroOuNull } from "./tipos";
import { simboloYahoo, type RespostaYahoo } from "./yahoo";

/**
 * `historico_diario` dos ativos do Yahoo (índices de fora, DXY, moedas, commodities):
 * um fechamento por dia. Na primeira vez (ativo sem nenhum ponto), 5 anos; depois,
 * só os dias a partir do último gravado (o último é regravado: o pregão pode ter seguido).
 * Também calcula `var_30d` e `var_1a` de `cotacoes` a partir da série.
 */

export type PontoDiarioNovo = NovaLinha<"historico_diario">;

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Barras diárias do Yahoo → pontos de `historico_diario`. A data é a do pregão no fuso
 * da bolsa (`meta.gmtoffset`): o Nikkei abre às 9h de Tóquio = 0h UTC, e sem o fuso
 * o dia sairia certo por acaso; o S&P/TSX abre às 9h30 de Toronto = 14h30 UTC.
 * Barras sem fechamento são puladas; dois pontos no mesmo dia ficam com o último.
 */
export function mapearYahooDiario(resp: RespostaYahoo, id: string): PontoDiarioNovo[] {
  const r = resp.chart?.result?.[0];
  const horas = r?.timestamp ?? [];
  const fechamentos = r?.indicators?.quote?.[0]?.close ?? [];
  const fuso = (numeroOuNull(r?.meta?.gmtoffset) ?? 0) * 1000;
  const porData = new Map<string, number>();
  horas.forEach((hora, i) => {
    const fechamento = numeroOuNull(fechamentos[i]);
    if (fechamento === null || fechamento <= 0) return;
    porData.set(new Date(hora * 1000 + fuso).toISOString().slice(0, 10), fechamento);
  });
  return [...porData]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([data, fechamento]) => ({ ativo_id: id, data, fechamento }));
}

/**
 * Variação em % entre o último fechamento e o de `dias` atrás (o mais próximo antes).
 * `null` se a série não chega tão longe. Mesma regra de `variacaoNaSerie` dos dados de exemplo.
 */
export function variacaoDias(serie: readonly { data: string; fechamento: number }[], dias: number): number | null {
  const ultimo = serie.at(-1);
  if (!ultimo || serie.length < 2) return null;
  const alvo = Date.parse(`${ultimo.data}T00:00:00Z`) - dias * DIA_MS;
  let base: { fechamento: number } | undefined;
  for (const p of serie) {
    if (Date.parse(`${p.data}T00:00:00Z`) <= alvo) base = p;
    else break;
  }
  if (!base || base.fechamento === 0) return null;
  return Number((((ultimo.fechamento - base.fechamento) / base.fechamento) * 100).toFixed(2));
}

/**
 * Quanto pedir ao Yahoo: sem nada no banco, 5 anos; com dados, 2 anos (o `range=1y` começa
 * um pouco depois de 365 dias atrás e não dá a variação de 1 ano). Só os dias a partir do
 * último gravado vão para o banco.
 */
export function faixaPedido(ultimaData: string | null): "5y" | "2y" {
  return ultimaData === null ? "5y" : "2y";
}

/** Pontos que vão para o banco: tudo na primeira vez; depois, do último dia gravado em diante. */
export function pontosNovos(serie: readonly PontoDiarioNovo[], ultimaData: string | null): PontoDiarioNovo[] {
  return ultimaData === null ? [...serie] : serie.filter((p) => p.data >= ultimaData);
}

/** O que a rodada diária faz fora dela (rede e banco), para poder testar. */
export type DependenciasDiario = {
  carregarIds: () => Promise<string[]>;
  ultimaData: (id: string) => Promise<string | null>;
  buscarSerie: (id: string, faixa: "5y" | "2y") => Promise<PontoDiarioNovo[]>;
  gravarPontos: (linhas: PontoDiarioNovo[]) => Promise<void>;
  gravarVariacoes: (id: string, v: { var_30d: number | null; var_1a: number | null }) => Promise<void>;
};

const ORIGEM = "mercado/diario";

/**
 * Uma passada por todos os ativos do Yahoo, um de cada vez. Um ativo que falha vai
 * para o log e os outros seguem. Devolve quantos pontos foram gravados.
 */
export async function rodadaDiario(dep: DependenciasDiario): Promise<number> {
  const ids = await dep.carregarIds();
  let total = 0;
  const falhas: string[] = [];
  for (const id of ids) {
    try {
      const ultima = await dep.ultimaData(id);
      const serie = await dep.buscarSerie(id, faixaPedido(ultima));
      if (serie.length === 0) {
        falhas.push(id);
        continue;
      }
      const novos = pontosNovos(serie, ultima);
      if (novos.length > 0) await dep.gravarPontos(novos);
      total += novos.length;
      await dep.gravarVariacoes(id, { var_30d: variacaoDias(serie, 30), var_1a: variacaoDias(serie, 365) });
      if (ultima === null) logar(ORIGEM, `${id}: primeira carga, ${novos.length} dias`);
    } catch (erro) {
      falhas.push(id);
      logarAviso(ORIGEM, `${id} falhou; sigo com os outros`, erro);
    }
  }
  if (falhas.length > 0) logarAviso(ORIGEM, `sem histórico diário para ${falhas.join(", ")}`);
  logar(ORIGEM, `${ids.length - falhas.length} de ${ids.length} ativos, ${total} pontos gravados`);
  return total;
}

const CABECALHOS = { "User-Agent": "Mozilla/5.0 (compatible; bullio-coletor)" };

/** Barras diárias de um ativo no Yahoo (`range=5y` ou `2y`, `interval=1d`). */
export async function buscarSerieYahoo(id: string, faixa: "5y" | "2y"): Promise<PontoDiarioNovo[]> {
  const simbolo = simboloYahoo(id);
  if (!simbolo) return [];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(simbolo)}?range=${faixa}&interval=1d`;
  const resp = await comRetry(() => buscarJson<RespostaYahoo>(url, { headers: CABECALHOS }), {
    origem: ORIGEM,
    tentativas: 2,
  });
  return mapearYahooDiario(resp, id);
}
