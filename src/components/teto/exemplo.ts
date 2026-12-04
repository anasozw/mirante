import { REFERENCIA_EXEMPLO } from "@/dados-exemplo";

/**
 * Série de preço de 1 ano para o gráfico da página da ação, só no modo exemplo
 * (os dados de exemplo da Fundação têm só 24 h). Sempre marcada como exemplo na tela.
 * Determinística: mesma ação, mesma curva (sem Math.random, para o servidor e o navegador baterem).
 */
export function serieAnoExemplo(ticker: string, precoAtual: number): { ts: string; preco: number }[] {
  const semente = [...ticker].reduce((s, c) => s + c.charCodeAt(0), 0);
  const fim = REFERENCIA_EXEMPLO.getTime();
  const dia = 86_400_000;
  const pontos: { ts: string; preco: number }[] = [];
  // 1 ponto por dia útil nos últimos 365 dias
  for (let d = 365; d >= 0; d--) {
    const t = fim - d * dia;
    const semana = new Date(t).getUTCDay();
    if (semana === 0 || semana === 6) continue;
    const i = 365 - d;
    const onda =
      Math.sin(i / 23 + semente) * 0.07 + Math.sin(i / 7.3 + semente * 2) * 0.025 + Math.sin(i / 61 + semente / 3) * 0.05;
    const tendencia = ((semente % 7) - 3) * 0.02 * (1 - i / 365);
    pontos.push({ ts: new Date(t).toISOString(), preco: precoAtual * (1 + onda - tendencia) });
  }
  // fecha no preço atual
  const ultimo = pontos[pontos.length - 1];
  const fator = precoAtual / ultimo.preco;
  return pontos.map((p) => ({ ts: p.ts, preco: p.preco * fator }));
}
