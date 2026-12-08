/**
 * Coletor de notícias: a cada 15 min lê os feeds RSS de `fontes.ts` (brasileiros e internacionais),
 * traduz os títulos em inglês se houver `TRADUCAO_API_KEY` e grava em `noticias`.
 *
 *   npm run coletor:noticias            (roda para sempre)
 *   npm run coletor:noticias -- --uma   (uma rodada só e sai)
 *   npm run coletor:noticias -- --seco  (lê e classifica, mostra na tela e não grava)
 */
import { aoEncerrar, emLoop, logar, supabaseServico } from "../comum";
import { ativosDoSeed } from "./ativos-padrao";
import { coletar, lerEPreparar } from "./coletar";
import { agrupar } from "./agrupar";

const INTERVALO_MS = 15 * 60 * 1000;
const args = process.argv.slice(2);

if (args.includes("--seco")) {
  const { itens, candidatas, foraDaJanela, irrelevantes, traduzidas, emIngles } = await lerEPreparar(ativosDoSeed());
  const { inserir, repetidas } = agrupar(candidatas, []);
  for (const n of inserir) {
    const original = n.titulo_original ? ` [${n.titulo_original}]` : n.idioma === "en" ? " [em inglês]" : "";
    console.log(
      `[${n.impacto}] ${n.tema ?? "-"} · ${(n.regiao ?? []).join("+")} · ${n.fonte} · ${n.titulo}${original} · ` +
        `${(n.ativos ?? []).join(",")}${n.outras_fontes.length ? ` · +${n.outras_fontes.map((o) => o.fonte).join(",")}` : ""}`,
    );
  }
  logar(
    "noticias",
    `seco: ${itens.length} itens (${emIngles} em inglês, ${traduzidas} traduzidos) · ${inserir.length} notícias · ` +
      `${repetidas} repetidas · ${irrelevantes} fora do mercado · ${foraDaJanela} fora das 24 h`,
  );
} else if (args.includes("--uma")) {
  await coletar(supabaseServico());
} else {
  const parar = emLoop(() => coletar(supabaseServico()), INTERVALO_MS, { nome: "noticias" });
  aoEncerrar(parar);
}
