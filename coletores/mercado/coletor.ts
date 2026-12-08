import { logar, logarErro } from "../comum";
import type { NovaLinha } from "../../src/types/banco";
import { filtrarMudancas } from "./mudancas";
import { emPregaoB3 } from "./pregao";
import type { CotacaoFonte } from "./tipos";

export type FonteMercado = "brapi" | "yahoo" | "bcb";
export const FONTES_MERCADO: readonly FonteMercado[] = ["brapi", "yahoo", "bcb"];

/** Ativo como o coletor precisa dele. */
export type AtivoMercado = { id: string; fonte: FonteMercado };

/** Tudo que o coletor faz fora dele (rede e banco), para poder testar. */
export type Dependencias = {
  carregarAtivos: () => Promise<AtivoMercado[]>;
  /** Último preço gravado de cada ativo (na largada). */
  carregarUltimos: (ids: string[]) => Promise<Map<string, number>>;
  buscar: Record<FonteMercado, (ids: string[]) => Promise<CotacaoFonte[]>>;
  gravarCotacoes: (linhas: NovaLinha<"cotacoes">[]) => Promise<void>;
  gravarHistorico: (linhas: NovaLinha<"historico">[]) => Promise<void>;
  agora?: () => Date;
  emPregao?: (agora: Date) => boolean;
};

export type Intervalos = {
  /** Fora do pregão, ativos da B3 (brapi) só são buscados a cada X ms. */
  b3ForaPregaoMs: number;
  /** Um ponto no `historico` a cada X ms. */
  historicoMs: number;
};

const ORIGEM = "mercado";

/**
 * Estado do coletor de mercado. `rodada()` é chamada pelo loop a cada 30 s:
 * busca as fontes que estão na vez, grava em `cotacoes` só o que mudou
 * e, a cada 5 min, um ponto de cada ativo no `historico`.
 */
export class ColetorMercado {
  private ativos: AtivoMercado[] = [];
  /** Último preço gravado em `cotacoes`. */
  private readonly gravados = new Map<string, number>();
  /** Última cotação conhecida (gravada ou não), para o histórico. */
  private readonly conhecidas = new Map<string, CotacaoFonte>();
  private ultimaBuscaB3 = 0;
  private ultimoHistorico = 0;
  private iniciado = false;

  constructor(
    private readonly dep: Dependencias,
    private readonly intervalos: Intervalos,
  ) {}

  private agora(): Date {
    return this.dep.agora?.() ?? new Date();
  }

  private async carregarAtivos(): Promise<void> {
    try {
      this.ativos = await this.dep.carregarAtivos();
    } catch (erro) {
      if (this.ativos.length === 0) throw erro;
      logarErro(ORIGEM, "não consegui ler a lista de ativos; sigo com a anterior", erro);
    }
    if (!this.iniciado) {
      const ultimos = await this.dep.carregarUltimos(this.ativos.map((a) => a.id));
      for (const [id, preco] of ultimos) this.gravados.set(id, preco);
      this.iniciado = true;
      logar(ORIGEM, `${this.ativos.length} ativos (${resumo(this.ativos)})`);
    }
  }

  /** Fontes na vez nesta rodada. */
  fontesDaVez(agora: Date): FonteMercado[] {
    const pregao = (this.dep.emPregao ?? emPregaoB3)(agora);
    const b3NaVez = pregao || agora.getTime() - this.ultimaBuscaB3 >= this.intervalos.b3ForaPregaoMs;
    return FONTES_MERCADO.filter((f) => f !== "brapi" || b3NaVez);
  }

  async rodada(): Promise<void> {
    await this.carregarAtivos();
    const agora = this.agora();
    const fontes = this.fontesDaVez(agora);

    const resultados = await Promise.all(
      fontes.map(async (fonte) => {
        const ids = this.ativos.filter((a) => a.fonte === fonte).map((a) => a.id);
        if (ids.length === 0) return [];
        try {
          const cotacoes = await this.dep.buscar[fonte](ids);
          if (fonte === "brapi") this.ultimaBuscaB3 = agora.getTime();
          return cotacoes;
        } catch (erro) {
          logarErro(`${ORIGEM}/${fonte}`, `falhou; sigo com as outras fontes`, erro);
          return [];
        }
      }),
    );
    const novas = resultados.flat();
    for (const c of novas) this.conhecidas.set(c.ativo_id, c);

    const mudaram = filtrarMudancas(novas, this.gravados);
    if (mudaram.length > 0) {
      const atualizado_em = agora.toISOString();
      await this.dep.gravarCotacoes(mudaram.map((c) => ({ ...c, atualizado_em })));
      for (const c of mudaram) this.gravados.set(c.ativo_id, c.preco);
    }
    logar(ORIGEM, `${fontes.join("+")}: ${novas.length} cotações, ${mudaram.length} mudaram`);

    await this.talvezHistorico(agora);
  }

  private async talvezHistorico(agora: Date): Promise<void> {
    if (agora.getTime() - this.ultimoHistorico < this.intervalos.historicoMs) return;
    if (this.conhecidas.size === 0) return;
    // ts no minuto cheio: rodadas repetidas no mesmo minuto não duplicam o ponto
    const ts = new Date(Math.floor(agora.getTime() / 60_000) * 60_000).toISOString();
    const linhas = [...this.conhecidas.values()].map((c) => ({ ativo_id: c.ativo_id, ts, preco: c.preco }));
    await this.dep.gravarHistorico(linhas);
    this.ultimoHistorico = agora.getTime();
    logar(ORIGEM, `${linhas.length} pontos no histórico`);
  }
}

function resumo(ativos: AtivoMercado[]): string {
  return FONTES_MERCADO.map((f) => `${f}: ${ativos.filter((a) => a.fonte === f).length}`).join(", ");
}
