/**
 * Coletor cripto (tarefa 02).
 *
 * - a cada 60 s: preços, 24 h, 7 d e valor de mercado (CoinGecko, uma chamada) → `cotacoes`
 *   (só o que mudou) e, a cada 5 min, um ponto em `historico`;
 * - a cada 10 min: dominância do BTC → `indicadores.dominancia_btc`;
 * - a cada 1 h: medo e ganância (alternative.me) → `indicadores.medo_ganancia`,
 *   e limpeza do `historico` das criptos com mais de 24 h.
 *
 * Rodar: `npm run coletor:cripto` (lê o `.env.local` da raiz).
 */
import {
  aoEncerrar,
  carregarAmbiente,
  buscarJson,
  comRetry,
  emLoop,
  logar,
  logarAviso,
  supabaseServico,
  type OpcoesRetry,
} from "../comum";
import {
  cabecalhosCoinGecko,
  dominanciaBtc,
  INTERVALO_HISTORICO_MS,
  lerMedoGanancia,
  paraCotacoes,
  soMudancas,
  tsHistorico,
  urlGlobal,
  urlMercados,
  URL_MEDO_GANANCIA,
  type GlobalCoinGecko,
  type LinhaCotacao,
  type MercadoCoinGecko,
  type RespostaMedoGanancia,
} from "./fontes";
import { mapearAtivos } from "./mapa";

const ORIGEM = "cripto";
const INTERVALO_COTACOES_MS = 60_000;
const INTERVALO_DOMINANCIA_MS = 10 * 60_000;
const INTERVALO_HORA_MS = 60 * 60_000;
const ATIVOS_VALEM_MS = 60 * 60_000;

// O plano grátis da CoinGecko às vezes responde 429 sem Retry-After: espera generosa.
const RETRY_COINGECKO: OpcoesRetry = { origem: ORIGEM, tentativas: 4, esperaMs: 15_000, esperaMaxMs: 60_000 };

carregarAmbiente();
const chaveCoinGecko = process.env.COINGECKO_API_KEY || undefined;
const db = supabaseServico();

// ---------------------------------------------------------------- estado

/** id do Bullio → id da CoinGecko, relido do banco a cada hora. */
let ativos = new Map<string, string>();
let ativosLidosEm = 0;
/** Última linha gravada de cada ativo (para só gravar o que mudou). */
const gravadas = new Map<string, LinhaCotacao>();
let ultimoHistorico = "";

async function carregarAtivos(): Promise<Map<string, string>> {
  if (ativos.size > 0 && Date.now() - ativosLidosEm < ATIVOS_VALEM_MS) return ativos;
  const { data, error } = await db.from("ativos").select("id").eq("tipo", "cripto").order("ordem");
  if (error) throw new Error(`lendo ativos: ${error.message}`);
  const { mapeados, semMapa } = mapearAtivos(data.map((a) => a.id));
  if (semMapa.length) logarAviso(ORIGEM, `sem id da CoinGecko em mapa.ts, ignorados: ${semMapa.join(", ")}`);
  if (mapeados.size === 0) throw new Error("nenhuma cripto com tipo = 'cripto' e id no mapa");
  if (mapeados.size !== ativos.size) logar(ORIGEM, `${mapeados.size} criptos para acompanhar`);
  ativos = mapeados;
  ativosLidosEm = Date.now();
  return ativos;
}

async function lerGravadas(): Promise<void> {
  const { data, error } = await db
    .from("cotacoes")
    .select("ativo_id, preco, var_dia, var_7d, valor_mercado")
    .in("ativo_id", [...ativos.keys()]);
  if (error) throw new Error(`lendo cotações: ${error.message}`);
  for (const l of data) gravadas.set(l.ativo_id, l);
}

// ---------------------------------------------------------------- rodadas

async function rodadaCotacoes(): Promise<void> {
  const primeira = ativos.size === 0;
  const mapa = await carregarAtivos();
  if (primeira) await lerGravadas();

  const mercados = await comRetry(
    () => buscarJson<MercadoCoinGecko[]>(urlMercados([...mapa.values()]), { headers: cabecalhosCoinGecko(chaveCoinGecko) }),
    RETRY_COINGECKO,
  );
  const porCoinGecko = new Map([...mapa].map(([bullio, cg]) => [cg, bullio]));
  const linhas = paraCotacoes(mercados, porCoinGecko);

  const faltando = [...mapa.keys()].filter((id) => !linhas.some((l) => l.ativo_id === id));
  if (faltando.length) logarAviso(ORIGEM, `CoinGecko não trouxe: ${faltando.join(", ")}`);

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

async function gravarIndicador(chave: "dominancia_btc" | "medo_ganancia", valor: number, rotulo: string): Promise<void> {
  const { error } = await db
    .from("indicadores")
    .upsert({ chave, valor, rotulo, atualizado_em: new Date().toISOString() });
  if (error) throw new Error(`gravando ${chave}: ${error.message}`);
}

async function rodadaDominancia(): Promise<void> {
  const global = await comRetry(
    () => buscarJson<GlobalCoinGecko>(urlGlobal(), { headers: cabecalhosCoinGecko(chaveCoinGecko) }),
    RETRY_COINGECKO,
  );
  const valor = dominanciaBtc(global);
  if (valor === null) throw new Error("CoinGecko /global sem market_cap_percentage.btc");
  await gravarIndicador("dominancia_btc", valor, "Dominância do Bitcoin (%)");
  logar(ORIGEM, `dominância do BTC: ${valor.toFixed(2)}%`);
}

async function rodadaMedoGanancia(): Promise<void> {
  const resp = await comRetry(() => buscarJson<RespostaMedoGanancia>(URL_MEDO_GANANCIA), { origem: ORIGEM });
  const lido = lerMedoGanancia(resp);
  if (!lido) throw new Error("alternative.me respondeu sem valor válido");
  await gravarIndicador("medo_ganancia", lido.valor, lido.rotulo);
  logar(ORIGEM, `medo e ganância: ${lido.valor} (${lido.rotulo})`);
}

async function limparHistorico(): Promise<void> {
  if (ativos.size === 0) return;
  const limite = new Date(Date.now() - 24 * 60 * 60_000 - INTERVALO_HISTORICO_MS).toISOString();
  const { error, count } = await db
    .from("historico")
    .delete({ count: "exact" })
    .in("ativo_id", [...ativos.keys()])
    .lt("ts", limite);
  if (error) throw new Error(`limpando histórico: ${error.message}`);
  if (count) logar(ORIGEM, `${count} pontos antigos removidos do histórico`);
}

// ---------------------------------------------------------------- largada

logar(ORIGEM, chaveCoinGecko ? "CoinGecko com chave demo" : "CoinGecko sem chave (limite público)");

const paradas = [
  emLoop(rodadaCotacoes, INTERVALO_COTACOES_MS, { nome: "cripto:cotacoes" }),
  emLoop(rodadaDominancia, INTERVALO_DOMINANCIA_MS, { nome: "cripto:dominancia" }),
  emLoop(rodadaMedoGanancia, INTERVALO_HORA_MS, { nome: "cripto:medo" }),
  emLoop(limparHistorico, INTERVALO_HORA_MS, { nome: "cripto:limpeza", imediato: false }),
];

aoEncerrar(...paradas);
