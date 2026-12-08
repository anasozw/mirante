/**
 * Posição das bolhas da Cripto: a maior vai no centro e as outras ocupam o primeiro lugar
 * livre mais perto do centro, sem encostar nas já postas nem sair da área.
 * O tamanho de todas é escalado para ocupar uma fração fixa da área, então cabem 12 ou 100.
 * Função pura, para testar e para recalcular quando o container muda de tamanho.
 */

/** `peso` ≥ 0: o raio cresce com ele (quem quer área proporcional passa a raiz). */
export type EntradaBolha = { id: string; peso: number };
export type Bolha = { id: string; x: number; y: number; r: number };

/** Folga mínima entre duas bolhas e entre a bolha e a borda, em px. */
export const FOLGA = 6;
/** Raio da menor bolha, em fração da maior. */
const RAIO_MINIMO = 0.32;
/** Fração da área coberta pelas bolhas (o resto é folga para caberem). */
const DENSIDADE = 0.44;
/** A maior bolha não passa desta fração do lado menor. */
const MAIOR_RAIO = 0.26;
const TENTATIVAS = 12;

export function posicionarBolhas(entradas: readonly EntradaBolha[], largura: number, altura: number): Bolha[] {
  if (largura <= 0 || altura <= 0 || entradas.length === 0) return [];
  const maior = Math.max(...entradas.map((e) => (Number.isFinite(e.peso) ? Math.abs(e.peso) : 0)), 1e-9);
  const ordem = entradas
    .map((e) => {
      const p = Number.isFinite(e.peso) ? Math.abs(e.peso) : 0;
      return { id: e.id, r: RAIO_MINIMO + (1 - RAIO_MINIMO) * (p / maior) };
    })
    .sort((a, b) => b.r - a.r || a.id.localeCompare(b.id));

  const lado = Math.min(largura, altura);
  const somaR2 = ordem.reduce((s, b) => s + b.r * b.r, 0);
  let escala = Math.min(Math.sqrt((DENSIDADE * largura * altura) / (Math.PI * somaR2)), (lado * MAIOR_RAIO) / ordem[0].r);

  const candidatos = gradeDeCandidatos(largura, altura);
  for (let t = 0; t < TENTATIVAS; t++) {
    const postas = tentar(ordem, escala, largura, altura, candidatos);
    if (postas) return postas;
    escala *= 0.9;
  }
  // Não deve acontecer (a escala cai ~70% em 12 tentativas); devolve o que couber.
  return tentar(ordem, escala, largura, altura, candidatos, true) ?? [];
}

type Grade = { xs: Float64Array; ys: Float64Array; ordem: Uint32Array; colunas: number; linhas: number; passo: number };

/** Pontos em grade, do mais perto do centro (em proporção ao retângulo) ao mais longe. */
function gradeDeCandidatos(largura: number, altura: number): Grade {
  const passo = Math.max(2, Math.min(largura, altura) / 110);
  const colunas = Math.floor(largura / passo) + 1;
  const linhas = Math.floor(altura / passo) + 1;
  const n = colunas * linhas;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const dist = new Float64Array(n);
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      const i = l * colunas + c;
      xs[i] = c * passo;
      ys[i] = l * passo;
      const dx = (xs[i] - largura / 2) / largura;
      const dy = (ys[i] - altura / 2) / altura;
      dist[i] = dx * dx + dy * dy;
    }
  }
  const ordem = Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => dist[a] - dist[b] || a - b);
  return { xs, ys, ordem, colunas, linhas, passo };
}

function tentar(
  ordem: readonly { id: string; r: number }[],
  escala: number,
  largura: number,
  altura: number,
  g: Grade,
  aceitarFaltas = false,
): Bolha[] | null {
  const postas: Bolha[] = [];
  // Ponto da grade que já caiu dentro de uma bolha não serve para nenhuma outra.
  const ocupado = new Uint8Array(g.xs.length);
  for (const b of ordem) {
    const r = b.r * escala;
    let achou = -1;
    for (const i of g.ordem) {
      if (ocupado[i]) continue;
      const x = g.xs[i];
      const y = g.ys[i];
      if (x - r < FOLGA || x + r > largura - FOLGA || y - r < FOLGA || y + r > altura - FOLGA) continue;
      let livre = true;
      for (const p of postas) {
        const dx = p.x - x;
        const dy = p.y - y;
        const min = p.r + r + FOLGA;
        if (dx * dx + dy * dy < min * min) {
          livre = false;
          break;
        }
      }
      if (livre) {
        achou = i;
        break;
      }
    }
    if (achou < 0) {
      if (aceitarFaltas) continue;
      return null;
    }
    const bolha = { id: b.id, x: g.xs[achou], y: g.ys[achou], r };
    postas.push(bolha);
    marcar(ocupado, bolha, g);
  }
  return postas;
}

function marcar(ocupado: Uint8Array, b: Bolha, g: Grade) {
  const alcance = b.r + FOLGA;
  const c0 = Math.max(0, Math.floor((b.x - alcance) / g.passo));
  const c1 = Math.min(g.colunas - 1, Math.ceil((b.x + alcance) / g.passo));
  const l0 = Math.max(0, Math.floor((b.y - alcance) / g.passo));
  const l1 = Math.min(g.linhas - 1, Math.ceil((b.y + alcance) / g.passo));
  for (let l = l0; l <= l1; l++) {
    for (let c = c0; c <= c1; c++) {
      const i = l * g.colunas + c;
      const dx = g.xs[i] - b.x;
      const dy = g.ys[i] - b.y;
      if (dx * dx + dy * dy < alcance * alcance) ocupado[i] = 1;
    }
  }
}
