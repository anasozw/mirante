/**
 * Coletor de mercado: índices, moedas, commodities, ETFs e ações → `cotacoes` e `historico`;
 * Selic → `indicadores`. Rode com `npm run coletor:mercado`.
 */
import { aoEncerrar, emLoop, exigirVariavel, logar, supabaseServico, variavelNumero } from "../comum";
import { bancoMercado } from "./banco";
import { buscarBcb, buscarSelic } from "./bcb";
import { buscarBrapi } from "./brapi";
import { ColetorMercado } from "./coletor";
import { buscarYahoo } from "./yahoo";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;

const intervaloMs = variavelNumero("MERCADO_INTERVALO_MS", 30_000);
const b3ForaPregaoMs = variavelNumero("MERCADO_B3_FORA_PREGAO_MS", 10 * MINUTO);
const historicoMs = variavelNumero("MERCADO_HISTORICO_MS", 5 * MINUTO);
const tokenBrapi = exigirVariavel("BRAPI_TOKEN");

const banco = bancoMercado(supabaseServico());

const coletor = new ColetorMercado(
  {
    carregarAtivos: banco.carregarAtivos,
    carregarUltimos: banco.carregarUltimos,
    buscar: {
      brapi: (ids) => buscarBrapi(ids, tokenBrapi),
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

aoEncerrar(pararCotacoes, pararLimpeza, pararSelic);
