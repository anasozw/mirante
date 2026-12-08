import type { ClienteServico } from "../comum";
import type { NovaLinha } from "../../src/types/banco";
import { FONTES_MERCADO, type AtivoMercado, type FonteMercado } from "./coletor";

const ehFonteMercado = (f: string): f is FonteMercado => (FONTES_MERCADO as readonly string[]).includes(f);

/** Operações do coletor no Supabase. Erro do banco vira exceção. */
export function bancoMercado(db: ClienteServico) {
  return {
    async carregarAtivos(): Promise<AtivoMercado[]> {
      const { data, error } = await db.from("ativos").select("id, fonte").in("fonte", [...FONTES_MERCADO]);
      if (error) throw new Error(`ler ativos: ${error.message}`);
      return data.flatMap((a) => (ehFonteMercado(a.fonte) ? [{ id: a.id, fonte: a.fonte }] : []));
    },

    async carregarUltimos(ids: string[]): Promise<Map<string, number>> {
      if (ids.length === 0) return new Map();
      const { data, error } = await db.from("cotacoes").select("ativo_id, preco").in("ativo_id", ids);
      if (error) throw new Error(`ler cotações: ${error.message}`);
      return new Map(data.map((c) => [c.ativo_id, Number(c.preco)]));
    },

    async gravarCotacoes(linhas: NovaLinha<"cotacoes">[]): Promise<void> {
      const { error } = await db.from("cotacoes").upsert(linhas, { onConflict: "ativo_id" });
      if (error) throw new Error(`gravar cotações: ${error.message}`);
    },

    async gravarHistorico(linhas: NovaLinha<"historico">[]): Promise<void> {
      const { error } = await db
        .from("historico")
        .upsert(linhas, { onConflict: "ativo_id,ts", ignoreDuplicates: true });
      if (error) throw new Error(`gravar histórico: ${error.message}`);
    },

    /** Apaga pontos com mais de 24 h dos ativos deste coletor. Devolve quantos. */
    async limparHistorico(ids: string[], agora = new Date()): Promise<number> {
      if (ids.length === 0) return 0;
      const limite = new Date(agora.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const { error, count } = await db
        .from("historico")
        .delete({ count: "exact" })
        .in("ativo_id", ids)
        .lt("ts", limite);
      if (error) throw new Error(`limpar histórico: ${error.message}`);
      return count ?? 0;
    },

    /** Ids dos ativos com `fonte = 'yahoo'` (os do `historico_diario` deste coletor). */
    async carregarIdsYahoo(): Promise<string[]> {
      const { data, error } = await db.from("ativos").select("id").eq("fonte", "yahoo").order("ordem");
      if (error) throw new Error(`ler ativos do Yahoo: ${error.message}`);
      return data.map((a) => a.id);
    },

    /** Data ("AAAA-MM-DD") do último ponto de `historico_diario` do ativo, ou `null`. */
    async ultimaDataDiario(id: string): Promise<string | null> {
      const { data, error } = await db
        .from("historico_diario")
        .select("data")
        .eq("ativo_id", id)
        .order("data", { ascending: false })
        .limit(1);
      if (error) throw new Error(`ler historico_diario: ${error.message}`);
      return data[0]?.data ?? null;
    },

    /** Grava (ou regrava) fechamentos diários, em lotes de 1000. */
    async gravarDiario(linhas: NovaLinha<"historico_diario">[]): Promise<void> {
      for (let i = 0; i < linhas.length; i += 1000) {
        const { error } = await db
          .from("historico_diario")
          .upsert(linhas.slice(i, i + 1000), { onConflict: "ativo_id,data" });
        if (error) throw new Error(`gravar historico_diario: ${error.message}`);
      }
    },

    /** `var_30d` e `var_1a` da cotação (só atualiza: o ativo sem cotação fica sem). */
    async gravarVariacoes(id: string, v: { var_30d: number | null; var_1a: number | null }): Promise<void> {
      const { error } = await db.from("cotacoes").update(v).eq("ativo_id", id);
      if (error) throw new Error(`gravar variações: ${error.message}`);
    },

    async gravarIndicador(linha: NovaLinha<"indicadores">): Promise<void> {
      const { error } = await db.from("indicadores").upsert(linha, { onConflict: "chave" });
      if (error) throw new Error(`gravar indicador: ${error.message}`);
    },
  };
}
