/**
 * Coletor cripto (tarefas 02 e 08).
 *
 * - a cada 60 s: top 100 da CoinGecko (uma chamada) → `ativos` (cria as que faltam; `rank` e
 *   `logo_url` de todas), `cotacoes` (só o que mudou) e, a cada 5 min, um ponto em `historico`;
 * - a cada 10 min: `/global` → indicadores do mercado todo (+ um ponto por dia em
 *   `indicadores_historico`); rede Bitcoin (mempool.space): taxa e dias até o halving;
 *   fechamento de hoje das 20 maiores em `historico_diario`, e o histórico completo das que
 *   ainda não têm;
 * - a cada 1 h: medo e ganância (alternative.me) e limpeza do `historico` com mais de 24 h;
 * - uma vez por dia (conferido de hora em hora): `cripto_detalhes` das 20 maiores.
 *
 * Todas as chamadas à CoinGecko passam por uma fila (`limite.ts`) para não passar do limite.
 *
 * Rodar: `npm run coletor:cripto` (lê o `.env.local` da raiz).
 * Uma rodada de cada laço e sai: `npm run coletor:cripto -- --uma`.
 */
import type { Database } from "../../src/types/banco";
import {
  aoEncerrar,
  buscarJson,
  buscarTexto,
  carregarAmbiente,
  comRetry,
  emLoop,
  ErroHttp,
  logar,
  logarAviso,
  logarErro,
  supabaseServico,
  type OpcoesRetry,
} from "../comum";
import {
  TOP_DETALHES,
  URL_MEMPOOL_ALTURA,
  URL_MEMPOOL_TAXAS,
  diasAteHalving,
  lerAltura,
  paraDetalhes,
  paraHistoricoDiario,
  pontoDeHoje,
  proximoHalving,
  taxaRecomendada,
  urlGraficoDiario,
  urlMoeda,
  type GraficoCoinGecko,
  type MoedaCoinGecko,
  type TaxasMempool,
} from "./detalhes";
import {
  INTERVALO_HISTORICO_MS,
  cabecalhosCoinGecko,
  diaUtc,
  indicadoresGlobais,
  lerMedoGanancia,
  linhaDoBanco,
  medoGananciaPorDia,
  paraCotacoes,
  soMudancas,
  tsHistorico,
  urlGlobal,
  urlMedoGanancia,
  urlMercados,
  urlTop,
  type GlobalCoinGecko,
  type IndicadorLido,
  type LinhaCotacao,
  type MercadoCoinGecko,
  type RespostaMedoGanancia,
} from "./fontes";
import { criarFila, intervaloCoinGecko } from "./limite";
import { MAPA_COINGECKO } from "./mapa";
import { planejarAtivos } from "./top100";

type AtivoRow = Database["public"]["Tables"]["ativos"]["Row"];

const ORIGEM = "cripto";
const MIN = 60_000;
const INTERVALO_COTACOES_MS = MIN;
const INTERVALO_GLOBAL_MS = 10 * MIN;
const INTERVALO_HORA_MS = 60 * MIN;
const ATIVOS_VALEM_MS = 60 * MIN;
/** Detalhes gravados há menos que isso não são buscados de novo (ex.: ao reiniciar o coletor). */
const DETALHES_VALEM_MS = 20 * 60 * MIN;
/** Uma moeda já tem o histórico completo se tem ponto com mais que isso de idade. */
const HISTORICO_COMPLETO_DIAS = 300;

// O plano grátis da CoinGecko às vezes responde 429 sem Retry-After: espera generosa.
const RETRY_COINGECKO: OpcoesRetry = { origem: ORIGEM, tentativas: 4, esperaMs: 15_000, esperaMaxMs: 60_000 };

carregarAmbiente();
const chaveCoinGecko = process.env.COINGECKO_API_KEY || undefined;
const db = supabaseServico();
const fila = criarFila(intervaloCoinGecko(Boolean(chaveCoinGecko)));

/** Busca na CoinGecko, na fila e com novas tentativas. */
function coinGecko<T>(url: string): Promise<T> {
  return fila(() => comRetry(() => buscarJson<T>(url, { headers: cabecalhosCoinGecko(chaveCoinGecko) }), RETRY_COINGECKO));
}

// ---------------------------------------------------------------- estado

/** Todos os ativos do banco (de qualquer tipo, para não repetir id), relidos a cada hora. */
let ativosBanco: AtivoRow[] = [];
let ativosLidosEm = 0;
/** id da CoinGecko → id do Bullio das moedas acompanhadas (atualizado a cada rodada). */
let porCoinGecko = new Map<string, string>();
/** Última resposta do top 100 (ordem de valor de mercado). */
let ultimoTop: MercadoCoinGecko[] = [];
/** Última linha gravada de cada ativo (para só gravar o que mudou). */
const gravadas = new Map<string, LinhaCotacao>();
let gravadasLidas = false;
let ultimoHistorico = "";
/** Moedas com o histórico diário completo (não precisa buscar de novo). */
const historicoCompleto = new Set<string>();
/** O plano da CoinGecko recusou `days=max` (só 365 dias): não tenta de novo. */
let historicoMaxNegado = false;
/** Resolve quando o primeiro top 100 chega (os laços de detalhes e diário esperam por ele). */
let avisarTop: () => void = () => {};
const primeiroTop = new Promise<void>((ok) => (avisarTop = ok));

async function carregarAtivos(): Promise<void> {
  if (ativosBanco.length > 0 && Date.now() - ativosLidosEm < ATIVOS_VALEM_MS) return;
  const { data, error } = await db.from("ativos").select("*");
  if (error) throw new Error(`lendo ativos: ${error.message}`);
  ativosBanco = data;
  ativosLidosEm = Date.now();
}

async function lerGravadas(ids: readonly string[]): Promise<void> {
  const { data, error } = await db.from("cotacoes").select("*").in("ativo_id", [...ids]);
  if (error) throw new Error(`lendo cotações: ${error.message}`);
  for (const l of data) gravadas.set(l.ativo_id, linhaDoBanco(l));
  gravadasLidas = true;
}

/** Top 20 da última rodada, com o id do Bullio. */
function topDetalhes(): { id: string; mercado: MercadoCoinGecko }[] {
  return ultimoTop
    .slice(0, TOP_DETALHES)
    .map((mercado) => ({ id: porCoinGecko.get(mercado.id), mercado }))
    .filter((x): x is { id: string; mercado: MercadoCoinGecko } => Boolean(x.id));
}

// ---------------------------------------------------------------- top 100 e cotações

async function sincronizarAtivos(top: readonly MercadoCoinGecko[]): Promise<Map<string, string>> {
  await carregarAtivos();
  const plano = planejarAtivos(top, ativosBanco);
  if (plano.ignorados.length) logarAviso(ORIGEM, `sem id possível no Bullio, ignoradas: ${plano.ignorados.join(", ")}`);

  if (plano.novos.length) {
    const { error } = await db.from("ativos").insert(plano.novos);
    if (error) throw new Error(`criando ativos: ${error.message}`);
    logar(ORIGEM, `${plano.novos.length} criptos novas em ativos: ${plano.novos.map((a) => a.id).join(", ")}`);
  }
  if (plano.alterados.length) {
    const { error } = await db.from("ativos").upsert(plano.alterados);
    if (error) throw new Error(`atualizando rank/logo: ${error.message}`);
    const sairam = plano.alterados.filter((a) => a.rank === null).map((a) => a.id);
    logar(ORIGEM, `rank/logo de ${plano.alterados.length} criptos atualizados${sairam.length ? `; fora do top: ${sairam.join(", ")}` : ""}`);
  }
  if (plano.novos.length || plano.alterados.length) {
    const mudou = new Map([...plano.novos, ...plano.alterados].map((a) => [a.id, a]));
    ativosBanco = [...ativosBanco.filter((a) => !mudou.has(a.id)), ...mudou.values()];
  }
  return plano.porCoinGecko;
}

async function rodadaCotacoes(): Promise<void> {
  const top = await coinGecko<MercadoCoinGecko[]>(urlTop());
  const mapa = await sincronizarAtivos(top);
  ultimoTop = top;
  avisarTop();

  // moedas da lista fixa (seed) que saíram do top: uma chamada a mais, só quando precisa
  const fora = Object.entries(MAPA_COINGECKO).filter(([, cg]) => !mapa.has(cg));
  let mercados = top;
  if (fora.length) {
    const extra = await coinGecko<MercadoCoinGecko[]>(urlMercados(fora.map(([, cg]) => cg)));
    for (const [bullio, cg] of fora) mapa.set(cg, bullio);
    mercados = [...top, ...extra];
  }
  porCoinGecko = mapa;

  const linhas = paraCotacoes(mercados, mapa);
  if (!gravadasLidas) await lerGravadas(linhas.map((l) => l.ativo_id));

  const agora = new Date();
  const mudaram = soMudancas(linhas, gravadas);
  if (mudaram.length) {
    const iso = agora.toISOString();
    const { error } = await db.from("cotacoes").upsert(mudaram.map((l) => ({ ...l, atualizado_em: iso })));
    if (error) throw new Error(`gravando cotações: ${error.message}`);
    for (const l of mudaram) gravadas.set(l.ativo_id, l);
  }

  const ts = tsHistorico(agora);
  let pontos = 0;
  if (ts !== ultimoHistorico && linhas.length) {
    const { error } = await db
      .from("historico")
      .upsert(linhas.map((l) => ({ ativo_id: l.ativo_id, ts, preco: l.preco })), { onConflict: "ativo_id,ts" });
    if (error) throw new Error(`gravando histórico: ${error.message}`);
    ultimoHistorico = ts;
    pontos = linhas.length;
  }

  logar(ORIGEM, `${mudaram.length} de ${linhas.length} cotações mudaram${pontos ? `; ${pontos} pontos no histórico` : ""}`);
}

// ---------------------------------------------------------------- indicadores

async function gravarIndicadores(lista: readonly IndicadorLido[], agora = new Date()): Promise<void> {
  if (lista.length === 0) return;
  const iso = agora.toISOString();
  const data = diaUtc(agora.getTime());
  const { error } = await db
    .from("indicadores")
    .upsert(lista.map(({ chave, valor, rotulo }) => ({ chave, valor, rotulo, atualizado_em: iso })));
  if (error) throw new Error(`gravando indicadores: ${error.message}`);
  // um ponto por dia: regravado ao longo do dia, o último fica
  const { error: e2 } = await db
    .from("indicadores_historico")
    .upsert(lista.map(({ chave, valor }) => ({ chave, data, valor })), { onConflict: "chave,data" });
  if (e2) throw new Error(`gravando indicadores_historico: ${e2.message}`);
}

async function rodadaGlobal(): Promise<void> {
  const global = await coinGecko<GlobalCoinGecko>(urlGlobal());
  const lista = indicadoresGlobais(global);
  if (!lista.some((i) => i.chave === "dominancia_btc")) throw new Error("CoinGecko /global sem market_cap_percentage.btc");
  await gravarIndicadores(lista);
  logar(ORIGEM, `indicadores globais: ${lista.map((i) => `${i.chave}=${Number(i.valor.toPrecision(6))}`).join(", ")}`);
}

async function rodadaRedeBitcoin(): Promise<void> {
  const [taxas, alturaTexto] = await Promise.all([
    comRetry(() => buscarJson<TaxasMempool>(URL_MEMPOOL_TAXAS), { origem: ORIGEM }),
    comRetry(() => buscarTexto(URL_MEMPOOL_ALTURA), { origem: ORIGEM }),
  ]);
  const lista: IndicadorLido[] = [];
  const taxa = taxaRecomendada(taxas);
  if (taxa !== null) lista.push({ chave: "btc_taxa_satvb", valor: taxa, rotulo: "Taxa recomendada da rede Bitcoin (sat/vB, ~30 min)" });
  const altura = lerAltura(alturaTexto);
  const dias = altura === null ? null : diasAteHalving(altura);
  if (altura !== null && dias !== null) {
    lista.push({ chave: "btc_halving_dias", valor: dias, rotulo: `Dias até o halving (bloco ${proximoHalving(altura)})` });
  }
  if (lista.length === 0) throw new Error("mempool.space respondeu sem taxa nem altura");
  await gravarIndicadores(lista);
  logar(ORIGEM, `rede Bitcoin: taxa ${taxa ?? "?"} sat/vB, bloco ${altura ?? "?"}, ${dias ?? "?"} dias até o halving`);
}

let medoComHistorico = false;

async function rodadaMedoGanancia(): Promise<void> {
  // na primeira vez, um ano de histórico; depois, os últimos dias
  const dias = medoComHistorico ? 3 : 400;
  const resp = await comRetry(() => buscarJson<RespostaMedoGanancia>(urlMedoGanancia(dias)), { origem: ORIGEM });
  const lido = lerMedoGanancia(resp);
  if (!lido) throw new Error("alternative.me respondeu sem valor válido");
  const { error } = await db
    .from("indicadores")
    .upsert({ chave: "medo_ganancia", valor: lido.valor, rotulo: lido.rotulo, atualizado_em: new Date().toISOString() });
  if (error) throw new Error(`gravando medo_ganancia: ${error.message}`);
  const pontos = medoGananciaPorDia(resp);
  if (pontos.length) {
    const { error: e2 } = await db
      .from("indicadores_historico")
      .upsert(pontos.map((p) => ({ chave: "medo_ganancia", ...p })), { onConflict: "chave,data" });
    if (e2) throw new Error(`gravando histórico do medo e ganância: ${e2.message}`);
  }
  medoComHistorico = true;
  logar(ORIGEM, `medo e ganância: ${lido.valor} (${lido.rotulo}); ${pontos.length} dias no histórico`);
}

// ---------------------------------------------------------------- histórico diário

/** Confere no banco quais das moedas já têm o histórico completo. */
async function conferirHistoricoCompleto(ids: readonly string[]): Promise<void> {
  const faltam = ids.filter((id) => !historicoCompleto.has(id));
  if (faltam.length === 0) return;
  const limite = diaUtc(Date.now() - HISTORICO_COMPLETO_DIAS * 24 * 60 * MIN);
  for (const id of faltam) {
    const { count, error } = await db
      .from("historico_diario")
      .select("ativo_id", { count: "exact", head: true })
      .eq("ativo_id", id)
      .lte("data", limite);
    if (error) throw new Error(`lendo historico_diario: ${error.message}`);
    if ((count ?? 0) > 0) historicoCompleto.add(id);
  }
}

/** Busca todo o histórico disponível. O plano grátis só dá 365 dias: tenta "max" e cai para 365. */
async function buscarHistorico(idCg: string): Promise<GraficoCoinGecko> {
  if (!historicoMaxNegado) {
    try {
      return await coinGecko<GraficoCoinGecko>(urlGraficoDiario(idCg, "max"));
    } catch (erro) {
      if (!(erro instanceof ErroHttp && (erro.status === 401 || erro.status === 403))) throw erro;
      historicoMaxNegado = true;
      logarAviso(ORIGEM, "a CoinGecko recusou days=max (plano grátis: só 365 dias); sigo com 365");
    }
  }
  return coinGecko<GraficoCoinGecko>(urlGraficoDiario(idCg, 365));
}

async function gravarDiario(linhas: Database["public"]["Tables"]["historico_diario"]["Insert"][]): Promise<void> {
  for (let i = 0; i < linhas.length; i += 1000) {
    const { error } = await db.from("historico_diario").upsert(linhas.slice(i, i + 1000), { onConflict: "ativo_id,data" });
    if (error) throw new Error(`gravando historico_diario: ${error.message}`);
  }
}

async function rodadaDiario(): Promise<void> {
  await primeiroTop;
  const top = topDetalhes();

  // fechamento de hoje (regravado a cada 10 min; o último do dia fica)
  const agora = new Date();
  const hoje = top
    .map(({ id }) => gravadas.get(id))
    .filter((l): l is LinhaCotacao => Boolean(l))
    .map((l) => pontoDeHoje(l.ativo_id, l.preco, agora));
  await gravarDiario(hoje);

  // histórico completo das que ainda não têm (na fila da CoinGecko, uma de cada vez)
  await conferirHistoricoCompleto(top.map((t) => t.id));
  const faltam = top.filter((t) => !historicoCompleto.has(t.id));
  for (const { id, mercado } of faltam) {
    try {
      const linhas = paraHistoricoDiario(id, await buscarHistorico(mercado.id));
      await gravarDiario(linhas);
      historicoCompleto.add(id);
      logar(ORIGEM, `${id}: ${linhas.length} dias em historico_diario (desde ${linhas[0]?.data ?? "?"})`);
    } catch (erro) {
      logarErro(ORIGEM, `${id}: histórico diário falhou; tento na próxima rodada`, erro);
    }
  }
  logar(ORIGEM, `fechamento de hoje de ${hoje.length} criptos${faltam.length ? `; histórico buscado para ${faltam.length}` : ""}`);
}

// ---------------------------------------------------------------- detalhes

async function rodadaDetalhes(): Promise<void> {
  await primeiroTop;
  const top = topDetalhes();
  const { data, error } = await db.from("cripto_detalhes").select("ativo_id, atualizado_em").in("ativo_id", top.map((t) => t.id));
  if (error) throw new Error(`lendo cripto_detalhes: ${error.message}`);
  const recentes = new Set(
    data.filter((d) => Date.now() - Date.parse(d.atualizado_em) < DETALHES_VALEM_MS).map((d) => d.ativo_id),
  );
  let feitas = 0;
  for (const { id, mercado } of top) {
    if (recentes.has(id)) continue;
    let moeda: MoedaCoinGecko | null = null;
    try {
      moeda = await coinGecko<MoedaCoinGecko>(urlMoeda(mercado.id));
    } catch (erro) {
      logarAviso(ORIGEM, `${id}: /coins/${mercado.id} falhou; gravo sem o site`, erro);
    }
    const { error: e2 } = await db.from("cripto_detalhes").upsert(paraDetalhes(id, mercado, moeda, new Date()));
    if (e2) throw new Error(`gravando cripto_detalhes de ${id}: ${e2.message}`);
    feitas++;
  }
  logar(ORIGEM, `detalhes: ${feitas} gravados, ${top.length - feitas} ainda valiam`);
}

// ---------------------------------------------------------------- limpeza

async function limparHistorico(): Promise<void> {
  const ids = [...new Set(porCoinGecko.values())];
  if (ids.length === 0) return;
  const limite = new Date(Date.now() - 24 * 60 * MIN - INTERVALO_HISTORICO_MS).toISOString();
  const { error, count } = await db.from("historico").delete({ count: "exact" }).in("ativo_id", ids).lt("ts", limite);
  if (error) throw new Error(`limpando histórico: ${error.message}`);
  if (count) logar(ORIGEM, `${count} pontos antigos removidos do histórico`);
}

// ---------------------------------------------------------------- largada

logar(ORIGEM, chaveCoinGecko ? "CoinGecko com chave demo" : "CoinGecko sem chave (limite público)");

if (process.argv.includes("--uma")) {
  const rodadas: [string, () => Promise<void>][] = [
    ["cotacoes", rodadaCotacoes],
    ["global", rodadaGlobal],
    ["rede-bitcoin", rodadaRedeBitcoin],
    ["medo", rodadaMedoGanancia],
    ["diario", rodadaDiario],
    ["detalhes", rodadaDetalhes],
    ["limpeza", limparHistorico],
  ];
  let falhas = 0;
  for (const [nome, fn] of rodadas) {
    try {
      await fn();
    } catch (erro) {
      falhas++;
      logarErro(`cripto:${nome}`, "rodada falhou", erro);
    }
    if (nome === "cotacoes") avisarTop(); // se as cotações falharam, as outras não ficam esperando
  }
  process.exit(falhas ? 1 : 0);
} else {
  const paradas = [
    emLoop(rodadaCotacoes, INTERVALO_COTACOES_MS, { nome: "cripto:cotacoes" }),
    emLoop(rodadaGlobal, INTERVALO_GLOBAL_MS, { nome: "cripto:global" }),
    emLoop(rodadaRedeBitcoin, INTERVALO_GLOBAL_MS, { nome: "cripto:rede-bitcoin" }),
    emLoop(rodadaMedoGanancia, INTERVALO_HORA_MS, { nome: "cripto:medo" }),
    // esperam o primeiro top 100 chegar; detalhes confere de hora em hora quem tem mais de 20 h
    emLoop(rodadaDiario, INTERVALO_GLOBAL_MS, { nome: "cripto:diario" }),
    emLoop(rodadaDetalhes, INTERVALO_HORA_MS, { nome: "cripto:detalhes" }),
    emLoop(limparHistorico, INTERVALO_HORA_MS, { nome: "cripto:limpeza", imediato: false }),
  ];
  aoEncerrar(...paradas);
}
