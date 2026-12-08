/**
 * Coletor de mercado: índices, moedas, commodities, ETFs e ações → `cotacoes` e `historico`;
 * Selic → `indicadores`; fechamentos diários do Yahoo → `historico_diario` (e `var_30d`, `var_1a`). Rode com `npm run coletor:mercado`.
 */
import { aoEncerrar, emLoop, exigirVariavel, logar, supabaseServico, variavelNumero } from "../comum";
import { bancoMercado } from "./banco";
import { buscarBcb, buscarSelic } from "./bcb";
import { buscarBrapi } from "./brapi";
import { ColetorMercado } from "./coletor";
import { buscarSerieYahoo, rodadaDiario } from "./diario";
import { buscarYahoo } from "./yahoo";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;

const intervaloMs = variavelNumero("MERCADO_INTERVALO_MS", 30_000);
const b3ForaPregaoMs = variavelNumero("MERCADO_B3_FORA_PREGAO_MS", 10 * MINUTO);
const historicoMs = variavelNumero("MERCADO_HISTORICO_MS", 5 * MINUTO);
/**
 * De onde vêm as cotações da B3 (ativos com `fonte = 'brapi'`): `yahoo` (padrão, grátis,
 * ~15 min de atraso) ou `brapi` (precisa de plano que aceite vários tickers por requisição).
 */
const fonteB3 = process.env.MERCADO_FONTE_B3?.trim() === "brapi" ? "brapi" : "yahoo";
const tokenBrapi = fonteB3 === "brapi" ? exigirVariavel("BRAPI_TOKEN") : "";
logar("mercado", `cotações da B3 pelo ${fonteB3 === "brapi" ? "brapi" : "Yahoo"} (MERCADO_FONTE_B3)`);

const banco = bancoMercado(supabaseServico());

const coletor = new ColetorMercado(
  {
    carregarAtivos: banco.carregarAtivos,
    carregarUltimos: banco.carregarUltimos,
    buscar: {
      brapi: (ids) => (fonteB3 === "brapi" ? buscarBrapi(ids, tokenBrapi) : buscarYahoo(ids)),
      yahoo: (ids) => buscarYahoo(ids),
      bcb: (ids) => buscarBcb(ids),
    },
    gravarCotacoes: banco.gravarCotacoes,
    gravarHistorico: banco.gravarHistorico,
  },
  { b3ForaPregaoMs, historicoMs },
);

const pararCotacoes = emLoop(() => coletor.rodada(), intervaloMs, { nome: "mercado" });

const pararLimpeza = emLoop(
  async () => {
    const ids = (await banco.carregarAtivos()).map((a) => a.id);
    const n = await banco.limparHistorico(ids);
    logar("mercado/limpeza", `${n} pontos com mais de 24 h apagados do histórico`);
  },
  HORA,
  { nome: "mercado/limpeza" },
);

// Selic 1x por dia; se falhar, tenta de novo em 15 min.
let selicOk = false;
const pararSelic = emLoop(
  async () => {
    selicOk = false;
    const selic = await buscarSelic();
    if (!selic) throw new Error("SGS não devolveu a Selic");
    await banco.gravarIndicador(selic);
    selicOk = true;
    logar("mercado/selic", `Selic ${selic.valor}% gravada`);
  },
  () => (selicOk ? 24 * HORA : 15 * MINUTO),
  { nome: "mercado/selic" },
);

// historico_diario dos ativos do Yahoo: na largada (5 anos para quem não tem nada)
// e a cada 6 h (regrava o dia de hoje e pega o fechamento de ontem).
const pararDiario = emLoop(
  async () => {
    await rodadaDiario({
      carregarIds: banco.carregarIdsYahoo,
      ultimaData: banco.ultimaDataDiario,
      buscarSerie: buscarSerieYahoo,
      gravarPontos: banco.gravarDiario,
      gravarVariacoes: banco.gravarVariacoes,
    });
  },
  6 * HORA,
  { nome: "mercado/diario" },
);

aoEncerrar(pararCotacoes, pararLimpeza, pararSelic, pararDiario);
