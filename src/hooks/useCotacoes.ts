"use client";

import { useEffect, useMemo, useState } from "react";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { ativosExemplo, cotacoesExemplo, usarExemplo } from "@/dados-exemplo";
import { supabaseNavegador } from "@/lib/supabase";
import type { Ativo, Cotacao, GrupoAtivo, TipoAtivo } from "@/types/banco";

/**
 * Cotações ao vivo.
 *
 * Carrega `ativos` + `cotacoes` e assina o Realtime de `cotacoes`. A cada preço novo,
 * guarda o anterior e marca a `direcao` ('sobe' | 'cai'), que volta para `null` depois de 1 s.
 * Sem Supabase configurado, usa `src/dados-exemplo/` e simula variações a cada 2 s.
 */

export type Direcao = "sobe" | "cai" | null;

/**
 * Quais ativos carregar. Um ativo entra se casar com **qualquer** um dos critérios
 * (ex.: `{ grupos: ["moedas"], ids: ["DXY"] }` = todas as moedas mais o DXY).
 * Filtro vazio = todos os ativos.
 */
export type FiltroCotacoes = {
  ids?: readonly string[];
  grupos?: readonly GrupoAtivo[];
  tipos?: readonly TipoAtivo[];
};

export type CotacaoViva = {
  ativo: Ativo;
  /** `null` enquanto o ativo ainda não tem cotação no banco. */
  cotacao: Cotacao | null;
  /** Preço antes da última mudança. */
  anterior: number | null;
  /** Para onde o preço foi na última mudança; `null` 1 s depois. */
  direcao: Direcao;
  /** Sobe a cada mudança de preço (use como `key` para reiniciar a animação). */
  marca: number;
};

export type ResultadoCotacoes = {
  /** Na ordem de `ativos.ordem` (e do grupo). */
  itens: CotacaoViva[];
  porId: ReadonlyMap<string, CotacaoViva>;
  /** Horário (ISO) da cotação mais recente recebida; `null` antes de carregar. */
  atualizadoEm: string | null;
  /** `true` quando os dados são de exemplo (simulados). */
  exemplo: boolean;
  carregando: boolean;
  erro: string | null;
};

type Viva = Omit<CotacaoViva, "ativo">;

type Estado = {
  ativos: Ativo[];
  vivas: Record<string, Viva>;
  atualizadoEm: string | null;
  carregando: boolean;
  erro: string | null;
};

const ORDEM_GRUPO: Record<string, number> = {
  americas: 1,
  europa: 2,
  asia: 3,
  moedas: 4,
  commodities: 5,
  etfs: 6,
  acoes: 7,
  cripto: 8,
};

/** `true` se o ativo entra no filtro. Exportado para teste. */
export function casaFiltro(ativo: Ativo, filtro: FiltroCotacoes): boolean {
  const { ids, grupos, tipos } = filtro;
  if (!ids?.length && !grupos?.length && !tipos?.length) return true;
  return Boolean(
    ids?.includes(ativo.id) ||
      (ativo.grupo !== null && grupos?.includes(ativo.grupo as GrupoAtivo)) ||
      tipos?.includes(ativo.tipo),
  );
}

/** Ordena por grupo e depois por `ordem`. Exportado para teste. */
export function ordenarAtivos(ativos: readonly Ativo[]): Ativo[] {
  return [...ativos].sort(
    (a, b) =>
      (ORDEM_GRUPO[a.grupo ?? ""] ?? 99) - (ORDEM_GRUPO[b.grupo ?? ""] ?? 99) ||
      a.ordem - b.ordem ||
      a.id.localeCompare(b.id),
  );
}

/** Direção de uma mudança de preço. Exportado para teste. */
export function direcaoDe(anterior: number | null | undefined, novo: number): Direcao {
  if (anterior === null || anterior === undefined || anterior === novo) return null;
  return novo > anterior ? "sobe" : "cai";
}

/**
 * Aplica cotações novas ao estado: guarda o preço anterior e marca a direção.
 * Exportado para teste.
 */
export function aplicarCotacoes(
  vivas: Record<string, Viva>,
  novas: readonly Cotacao[],
): Record<string, Viva> {
  const proximo = { ...vivas };
  for (const c of novas) {
    const atual = proximo[c.ativo_id];
    const direcao = direcaoDe(atual?.cotacao?.preco, c.preco);
    proximo[c.ativo_id] = direcao
      ? { cotacao: c, anterior: atual?.cotacao?.preco ?? null, direcao, marca: (atual?.marca ?? 0) + 1 }
      : { cotacao: c, anterior: atual?.anterior ?? null, direcao: atual?.direcao ?? null, marca: atual?.marca ?? 0 };
  }
  return proximo;
}

const numero = (x: unknown): number | null =>
  x === null || x === undefined || x === "" ? null : Number(x);

/**
 * O Realtime pode mandar colunas `numeric` como texto; aqui viram `number`.
 * Exportado para teste.
 */
export function normalizarCotacao(c: Cotacao): Cotacao {
  return {
    ...c,
    preco: Number(c.preco),
    var_dia: numero(c.var_dia),
    var_7d: numero(c.var_7d),
    valor_mercado: numero(c.valor_mercado),
    // colunas da 0002: antes da migration chegam `undefined`
    var_1h: numero(c.var_1h),
    var_30d: numero(c.var_30d),
    var_1a: numero(c.var_1a),
    volume_24h: numero(c.volume_24h),
  };
}

function maisRecente(cotacoes: readonly Cotacao[], atual: string | null): string | null {
  let max = atual;
  for (const c of cotacoes) if (max === null || c.atualizado_em > max) max = c.atualizado_em;
  return max;
}

function estadoExemplo(filtro: FiltroCotacoes): Estado {
  const ativos = ordenarAtivos(ativosExemplo.filter((a) => casaFiltro(a, filtro)));
  const ids = new Set(ativos.map((a) => a.id));
  const vivas: Record<string, Viva> = {};
  for (const c of cotacoesExemplo) {
    if (ids.has(c.ativo_id)) vivas[c.ativo_id] = { cotacao: c, anterior: null, direcao: null, marca: 0 };
  }
  return { ativos, vivas, atualizadoEm: null, carregando: false, erro: null };
}

const ESTADO_VAZIO: Estado = { ativos: [], vivas: {}, atualizadoEm: null, carregando: true, erro: null };

/** Duração do pisca, em ms. */
const PISCA_MS = 1000;
/** Intervalo da simulação com dados de exemplo, em ms. */
const SIMULACAO_MS = 2000;

let contadorCanal = 0;

export function useCotacoes(filtro: FiltroCotacoes = {}): ResultadoCotacoes {
  const exemplo = usarExemplo();
  // Chave estável do filtro, para o efeito não reiniciar a cada render.
  const chave = JSON.stringify({
    ids: [...(filtro.ids ?? [])].sort(),
    grupos: [...(filtro.grupos ?? [])].sort(),
    tipos: [...(filtro.tipos ?? [])].sort(),
  });

  const [estado, setEstado] = useState<Estado>(() => (exemplo ? estadoExemplo(filtro) : ESTADO_VAZIO));

  useEffect(() => {
    const f = JSON.parse(chave) as FiltroCotacoes;
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    let vivo = true;

    // Último preço conhecido de cada ativo (para decidir quando agendar o fim do pisca).
    const ultimos = new Map<string, number>();
    const agendarFimDoPisca = (id: string) => {
      clearTimeout(timers.get(id));
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          if (!vivo) return;
          setEstado((s) => {
            const v = s.vivas[id];
            if (!v?.direcao) return s;
            return { ...s, vivas: { ...s.vivas, [id]: { ...v, direcao: null } } };
          });
        }, PISCA_MS),
      );
    };

    // Recebe cotações novas: atualiza o estado e agenda a volta da direção para null.
    const receber = (novas: readonly Cotacao[], horario?: string) => {
      if (!vivo || novas.length === 0) return;
      for (const c of novas) {
        if (direcaoDe(ultimos.get(c.ativo_id), c.preco)) agendarFimDoPisca(c.ativo_id);
        ultimos.set(c.ativo_id, c.preco);
      }
      setEstado((s) => ({
        ...s,
        vivas: aplicarCotacoes(s.vivas, novas),
        atualizadoEm: horario ?? maisRecente(novas, s.atualizadoEm),
      }));
    };

    let parar: () => void;

    if (exemplo) {
      // Mesmo comportamento do protótipo: a cada 2 s, uns 30% dos ativos (40% das criptos)
      // mudam um pouco de preço.
      const base = estadoExemplo(f);
      const precos = new Map<string, Cotacao>();
      for (const id of Object.keys(base.vivas)) {
        const c = base.vivas[id].cotacao;
        if (c) {
          precos.set(id, c);
          ultimos.set(id, c.preco);
        }
      }
      const tipo = new Map(base.ativos.map((a) => [a.id, a.tipo]));

      const marcarAgora = setTimeout(() => {
        if (vivo) setEstado((s) => ({ ...s, atualizadoEm: new Date().toISOString() }));
      }, 0);

      const intervalo = setInterval(() => {
        const agora = new Date().toISOString();
        const novas: Cotacao[] = [];
        for (const [id, c] of precos) {
          const cripto = tipo.get(id) === "cripto";
          if (Math.random() >= (cripto ? 0.4 : 0.3)) continue;
          const k = (Math.random() - 0.5) * (cripto ? 0.004 : 0.0016);
          const preco = c.preco * (1 + k);
          // Variação do dia recalculada a partir do preço de abertura.
          const abertura = c.preco / (1 + (c.var_dia ?? 0) / 100);
          const nova: Cotacao = {
            ...c,
            preco,
            var_dia: (preco / abertura - 1) * 100,
            atualizado_em: agora,
          };
          precos.set(id, nova);
          novas.push(nova);
        }
        if (novas.length > 0) receber(novas, agora);
        else if (vivo) setEstado((s) => ({ ...s, atualizadoEm: agora }));
      }, SIMULACAO_MS);

      parar = () => {
        clearTimeout(marcarAgora);
        clearInterval(intervalo);
      };
    } else {
      const sb = supabaseNavegador();
      let ids = new Set<string>();
      let ativosCarregados = false;

      const carregarCotacoes = async () => {
        if (!ativosCarregados) return;
        if (ids.size === 0) {
          setEstado((s) => ({ ...s, carregando: false }));
          return;
        }
        const { data, error } = await sb.from("cotacoes").select("*").in("ativo_id", [...ids]);
        if (!vivo) return;
        if (error) {
          setEstado((s) => ({ ...s, erro: "Não foi possível carregar as cotações." }));
          return;
        }
        receber(data ?? []);
        setEstado((s) => ({ ...s, carregando: false, erro: null }));
      };

      const carregar = async () => {
        const { data, error } = await sb.from("ativos").select("*");
        if (!vivo) return;
        if (error) {
          setEstado((s) => ({ ...s, carregando: false, erro: "Não foi possível carregar os ativos." }));
          return;
        }
        const ativos = ordenarAtivos((data ?? []).filter((a) => casaFiltro(a, f)));
        ids = new Set(ativos.map((a) => a.id));
        ativosCarregados = true;
        setEstado((s) => ({ ...s, ativos }));
        await carregarCotacoes();
      };

      const canal = sb
        .channel(`cotacoes-vivas-${++contadorCanal}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "cotacoes" },
          (payload: RealtimePostgresChangesPayload<Cotacao>) => {
            if (payload.eventType === "DELETE") return;
            const c = payload.new;
            if (ids.has(c.ativo_id)) receber([normalizarCotacao(c)]);
          },
        )
        .subscribe((status) => {
          // Ao (re)conectar, busca tudo de novo para não perder mudanças do intervalo.
          if (status === "SUBSCRIBED") void carregarCotacoes();
        });

      void carregar();

      parar = () => {
        void sb.removeChannel(canal);
      };
    }

    return () => {
      vivo = false;
      parar();
      for (const t of timers.values()) clearTimeout(t);
    };
  }, [chave, exemplo]);

  return useMemo(() => {
    const itens: CotacaoViva[] = estado.ativos.map((ativo) => ({
      ativo,
      ...(estado.vivas[ativo.id] ?? { cotacao: null, anterior: null, direcao: null, marca: 0 }),
    }));
    return {
      itens,
      porId: new Map(itens.map((i) => [i.ativo.id, i])),
      atualizadoEm: estado.atualizadoEm,
      exemplo,
      carregando: estado.carregando,
      erro: estado.erro,
    };
  }, [estado, exemplo]);
}
