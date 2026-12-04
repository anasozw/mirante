/**
 * Posição das bolhas da Cripto (mesmo algoritmo do protótipo): a maior vai no centro
 * e as outras procuram, numa espiral, o primeiro lugar livre sem encostar nas já postas.
 * Função pura, para testar e para recalcular quando o container muda de tamanho.
 */

export type EntradaBolha = { id: string; variacao: number };
export type Bolha = { id: string; x: number; y: number; r: number };

/** Folga mínima entre duas bolhas e entre a bolha e a borda, em px. */
export const FOLGA = 4;

export function posicionarBolhas(
  entradas: readonly EntradaBolha[],
  largura: number,
  altura: number,
): Bolha[] {
  if (largura <= 0 || altura <= 0 || entradas.length === 0) return [];
  const maior = Math.max(...entradas.map((e) => Math.abs(e.variacao)), 0.0001);
  // Raio base: cabe ~7 bolhas no lado menor; encolhe com muitas bolhas.
  const base = (Math.min(largura, altura) / 7.5) * Math.min(1, Math.sqrt(12 / entradas.length));

  const ordem = entradas
    .map((e) => ({ id: e.id, r: base * (0.55 + (0.85 * Math.abs(e.variacao)) / maior) }))
    .sort((a, b) => b.r - a.r || a.id.localeCompare(b.id));

  const postas: Bolha[] = [];
  const livre = (x: number, y: number, r: number) =>
    x - r >= FOLGA &&
    x + r <= largura - FOLGA &&
    y - r >= FOLGA &&
    y + r <= altura - FOLGA &&
    postas.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + FOLGA);

  for (const b of ordem) {
    let r = b.r;
    let achou: { x: number; y: number } | null = null;
    // Se não couber em lugar nenhum, tenta de novo menor.
    for (let tentativa = 0; tentativa < 6 && !achou; tentativa++) {
      for (let a = 0; a < 1800; a++) {
        const angulo = a * 0.35;
        const raio = a * 0.9;
        const x = largura / 2 + Math.cos(angulo) * raio;
        const y = altura / 2 + Math.sin(angulo) * raio * 0.8;
        if (livre(x, y, r)) {
          achou = { x, y };
          break;
        }
      }
      if (!achou) r *= 0.8;
    }
    if (achou) postas.push({ id: b.id, x: achou.x, y: achou.y, r });
  }
  return postas;
}
