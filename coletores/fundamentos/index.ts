/**
 * Coletor de fundamentos: 1x por dia.
 * - Para cada ação cadastrada em `ativos`, busca na brapi LPA, VPA, indicadores, DRE anual,
 *   logo, histórico diário e proventos; grava `dividendos`, `historico_diario`,
 *   `ativos.logo_url` e `fundamentos` (preço-teto, página da ação e Resiliência a crises).
 * - Para os ETFs e os índices da B3 (`fonte = 'brapi'`), só `historico_diario`.
 * O histórico diário (e com ele a volatilidade e a liquidez) vem do Yahoo, que dá 5 anos
 * de graça; se o Yahoo falhar, da brapi. Na primeira vez, 5 anos; depois, só o que falta.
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
import { buscarBrapi, buscarHistoricoBrapi, buscarIconeBrapi, temToken, type DadosBrapi } from "./brapi";
import { buscarHistoricoYahoo } from "./yahoo";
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
/** Menos que isso num pedido de 5 anos: a fonte não tem a série (tenta a outra). */
const MIN_PONTOS_5A = 200;

type AtivoB3 = { id: string; tipo: TipoAtivo };

/**
 * Todas as ações de `ativos` (inclusive as adicionadas pelo usuário no /teto), mais os
 * ETFs e índices da B3 (`fonte = 'brapi'`). Lido a cada rodada: ação nova entra sozinha.
 */
async function ativosB3(): Promise<AtivoB3[]> {
  const { data, error } = await supabaseServico()
    .from("ativos")
    .select("id,tipo")
    .or("tipo.eq.acao,and(fonte.eq.brapi,tipo.in.(etf,indice))")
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

/** Primeiro dia gravado em `historico_diario`, ou `null`. */
async function primeiroDia(id: string): Promise<string | null> {
  const { data, error } = await supabaseServico()
    .from("historico_diario")
    .select("data")
    .eq("ativo_id", id)
    .order("data", { ascending: true })
    .limit(1);
  if (error) throw new Error(`ler historico_diario de ${id}: ${error.message}`);
  return data[0]?.data ?? null;
}

/**
 * Último dia gravado, ou `null` se o histórico ainda não tem os 5 anos (primeira vez, ou
 * só os 3 meses que a brapi grátis deu): aí o coletor pede 5 anos de novo.
 */
async function ultimoDiaCompleto(id: string, agora: Date): Promise<string | null> {
  const primeiro = await primeiroDia(id);
  const quatroAnos = new Date(agora.getTime() - 4 * 365 * UM_DIA_MS).toISOString().slice(0, 10);
  if (primeiro === null || primeiro > quatroAnos) return null;
  return ultimoDia(id);
}

type Historico = { pontos: PontoPreco[]; fonte: string; periodo: string; ultima: string | null };

/** Pontos diários do Yahoo; se falhar, da brapi (`reserva`). */
async function buscarHistorico(
  id: string,
  agora: Date,
  minimo: "5d" | "1y",
  reserva: (periodo: string) => Promise<PontoPreco[]>,
): Promise<Historico> {
  const ultima = await ultimoDiaCompleto(id, agora);
  const periodo = periodoHistorico(ultima, agora, minimo);
  try {
    const pontos = await buscarHistoricoYahoo(id, periodo);
    // pediu anos e veio quase nada (o Yahoo só tem o dia de hoje do IFIX e do SMLL): tenta a brapi
    const curto = periodo === "5y" && pontos.length < MIN_PONTOS_5A;
    if (pontos.length > 0 && !curto) return { pontos, fonte: "Yahoo", periodo, ultima };
    logarAviso(ORIGEM, `Yahoo deu só ${pontos.length} dias de ${id}; tentando a brapi`);
    try {
      const daBrapi = await reserva(periodo);
      if (daBrapi.length > pontos.length) return { pontos: daBrapi, fonte: "brapi", periodo, ultima };
    } catch (erro) {
      logarAviso(ORIGEM, `brapi também falhou para ${id}`, erro);
    }
    return { pontos, fonte: "Yahoo", periodo, ultima };
  } catch (erro) {
    logarAviso(ORIGEM, `Yahoo falhou para ${id}; tentando a brapi`, erro);
  }
  return { pontos: await reserva(periodo), fonte: "brapi", periodo, ultima };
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

async function gravarLogo(ticker: string, url: string | null): Promise<void> {
  if (!url) return;
  const { error } = await supabaseServico().from("ativos").update({ logo_url: url }).eq("id", ticker);
  if (error) logarAviso(ORIGEM, `não gravei o logo de ${ticker}: ${error.message}`);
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

  // 1) histórico diário (Yahoo): vale mesmo se a brapi recusar a ação
  let doBrapi: DadosBrapi | null = null;
  const hist = await buscarHistorico(ticker, agora, "1y", async (periodo) => {
    doBrapi = await buscarBrapi(ticker, periodo);
    return doBrapi.historico;
  });
  const pontos = await gravarHistorico(ticker, hist.pontos, hist.ultima);
  const vol = volatilidadeAnual(hist.pontos, agora);
  const liquidez = liquidezMedia2m(hist.pontos, agora);

  // 2) fundamentos e proventos (brapi)
  let dados: DadosBrapi;
  try {
    dados = doBrapi ?? (await buscarBrapi(ticker, "3mo"));
  } catch (erro) {
    // brapi recusou (plano grátis): grava ao menos volatilidade e liquidez, que vêm do histórico
    const parcial: Database["public"]["Tables"]["fundamentos"]["Update"] = {};
    if (vol !== null) parcial.volatilidade_1a = vol;
    if (liquidez !== null) parcial.liquidez_media_2m = liquidez;
    if (Object.keys(parcial).length > 0) {
      // upsert: a ação recém-adicionada ainda não tem linha em `fundamentos`
      const { error } = await banco.from("fundamentos").upsert({ ativo_id: ticker, ...parcial }, { onConflict: "ativo_id" });
      if (error) logarAviso(ORIGEM, `não gravei volatilidade e liquidez de ${ticker}: ${error.message}`);
    }
    await gravarLogo(ticker, await buscarIconeBrapi(ticker));
    logarAviso(ORIGEM, `${ticker}: ${pontos} dias de histórico (${hist.fonte}); brapi recusou os fundamentos`, erro);
    return;
  }
  const proventos = juntarProventos(dados.proventos);

  if (proventos.length > 0) {
    const linhas: LinhaDividendo[] = proventos.map((p) => ({ ativo_id: ticker, ...p }));
    const { error } = await banco.from("dividendos").upsert(linhas, { onConflict: "ativo_id,data_com,tipo" });
    if (error) throw new Error(`gravar dividendos de ${ticker}: ${error.message}`);
  }

  await gravarLogo(ticker, dados.logo_url ?? (await buscarIconeBrapi(ticker)));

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
  if (vol !== null) linha.volatilidade_1a = vol;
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
      ` · ${pontos} dias de histórico (${hist.fonte} ${hist.periodo})` +
      (faltou.length ? ` · sem ${faltou.join(", ")}` : "") +
      ` · pedido ${dados.nivel}`,
  );
}

/** ETF ou índice: só o histórico diário. */
async function coletarHistorico(id: string, agora: Date): Promise<void> {
  const hist = await buscarHistorico(id, agora, "5d", (periodo) => buscarHistoricoBrapi(id, periodo));
  const pontos = await gravarHistorico(id, hist.pontos, hist.ultima);
  logar(ORIGEM, `${id}: ${pontos} dias de histórico (${hist.fonte} ${hist.periodo})`);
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
