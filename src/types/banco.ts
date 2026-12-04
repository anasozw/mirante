/**
 * Tipos do banco do Bullio, iguais a `supabase/migrations/0001_inicial.sql`.
 * Escritos à mão no formato do `supabase gen types typescript`, para o cliente
 * do Supabase ficar tipado (`SupabaseClient<Database>`).
 *
 * Mudou o SQL? Mude aqui também (só a Fundação edita esta pasta).
 *
 * Observação: colunas `numeric` chegam como `number` pelo PostgREST.
 * Datas (`timestamptz`, `date`) chegam como string ISO.
 */

export type TipoAtivo = "indice" | "moeda" | "commodity" | "etf" | "acao" | "fii" | "cripto";
export type NivelImpacto = "baixo" | "medio" | "alto";

/** Valores usados na coluna `ativos.grupo`. */
export type GrupoAtivo =
  | "americas"
  | "europa"
  | "asia"
  | "moedas"
  | "commodities"
  | "etfs"
  | "acoes"
  | "cripto";

/** Valores usados na coluna `ativos.fonte`. */
export type FonteAtivo = "brapi" | "yahoo" | "coingecko" | "bcb";

/** Chaves conhecidas da tabela `indicadores`. */
export type ChaveIndicador = "selic" | "medo_ganancia" | "dominancia_btc";

/** Valores usados em `noticias.tema` (a coluna é texto livre; o coletor só grava estes). */
export type TemaNoticia = "juros" | "cambio" | "commodities" | "empresas" | "cripto" | "politica";

/** Tipos de provento usados em `dividendos.tipo`. */
export type TipoProvento = "dividendo" | "jcp";

export type Database = {
  public: {
    Tables: {
      ativos: {
        Row: {
          id: string;
          nome: string;
          tipo: TipoAtivo;
          grupo: string | null;
          casas: number;
          ordem: number;
          fonte: string;
        };
        Insert: {
          id: string;
          nome: string;
          tipo: TipoAtivo;
          grupo?: string | null;
          casas?: number;
          ordem?: number;
          fonte: string;
        };
        Update: {
          id?: string;
          nome?: string;
          tipo?: TipoAtivo;
          grupo?: string | null;
          casas?: number;
          ordem?: number;
          fonte?: string;
        };
        Relationships: [];
      };
      cotacoes: {
        Row: {
          ativo_id: string;
          preco: number;
          var_dia: number | null;
          var_7d: number | null;
          valor_mercado: number | null;
          atualizado_em: string;
        };
        Insert: {
          ativo_id: string;
          preco: number;
          var_dia?: number | null;
          var_7d?: number | null;
          valor_mercado?: number | null;
          atualizado_em?: string;
        };
        Update: {
          ativo_id?: string;
          preco?: number;
          var_dia?: number | null;
          var_7d?: number | null;
          valor_mercado?: number | null;
          atualizado_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cotacoes_ativo_id_fkey";
            columns: ["ativo_id"];
            isOneToOne: true;
            referencedRelation: "ativos";
            referencedColumns: ["id"];
          },
        ];
      };
      historico: {
        Row: {
          ativo_id: string;
          ts: string;
          preco: number;
        };
        Insert: {
          ativo_id: string;
          ts: string;
          preco: number;
        };
        Update: {
          ativo_id?: string;
          ts?: string;
          preco?: number;
        };
        Relationships: [
          {
            foreignKeyName: "historico_ativo_id_fkey";
            columns: ["ativo_id"];
            isOneToOne: false;
            referencedRelation: "ativos";
            referencedColumns: ["id"];
          },
        ];
      };
      fundamentos: {
        Row: {
          ativo_id: string;
          dpa_12m: number | null;
          lpa: number | null;
          vpa: number | null;
          anos_dividendos: number | null;
          volatilidade_1a: number | null;
          atualizado_em: string;
        };
        Insert: {
          ativo_id: string;
          dpa_12m?: number | null;
          lpa?: number | null;
          vpa?: number | null;
          anos_dividendos?: number | null;
          volatilidade_1a?: number | null;
          atualizado_em?: string;
        };
        Update: {
          ativo_id?: string;
          dpa_12m?: number | null;
          lpa?: number | null;
          vpa?: number | null;
          anos_dividendos?: number | null;
          volatilidade_1a?: number | null;
          atualizado_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fundamentos_ativo_id_fkey";
            columns: ["ativo_id"];
            isOneToOne: true;
            referencedRelation: "ativos";
            referencedColumns: ["id"];
          },
        ];
      };
      dividendos: {
        Row: {
          ativo_id: string;
          data_com: string;
          valor: number;
          tipo: string;
        };
        Insert: {
          ativo_id: string;
          data_com: string;
          valor: number;
          tipo: string;
        };
        Update: {
          ativo_id?: string;
          data_com?: string;
          valor?: number;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dividendos_ativo_id_fkey";
            columns: ["ativo_id"];
            isOneToOne: false;
            referencedRelation: "ativos";
            referencedColumns: ["id"];
          },
        ];
      };
      indicadores: {
        Row: {
          chave: string;
          valor: number;
          rotulo: string | null;
          atualizado_em: string;
        };
        Insert: {
          chave: string;
          valor: number;
          rotulo?: string | null;
          atualizado_em?: string;
        };
        Update: {
          chave?: string;
          valor?: number;
          rotulo?: string | null;
          atualizado_em?: string;
        };
        Relationships: [];
      };
      noticias: {
        Row: {
          id: number;
          titulo: string;
          url: string;
          fonte: string;
          publicada_em: string;
          impacto: NivelImpacto;
          tema: string | null;
          ativos: string[] | null;
        };
        Insert: {
          id?: never;
          titulo: string;
          url: string;
          fonte: string;
          publicada_em: string;
          impacto?: NivelImpacto;
          tema?: string | null;
          ativos?: string[] | null;
        };
        Update: {
          id?: never;
          titulo?: string;
          url?: string;
          fonte?: string;
          publicada_em?: string;
          impacto?: NivelImpacto;
          tema?: string | null;
          ativos?: string[] | null;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      tipo_ativo: TipoAtivo;
      nivel_impacto: NivelImpacto;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type Tabelas = Database["public"]["Tables"];
export type NomeTabela = keyof Tabelas;

/** Linha de uma tabela, ex.: `Linha<"cotacoes">`. */
export type Linha<T extends NomeTabela> = Tabelas[T]["Row"];
/** Dados para inserir/upsert, ex.: `NovaLinha<"cotacoes">`. */
export type NovaLinha<T extends NomeTabela> = Tabelas[T]["Insert"];
/** Dados para update parcial. */
export type AlteracaoLinha<T extends NomeTabela> = Tabelas[T]["Update"];

export type Ativo = Linha<"ativos">;
export type Cotacao = Linha<"cotacoes">;
export type PontoHistorico = Linha<"historico">;
export type Fundamentos = Linha<"fundamentos">;
export type Dividendo = Linha<"dividendos">;
export type Indicador = Linha<"indicadores">;
export type Noticia = Linha<"noticias">;
