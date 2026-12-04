/**
 * Coletor de notícias: a cada 15 min lê os feeds RSS de `fontes.ts` e grava em `noticias`.
 *
 *   npm run coletor:noticias            (roda para sempre)
 *   npm run coletor:noticias -- --uma   (uma rodada só e sai)
 *   npm run coletor:noticias -- --seco  (lê e classifica, mostra na tela e não grava)
 */
import { aoEncerrar, emLoop, logar, supabaseServico } from "../comum";
import { ativosDoSeed } from "./ativos-padrao";
import { coletar, lerFeeds, prepararCandidatas } from "./coletar";
import { agrupar } from "./agrupar";

const INTERVALO_MS = 15 * 60 * 1000;
const args = process.argv.slice(2);

if (args.includes("--seco")) {
  const itens = await lerFeeds();
  const { candidatas, foraDaJanela, irrelevantes } = prepararCandidatas(itens, ativosDoSeed());
  const { inserir, repetidas } = agrupar(candidatas, []);
  for (const n of inserir) {
    console.log(`[${n.impacto}] ${n.tema ?? "-"} · ${n.fonte} · ${n.titulo} · ${(n.ativos ?? []).join(",")}`);
  }
  logar(
    "noticias",
    `seco: ${itens.length} itens · ${inserir.length} notícias · ${repetidas} repetidas · ` +
      `${irrelevantes} fora do mercado · ${foraDaJanela} fora das 24 h`,
  );
} else if (args.includes("--uma")) {
  await coletar(supabaseServico());
} else {
  const parar = emLoop(() => coletar(supabaseServico()), INTERVALO_MS, { nome: "noticias" });
  aoEncerrar(parar);
}
