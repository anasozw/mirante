/**
 * Resiliência a crises: nota 0–100 de quanto uma empresa aguenta um período ruim.
 * Funções puras (sem banco nem rede), usadas pelo coletor de fundamentos (que grava
 * `fundamentos.resiliencia` e `resiliencia_partes`) e pela página da ação (frases).
 *
 * A nota é a média das partes que existem; parte sem dado (ou que não se aplica) não entra.
 * - Endividamento: dívida líquida ÷ EBITDA. ≤ 0 → 100; ≥ 4 → 0; linear no meio.
 * - Cobertura de juros: EBIT ÷ despesa financeira. ≥ 8 → 100; ≤ 1 → 0.
 * - Liquidez de curto prazo: liquidez corrente. ≥ 2 → 100; ≤ 0,8 → 0.
 * - Estabilidade do lucro: anos com lucro (dos últimos 10) × 10.
 * - Dividendo sob estresse: dividendo pago no pior ano de lucro ÷ média anual dos
 *   dividendos dos 10 anos. ≥ 1 → 100; 0 → 0.
 *
 * Bancos e seguradoras não têm EBITDA, EBIT nem liquidez corrente com o sentido de uma
 * empresa comum: as três primeiras partes ficam `null`, com o motivo.
 *
 * Importado pelo coletor: só caminhos relativos (o tsconfig dos coletores não conhece `@/`).
 */
import { num } from "./formato";
import type { Fundamentos, PartesResiliencia } from "../types/banco";

type Talvez = number | null | undefined;

export type ChaveParte = keyof PartesResiliencia;

/** Uma parte da nota, pronta para a tela. */
export type ParteResiliencia = {
  chave: ChaveParte;
  /** Nome curto ("Endividamento"). */
  nome: string;
  /** 0–100, ou `null` sem dado / não se aplica. */
  nota: number | null;
  /** Frase curta que explica o número ("Dívida líquida de 1,2× o EBITDA"). */
  frase: string;
  /** `false` quando a parte não faz sentido para a empresa (bancos e seguradoras). */
  aplica: boolean;
};

/** Ordem e nomes das partes na tela. */
export const PARTES: readonly { chave: ChaveParte; nome: string }[] = [
  { chave: "endividamento", nome: "Endividamento" },
  { chave: "cobertura_juros", nome: "Cobertura de juros" },
  { chave: "liquidez", nome: "Liquidez de curto prazo" },
  { chave: "estabilidade_lucro", nome: "Estabilidade do lucro" },
  { chave: "dividendo_estresse", nome: "Dividendo sob estresse" },
];

export const NAO_SE_APLICA = "Não se aplica a bancos e seguradoras";

const NOME = Object.fromEntries(PARTES.map((p) => [p.chave, p.nome])) as Record<ChaveParte, string>;

const ok = (x: Talvez): x is number => typeof x === "number" && Number.isFinite(x);
const limitar = (x: number) => Math.min(100, Math.max(0, x));

/** Escala linear: `zero` → 0, `cem` → 100, cortada nas pontas. Inteiro. */
function escala(x: number, zero: number, cem: number): number {
  return Math.round(limitar(((x - zero) / (cem - zero)) * 100));
}

function parte(chave: ChaveParte, nota: number | null, frase: string, aplica = true): ParteResiliencia {
  return { chave, nome: NOME[chave], nota, frase, aplica };
}

const naoSeAplica = (chave: ChaveParte) => parte(chave, null, NAO_SE_APLICA, false);

/** Número com 1 casa e "×" ("1,2×"). */
const vezes = (x: number) => `${num(x, 1)}×`;

// ---------------------------------------------------------------- partes

/** Endividamento: dívida líquida ÷ EBITDA. */
export function parteEndividamento(dividaLiquida: Talvez, ebitda: Talvez, financeira = false): ParteResiliencia {
  const c: ChaveParte = "endividamento";
  if (financeira) return naoSeAplica(c);
  if (!ok(dividaLiquida)) return parte(c, null, "Sem dado da dívida líquida");
  if (dividaLiquida <= 0) return parte(c, 100, "Tem mais caixa do que dívida");
  if (!ok(ebitda)) return parte(c, null, "Sem dado do EBITDA");
  if (ebitda <= 0) return parte(c, 0, "Tem dívida e o EBITDA é negativo");
  const r = dividaLiquida / ebitda;
  return parte(c, escala(r, 4, 0), `Dívida líquida de ${vezes(r)} o EBITDA`);
}

/** Cobertura de juros: EBIT ÷ despesa financeira (já dividido, como em `fundamentos.cobertura_juros`). */
export function parteCoberturaJuros(cobertura: Talvez, financeira = false): ParteResiliencia {
  const c: ChaveParte = "cobertura_juros";
  if (financeira) return naoSeAplica(c);
  if (!ok(cobertura)) return parte(c, null, "Sem dado do EBIT ou da despesa financeira");
  if (cobertura <= 0) return parte(c, 0, "O lucro operacional não cobre os juros");
  return parte(c, escala(cobertura, 1, 8), `O lucro operacional paga ${vezes(cobertura)} os juros`);
}

/** Liquidez de curto prazo: ativo circulante ÷ passivo circulante. */
export function parteLiquidez(liquidezCorrente: Talvez, financeira = false): ParteResiliencia {
  const c: ChaveParte = "liquidez";
  if (financeira) return naoSeAplica(c);
  if (!ok(liquidezCorrente)) return parte(c, null, "Sem dado da liquidez corrente");
  return parte(
    c,
    escala(liquidezCorrente, 0.8, 2),
    `Tem R$ ${num(liquidezCorrente, 2)} a receber no curto prazo para cada R$ 1 a pagar`,
  );
}

/** Estabilidade do lucro: anos com lucro (dos últimos 10) × 10. */
export function parteEstabilidadeLucro(anosLucro: Talvez): ParteResiliencia {
  const c: ChaveParte = "estabilidade_lucro";
  if (!ok(anosLucro)) return parte(c, null, "Sem o histórico de lucros");
  const anos = Math.round(Math.min(10, Math.max(0, anosLucro)));
  return parte(c, anos * 10, `Teve lucro em ${anos} dos últimos 10 anos`);
}

/**
 * Dividendo sob estresse. `razao` = dividendo pago no pior ano de lucro ÷ média anual
 * dos 10 anos (`razaoDividendoEstresse`). `null`: não pagou nada nos 10 anos ou sem dado.
 */
export function parteDividendoEstresse(razao: Talvez): ParteResiliencia {
  const c: ChaveParte = "dividendo_estresse";
  if (!ok(razao)) return parte(c, null, "Sem dividendos nos últimos 10 anos para comparar");
  return parte(c, Math.round(limitar(razao * 100)), fraseDividendoEstresse(razao * 100));
}

function fraseDividendoEstresse(percentual: number): string {
  if (percentual >= 100) return "No pior ano de lucro, manteve o dividendo na média ou acima";
  if (percentual <= 0) return "No pior ano de lucro, não pagou dividendo";
  return `No pior ano de lucro, pagou ${num(percentual, 0)}% da média dos dividendos`;
}

// ---------------------------------------------------------------- entradas do coletor

/** Lucro líquido de um ano (DRE anual). */
export type LucroAno = { ano: number; lucro: number };
/** Proventos somados por ano (pela data-com). */
export type DividendoAno = { ano: number; valor: number };

/** Os últimos `n` anos com lucro conhecido, do mais novo ao mais antigo. */
function ultimosAnos(lucros: readonly LucroAno[], n = 10): LucroAno[] {
  return [...lucros]
    .filter((l) => ok(l.lucro) && Number.isInteger(l.ano))
    .sort((a, b) => b.ano - a.ano)
    .slice(0, n);
}

/** Anos com lucro (> 0) entre os últimos 10 balanços anuais. `null` sem nenhum. */
export function anosComLucro(lucros: readonly LucroAno[]): number | null {
  const anos = ultimosAnos(lucros);
  if (anos.length === 0) return null;
  return anos.filter((l) => l.lucro > 0).length;
}

/**
 * Dividendo pago no pior ano de lucro dos últimos 10 ÷ média anual dos dividendos
 * nesses mesmos anos. Ano sem provento conta 0. `null` se não há lucros ou se a média é 0.
 */
export function razaoDividendoEstresse(
  lucros: readonly LucroAno[],
  dividendos: readonly DividendoAno[],
): number | null {
  const anos = ultimosAnos(lucros);
  if (anos.length === 0) return null;
  const porAno = new Map<number, number>();
  for (const d of dividendos) if (ok(d.valor) && d.valor > 0) porAno.set(d.ano, (porAno.get(d.ano) ?? 0) + d.valor);
  const pago = (ano: number) => porAno.get(ano) ?? 0;

  const media = anos.reduce((s, l) => s + pago(l.ano), 0) / anos.length;
  if (media <= 0) return null;
  const pior = anos.reduce((p, l) => (l.lucro < p.lucro ? l : p));
  return pago(pior.ano) / media;
}

/**
 * Banco ou seguradora: tem lucro mas nenhum EBITDA, EBIT ou cobertura de juros
 * (a brapi não traz esses campos para elas). Mesma regra no coletor e na tela.
 */
export function ehFinanceira(f: {
  ebitda: Talvez;
  cobertura_juros: Talvez;
  lucro_liquido: Talvez;
  divida_liquida?: Talvez;
}): boolean {
  return !ok(f.ebitda) && !ok(f.cobertura_juros) && !ok(f.divida_liquida) && ok(f.lucro_liquido);
}

// ---------------------------------------------------------------- nota

/** Média das partes com nota (inteiro 0–100). `null` se nenhuma tem. */
export function notaResiliencia(partes: PartesResiliencia | readonly ParteResiliencia[]): number | null {
  const valores = (Array.isArray(partes) ? partes.map((p: ParteResiliencia) => p.nota) : Object.values(partes)).filter(
    ok,
  );
  if (valores.length === 0) return null;
  return Math.round(valores.reduce((s, v) => s + v, 0) / valores.length);
}

/** O que o coletor tem de uma empresa para calcular a nota. */
export type EntradaResiliencia = {
  divida_liquida: Talvez;
  ebitda: Talvez;
  cobertura_juros: Talvez;
  liquidez_corrente: Talvez;
  anos_lucro: Talvez;
  /** `razaoDividendoEstresse(...)`. */
  razao_dividendo_estresse: Talvez;
  /** Banco ou seguradora (`ehFinanceira`). */
  financeira: boolean;
};

export type Resiliencia = {
  nota: number | null;
  /** Para gravar em `fundamentos.resiliencia_partes`. */
  partes: PartesResiliencia;
  /** Na ordem de `PARTES`, com as frases. */
  detalhes: ParteResiliencia[];
};

/** Nota e partes, para o coletor gravar. */
export function calcularResiliencia(e: EntradaResiliencia): Resiliencia {
  const detalhes = [
    parteEndividamento(e.divida_liquida, e.ebitda, e.financeira),
    parteCoberturaJuros(e.cobertura_juros, e.financeira),
    parteLiquidez(e.liquidez_corrente, e.financeira),
    parteEstabilidadeLucro(e.anos_lucro),
    parteDividendoEstresse(e.razao_dividendo_estresse),
  ];
  const partes = Object.fromEntries(detalhes.map((d) => [d.chave, d.nota])) as PartesResiliencia;
  return { nota: notaResiliencia(detalhes), partes, detalhes };
}

// ---------------------------------------------------------------- tela

/**
 * Partes de uma linha de `fundamentos` para a tela: a nota de cada parte é a gravada
 * (`resiliencia_partes`); a frase vem dos campos da linha. Sem `resiliencia_partes`, calcula.
 * A frase do dividendo sob estresse sai da própria nota (a razão não é gravada).
 */
export function partesDaTela(f: Fundamentos): ParteResiliencia[] {
  const financeira = ehFinanceira(f);
  const gravadas = f.resiliencia_partes;
  const calculadas = calcularResiliencia({
    divida_liquida: f.divida_liquida,
    ebitda: f.ebitda,
    cobertura_juros: f.cobertura_juros,
    liquidez_corrente: f.liquidez_corrente,
    anos_lucro: f.anos_lucro,
    razao_dividendo_estresse: ok(gravadas?.dividendo_estresse) ? gravadas.dividendo_estresse / 100 : null,
    financeira,
  }).detalhes;
  const semDre = (p: ParteResiliencia): ParteResiliencia =>
    p.chave === "dividendo_estresse" && p.nota === null && !ok(f.anos_lucro)
      ? { ...p, frase: "Sem o histórico de lucros para comparar" }
      : p;
  if (!gravadas) return calculadas.map(semDre);

  return calculadas.map(semDre).map((p) => {
    if (!p.aplica) return p;
    const nota = gravadas[p.chave];
    if (!ok(nota)) return p.nota === null ? p : { ...p, nota: null, frase: "Sem dado na última atualização" };
    if (p.chave === "estabilidade_lucro" && !ok(f.anos_lucro)) {
      return { ...p, nota, frase: `Teve lucro em ${Math.round(nota / 10)} dos últimos 10 anos` };
    }
    if (p.chave === "dividendo_estresse") return { ...p, nota, frase: fraseDividendoEstresse(nota) };
    return { ...p, nota };
  });
}

/** Faixa da nota, para o rótulo do medidor. */
export function faixaResiliencia(nota: Talvez): string {
  if (!ok(nota)) return "Sem dado";
  if (nota >= 80) return "Muito resistente";
  if (nota >= 60) return "Resistente";
  if (nota >= 40) return "Moderada";
  if (nota >= 20) return "Frágil";
  return "Muito frágil";
}
