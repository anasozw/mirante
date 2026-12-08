/**
 * Coletor de fundamentos: 1x por dia.
 * - Para cada ação cadastrada em `ativos`, busca na brapi LPA, VPA, indicadores, DRE anual,
 *   logo, histórico diário e proventos; grava `dividendos`, `historico_diario`,
 *   `ativos.logo_url` e `fundamentos` (preço-teto, página da ação e Resiliência a crises).
 * - Para os ETFs e os índices da B3 (`fonte = 'brapi'`), só `historico_diario`.
 * Na primeira vez o histórico vem de 5 anos; depois, só o que falta (1 ponto por dia).
 *
 *   npm run coletor:fundamentos                      # roda já e depois a cada 24 h
 *   npx tsx coletores/fundamentos/index.ts --uma-vez # uma rodada só e sai
 */
import type { Database, Fundamentos, TipoAtivo } from "../../src/types/banco";
import {
  anosComLucro,
  calcularResiliencia,
  ehFinanceira,
  notaResiliencia,
  razaoDividendoEstresse,
} from "../../src/lib/resiliencia";
import { aoEncerrar, emLoop, esperar, logar, logarAviso, logarErro, supabaseServico } from "../comum";
import { buscarBrapi, buscarHistoricoBrapi, temToken, type DadosBrapi } from "./brapi";
import {
  anosDividendos,
  dividendosPorAno,
  dpa12m,
  fechamentosDiarios,
  juntarProventos,
  liquidezMedia2m,
  payout,
  periodoHistorico,
  volatilidadeAnual,
  type PontoPreco,
} from "./calculos";

type LinhaFundamentos = Database["public"]["Tables"]["fundamentos"]["Insert"];
type LinhaDividendo = Database["public"]["Tables"]["dividendos"]["Insert"];

const ORIGEM = "fundamentos";
const UM_DIA_MS = 24 * 60 * 60 * 1000;
/** Pausa entre pedidos: o plano grátis aceita 1 pedido por vez. */
const PAUSA_MS = 1_000;
/** Linhas por upsert em `historico_diario` (5 anos ≈ 1250 pontos). */
const LOTE = 500;

type AtivoB3 = { id: string; tipo: TipoAtivo };

/** Ações, ETFs e índices da B3 (fonte 'brapi'), na ordem de cadastro. */
async function ativosB3(): Promise<AtivoB3[]> {
  const { data, error } = await supabaseServico()
    .from("ativos")
    .select("id,tipo")
    .eq("fonte", "brapi")
    .in("tipo", ["acao", "etf", "indice"])
    .order("tipo")
    .order("ordem");
  if (error) throw new Error(`não consegui ler os ativos da B3: ${error.message}`);
  return data;
}

/** Último dia gravado em `historico_diario` ("AAAA-MM-DD"), ou `null`. */
async function ultimoDia(id: string): Promise<string | null> {
  const { data, error } = await supabaseServico()
    .from("historico_diario")
    .select("data")
    .eq("ativo_id", id)
    .order("data", { ascending: false })
    .limit(1);
  if (error) throw new Error(`ler historico_diario de ${id}: ${error.message}`);
  return data[0]?.data ?? null;
}

/** Grava os fechamentos a partir do último dia já gravado. Devolve quantos. */
async function gravarHistorico(id: string, pontos: PontoPreco[], ultima: string | null): Promise<number> {
  const linhas = fechamentosDiarios(pontos, ultima).map((p) => ({ ativo_id: id, ...p }));
  for (let i = 0; i < linhas.length; i += LOTE) {
    const { error } = await supabaseServico()
      .from("historico_diario")
      .upsert(linhas.slice(i, i + LOTE), { onConflict: "ativo_id,data" });
    if (error) throw new Error(`gravar historico_diario de ${id}: ${error.message}`);
  }
  return linhas.length;
}

async function fundamentosAtuais(ticker: string): Promise<Fundamentos | null> {
  const { data, error } = await supabaseServico().from("fundamentos").select("*").eq("ativo_id", ticker).maybeSingle();
  if (error) throw new Error(`ler fundamentos de ${ticker}: ${error.message}`);
  return data;
}

/** Campos de `fundamentos` que vêm direto da brapi. */
const CAMPOS_BRAPI = [
  "lpa",
  "vpa",
  "roe",
  "lucro_liquido",
  "patrimonio_liquido",
  "valor_mercado",
  "divida_liquida",
  "ebitda",
  "liquidez_corrente",
  "cobertura_juros",
] as const satisfies readonly (keyof DadosBrapi & keyof Fundamentos)[];

async function coletarAcao(ticker: string, agora: Date): Promise<void> {
  const banco = supabaseServico();
  const ultima = await ultimoDia(ticker);
  const dados = await buscarBrapi(ticker, periodoHistorico(ultima, agora, "1y"));
  const proventos = juntarProventos(dados.proventos);

  if (proventos.length > 0) {
    const linhas: LinhaDividendo[] = proventos.map((p) => ({ ativo_id: ticker, ...p }));
    const { error } = await banco.from("dividendos").upsert(linhas, { onConflict: "ativo_id,data_com,tipo" });
    if (error) throw new Error(`gravar dividendos de ${ticker}: ${error.message}`);
  }

  const pontos = await gravarHistorico(ticker, dados.historico, ultima);

  if (dados.logo_url) {
    const { error } = await banco.from("ativos").update({ logo_url: dados.logo_url }).eq("id", ticker);
    if (error) logarAviso(ORIGEM, `não gravei o logo de ${ticker}: ${error.message}`);
  }

  // Campo que não veio nesta rodada (plano não deu, módulo vazio): mantém o que já está no banco.
  const anterior = await fundamentosAtuais(ticker);
  const linha: LinhaFundamentos = {
    ativo_id: ticker,
    dpa_12m: dpa12m(proventos, agora),
    anos_dividendos: anosDividendos(proventos, agora),
    atualizado_em: agora.toISOString(),
  };
  const faltou: string[] = [];
  for (const campo of CAMPOS_BRAPI) {
    const valor = dados[campo];
    if (valor !== null) linha[campo] = valor;
    else faltou.push(campo);
  }
  const vol = volatilidadeAnual(dados.historico, agora);
  if (vol !== null) linha.volatilidade_1a = vol;
  const liquidez = liquidezMedia2m(dados.historico, agora);
  if (liquidez !== null) linha.liquidez_media_2m = liquidez;
  const anosLucro = anosComLucro(dados.lucros);
  if (anosLucro !== null) linha.anos_lucro = anosLucro;

  const atual = { ...anterior, ...linha };
  linha.payout = payout(linha.dpa_12m ?? null, atual.lpa ?? null);

  // Resiliência a crises, com os valores desta rodada ou os que já estavam no banco
  const financeira = ehFinanceira({
    ebitda: atual.ebitda,
    cobertura_juros: atual.cobertura_juros,
    divida_liquida: atual.divida_liquida,
    lucro_liquido: atual.lucro_liquido,
  });
  const res = calcularResiliencia({
    divida_liquida: atual.divida_liquida,
    ebitda: atual.ebitda,
    cobertura_juros: atual.cobertura_juros,
    liquidez_corrente: atual.liquidez_corrente,
    anos_lucro: atual.anos_lucro,
    razao_dividendo_estresse: razaoDividendoEstresse(dados.lucros, dividendosPorAno(proventos)),
    financeira,
  });
  if (dados.lucros.length === 0 && anterior?.resiliencia_partes) {
    // sem a DRE nesta rodada: o dividendo sob estresse fica como estava
    res.partes.dividendo_estresse = anterior.resiliencia_partes.dividendo_estresse;
  }
  linha.resiliencia_partes = res.partes;
  linha.resiliencia = notaResiliencia(res.partes);

  const { error } = await banco.from("fundamentos").upsert(linha, { onConflict: "ativo_id" });
  if (error) throw new Error(`gravar fundamentos de ${ticker}: ${error.message}`);

  if (vol === null) faltou.push("volatilidade");
  if (liquidez === null) faltou.push("liquidez 2m");
  if (anosLucro === null) faltou.push("DRE anual");
  logar(
    ORIGEM,
    `${ticker}: DPA 12m ${linha.dpa_12m}, ${linha.anos_dividendos}/10 anos, ${proventos.length} proventos` +
      ` · resiliência ${linha.resiliencia ?? "–"}${financeira ? " (financeira)" : ""}` +
      ` · ${pontos} dias de histórico${ultima ? "" : " (primeira vez)"}` +
      (faltou.length ? ` · sem ${faltou.join(", ")}` : "") +
      ` · pedido ${dados.nivel}`,
  );
}

/** ETF ou índice: só o histórico diário. */
async function coletarHistorico(id: string, agora: Date): Promise<void> {
  const ultima = await ultimoDia(id);
  const periodo = periodoHistorico(ultima, agora);
  const pontos = await gravarHistorico(id, await buscarHistoricoBrapi(id, periodo), ultima);
  logar(ORIGEM, `${id}: ${pontos} dias de histórico (pedido ${periodo})`);
}

async function rodada(): Promise<void> {
  if (!temToken()) {
    logarAviso(ORIGEM, "BRAPI_TOKEN vazio: a brapi só responde PETR4, VALE3, ITUB4 e MGLU3 sem token");
  }
  const lista = await ativosB3();
  const agora = new Date();
  let ok = 0;
  for (const [i, ativo] of lista.entries()) {
    if (i > 0) await esperar(PAUSA_MS);
    try {
      if (ativo.tipo === "acao") await coletarAcao(ativo.id, agora);
      else await coletarHistorico(ativo.id, agora);
      ok++;
    } catch (erro) {
      logarErro(ORIGEM, `${ativo.id} falhou; sigo com os outros`, erro);
    }
  }
  logar(ORIGEM, `rodada terminada: ${ok} de ${lista.length} ativos da B3 atualizados`);
}

if (process.argv.includes("--uma-vez")) {
  rodada().catch((erro) => {
    logarErro(ORIGEM, "rodada falhou", erro);
    process.exitCode = 1;
  });
} else {
  aoEncerrar(emLoop(rodada, UM_DIA_MS, { nome: ORIGEM }));
}
