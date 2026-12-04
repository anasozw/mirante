/**
 * Coletor de fundamentos: 1x por dia, para cada ação cadastrada em `ativos`,
 * busca na brapi LPA, VPA, histórico diário e proventos; grava `dividendos`
 * e calcula `fundamentos` (dpa_12m, anos_dividendos, volatilidade_1a).
 *
 *   npm run coletor:fundamentos                      # roda já e depois a cada 24 h
 *   npx tsx coletores/fundamentos/index.ts --uma-vez # uma rodada só e sai
 */
import type { Database } from "../../src/types/banco";
import { aoEncerrar, emLoop, esperar, logar, logarAviso, logarErro, supabaseServico } from "../comum";
import { buscarBrapi, temToken } from "./brapi";
import { anosDividendos, dpa12m, juntarProventos, volatilidadeAnual } from "./calculos";

type LinhaFundamentos = Database["public"]["Tables"]["fundamentos"]["Insert"];
type LinhaDividendo = Database["public"]["Tables"]["dividendos"]["Insert"];

const ORIGEM = "fundamentos";
const UM_DIA_MS = 24 * 60 * 60 * 1000;
/** Pausa entre ações: o plano grátis aceita 1 pedido por vez. */
const PAUSA_MS = 1_000;

async function acoes(): Promise<string[]> {
  const { data, error } = await supabaseServico()
    .from("ativos")
    .select("id")
    .eq("tipo", "acao")
    .order("ordem");
  if (error) throw new Error(`não consegui ler as ações: ${error.message}`);
  return data.map((a) => a.id);
}

async function coletarAcao(ticker: string, agora: Date): Promise<void> {
  const banco = supabaseServico();
  const dados = await buscarBrapi(ticker);
  const proventos = juntarProventos(dados.proventos);

  if (proventos.length > 0) {
    const linhas: LinhaDividendo[] = proventos.map((p) => ({ ativo_id: ticker, ...p }));
    const { error } = await banco.from("dividendos").upsert(linhas, { onConflict: "ativo_id,data_com,tipo" });
    if (error) throw new Error(`gravar dividendos de ${ticker}: ${error.message}`);
  }

  const vol = volatilidadeAnual(dados.historico, agora);
  const linha: LinhaFundamentos = {
    ativo_id: ticker,
    dpa_12m: dpa12m(proventos, agora),
    anos_dividendos: anosDividendos(proventos, agora),
    atualizado_em: agora.toISOString(),
  };
  // Sem o dado nesta rodada (plano não deu, poucos pontos): mantém o que já está no banco.
  if (dados.lpa !== null) linha.lpa = dados.lpa;
  if (dados.vpa !== null) linha.vpa = dados.vpa;
  if (vol !== null) linha.volatilidade_1a = vol;

  const { error } = await banco.from("fundamentos").upsert(linha, { onConflict: "ativo_id" });
  if (error) throw new Error(`gravar fundamentos de ${ticker}: ${error.message}`);

  const faltou = [dados.lpa === null && "LPA", dados.vpa === null && "VPA", vol === null && "volatilidade"].filter(
    Boolean,
  );
  logar(
    ORIGEM,
    `${ticker}: DPA 12m ${linha.dpa_12m}, ${linha.anos_dividendos}/10 anos, ${proventos.length} proventos` +
      (faltou.length ? ` · sem ${faltou.join(", ")}` : "") +
      ` · pedido ${dados.nivel}`,
  );
}

async function rodada(): Promise<void> {
  if (!temToken()) {
    logarAviso(ORIGEM, "BRAPI_TOKEN vazio: a brapi só responde PETR4, VALE3, ITUB4 e MGLU3 sem token");
  }
  const lista = await acoes();
  const agora = new Date();
  let ok = 0;
  for (const [i, ticker] of lista.entries()) {
    if (i > 0) await esperar(PAUSA_MS);
    try {
      await coletarAcao(ticker, agora);
      ok++;
    } catch (erro) {
      logarErro(ORIGEM, `${ticker} falhou; sigo com as outras`, erro);
    }
  }
  logar(ORIGEM, `rodada terminada: ${ok} de ${lista.length} ações atualizadas`);
}

if (process.argv.includes("--uma-vez")) {
  rodada().catch((erro) => {
    logarErro(ORIGEM, "rodada falhou", erro);
    process.exitCode = 1;
  });
} else {
  aoEncerrar(emLoop(rodada, UM_DIA_MS, { nome: ORIGEM }));
}
