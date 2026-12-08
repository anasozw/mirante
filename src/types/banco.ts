/**
 * Tipos do banco do Bullio, iguais a `supabase/migrations/` (0001_inicial e 0002_rodada2).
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

/** Regiões usadas em `noticias.regiao`. */
export type RegiaoNoticia = "brasil" | "eua" | "china" | "europa" | "mundo";

/** Outro portal que publicou a mesma notícia (`noticias.outras_fontes`). */
export type OutraFonte = { fonte: string; url: string };

/** Partes da nota de Resiliência a crises (`fundamentos.resiliencia_partes`), cada uma 0–100 ou `null` (sem dado). */
export type PartesResiliencia = {
  endividamento: number | null;
  cobertura_juros: number | null;
  liquidez: number | null;
  estabilidade_lucro: number | null;
  dividendo_estresse: number | null;
};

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
          logo_url: string | null;
          /** Posição por valor de mercado (cripto). */
          rank: number | null;
          adicionado_por_usuario: boolean;
        };
        Insert: {
          id: string;
          nome: string;
          tipo: TipoAtivo;
          grupo?: string | null;
          casas?: number;
          ordem?: number;
          fonte: string;
          logo_url?: string | null;
          rank?: number | null;
          adicionado_por_usuario?: boolean;
        };
        Update: {
          id?: string;
          nome?: string;
          tipo?: TipoAtivo;
          grupo?: string | null;
          casas?: number;
          ordem?: number;
          fonte?: string;
          logo_url?: string | null;
          rank?: number | null;
          adicionado_por_usuario?: boolean;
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
          /** Em %, só cripto. */
          var_1h: number | null;
          /** Em %. */
          var_30d: number | null;
          /** Em %. */
          var_1a: number | null;
          /** Volume de 24 h, na moeda do preço. */
          volume_24h: number | null;
          atualizado_em: string;
        };
        Insert: {
          ativo_id: string;
          preco: number;
          var_dia?: number | null;
          var_7d?: number | null;
          valor_mercado?: number | null;
          var_1h?: number | null;
          var_30d?: number | null;
          var_1a?: number | null;
          volume_24h?: number | null;
          atualizado_em?: string;
        };
        Update: {
          ativo_id?: string;
          preco?: number;
          var_dia?: number | null;
          var_7d?: number | null;
          valor_mercado?: number | null;
          var_1h?: number | null;
          var_30d?: number | null;
          var_1a?: number | null;
          volume_24h?: number | null;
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
          /** %. */
          roe: number | null;
          /** %. */
          payout: number | null;
          /** R$, 12 meses. */
          lucro_liquido: number | null;
          /** R$. */
          patrimonio_liquido: number | null;
          /** R$. */
          valor_mercado: number | null;
          /** R$ negociados por dia, média de 2 meses. */
          liquidez_media_2m: number | null;
          /** R$. */
          divida_liquida: number | null;
          /** R$, 12 meses. */
          ebitda: number | null;
          /** ativo circulante ÷ passivo circulante. */
          liquidez_corrente: number | null;
          /** EBIT ÷ despesa financeira. */
          cobertura_juros: number | null;
          /** anos com lucro, dos últimos 10. */
          anos_lucro: number | null;
          /** nota de Resiliência a crises, 0–100. */
          resiliencia: number | null;
          /** partes da nota. */
          resiliencia_partes: PartesResiliencia | null;
          atualizado_em: string;
        };
        Insert: {
          ativo_id: string;
          dpa_12m?: number | null;
          lpa?: number | null;
          vpa?: number | null;
          anos_dividendos?: number | null;
          volatilidade_1a?: number | null;
          roe?: number | null;
          payout?: number | null;
          lucro_liquido?: number | null;
          patrimonio_liquido?: number | null;
          valor_mercado?: number | null;
          liquidez_media_2m?: number | null;
          divida_liquida?: number | null;
          ebitda?: number | null;
          liquidez_corrente?: number | null;
          cobertura_juros?: number | null;
          anos_lucro?: number | null;
          resiliencia?: number | null;
          resiliencia_partes?: PartesResiliencia | null;
          atualizado_em?: string;
        };
        Update: {
          ativo_id?: string;
          dpa_12m?: number | null;
          lpa?: number | null;
          vpa?: number | null;
          anos_dividendos?: number | null;
          volatilidade_1a?: number | null;
          roe?: number | null;
          payout?: number | null;
          lucro_liquido?: number | null;
          patrimonio_liquido?: number | null;
          valor_mercado?: number | null;
          liquidez_media_2m?: number | null;
          divida_liquida?: number | null;
          ebitda?: number | null;
          liquidez_corrente?: number | null;
          cobertura_juros?: number | null;
          anos_lucro?: number | null;
          resiliencia?: number | null;
          resiliencia_partes?: PartesResiliencia | null;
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
          /** Outros portais que deram o mesmo fato. */
          outras_fontes: OutraFonte[];
          regiao: RegiaoNoticia[];
          /** Idioma original ("pt", "en"...). */
          idioma: string;
          /** Título no idioma original, quando `titulo` foi traduzido. */
          titulo_original: string | null;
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
          outras_fontes?: OutraFonte[];
          regiao?: RegiaoNoticia[];
          idioma?: string;
          titulo_original?: string | null;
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
          outras_fontes?: OutraFonte[];
          regiao?: RegiaoNoticia[];
          idioma?: string;
          titulo_original?: string | null;
        };
        Relationships: [];
      };
      historico_diario: {
        Row: {
          ativo_id: string;
          /** "AAAA-MM-DD" */
          data: string;
          fechamento: number;
        };
        Insert: {
          ativo_id: string;
          data: string;
          fechamento: number;
        };
        Update: {
          ativo_id?: string;
          data?: string;
          fechamento?: number;
        };
        Relationships: [
          {
            foreignKeyName: "historico_diario_ativo_id_fkey";
            columns: ["ativo_id"];
            isOneToOne: false;
            referencedRelation: "ativos";
            referencedColumns: ["id"];
          },
        ];
      };
      cripto_detalhes: {
        Row: {
          ativo_id: string;
          circulante: number | null;
          oferta_total: number | null;
          oferta_max: number | null;
          /** Valor totalmente diluído, US$. */
          fdv: number | null;
          /** Máxima histórica, US$. */
          ath: number | null;
          ath_data: string | null;
          /** Mínima histórica, US$. */
          atl: number | null;
          atl_data: string | null;
          /** "Em resumo", em português. */
          descricao: string | null;
          site: string | null;
          atualizado_em: string;
        };
        Insert: {
          ativo_id: string;
          circulante?: number | null;
          oferta_total?: number | null;
          oferta_max?: number | null;
          fdv?: number | null;
          ath?: number | null;
          ath_data?: string | null;
          atl?: number | null;
          atl_data?: string | null;
          descricao?: string | null;
          site?: string | null;
          atualizado_em?: string;
        };
        Update: {
          ativo_id?: string;
          circulante?: number | null;
          oferta_total?: number | null;
          oferta_max?: number | null;
          fdv?: number | null;
          ath?: number | null;
          ath_data?: string | null;
          atl?: number | null;
          atl_data?: string | null;
          descricao?: string | null;
          site?: string | null;
          atualizado_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cripto_detalhes_ativo_id_fkey";
            columns: ["ativo_id"];
            isOneToOne: true;
            referencedRelation: "ativos";
            referencedColumns: ["id"];
          },
        ];
      };
      indicadores_historico: {
        Row: {
          chave: string;
          /** "AAAA-MM-DD" */
          data: string;
          valor: number;
        };
        Insert: {
          chave: string;
          data: string;
          valor: number;
        };
        Update: {
          chave?: string;
          data?: string;
          valor?: number;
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
export type PontoDiario = Linha<"historico_diario">;
export type CriptoDetalhes = Linha<"cripto_detalhes">;
export type IndicadorHistorico = Linha<"indicadores_historico">;
