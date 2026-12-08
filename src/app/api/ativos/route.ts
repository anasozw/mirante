import { createClient } from "@supabase/supabase-js";
import type { Ativo, Cotacao, Database } from "@/types/banco";
import {
  LimitePorHora,
  MAX_ACOES,
  eAcaoNaLista,
  ipDoPedido,
  normalizarTicker,
  validarCotacao,
  type RespostaListaBrapi,
  type RespostaQuoteBrapi,
} from "./validacao";

/**
 * "Nova ação" do Preço-teto. `POST /api/ativos` com `{ "ticker": "EGIE3" }`.
 * Só no servidor: usa a chave de serviço (escreve no banco) e o token da brapi.
 * Valida o ticker na brapi, cria o ativo (`adicionado_por_usuario = true`), grava a
 * primeira cotação e devolve `{ ativo, cotacao }`. Daí em diante o coletor de mercado
 * atualiza a cotação (ele lê a lista de `ativos` a cada rodada) e o de fundamentos, o resto.
 */

const limite = new LimitePorHora();

function erro(status: number, mensagem: string): Response {
  return Response.json({ erro: mensagem }, { status });
}

async function brapi<T>(caminho: string, token: string): Promise<T | null> {
  try {
    const resp = await fetch(`https://brapi.dev/api/${caminho}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = process.env.BRAPI_TOKEN;
  if (!url || !chave || !token) return erro(503, "Adicionar ações não está disponível neste servidor.");

  if (!limite.permitir(ipDoPedido(request.headers))) {
    return erro(429, "Muitos pedidos. Tente de novo daqui a uma hora.");
  }

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return erro(400, "Pedido inválido.");
  }
  const ticker = normalizarTicker((corpo as { ticker?: unknown } | null)?.ticker);
  if (!ticker) return erro(400, "Isso não parece um ticker de ação da B3 (ex.: EGIE3, TAEE11).");

  const db = createClient<Database>(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

  const existente = await db.from("ativos").select("id").eq("id", ticker).maybeSingle();
  if (existente.error) return erro(500, "Não foi possível consultar o banco agora.");
  if (existente.data) return erro(409, `${ticker} já está na lista.`);

  const acoes = await db.from("ativos").select("ordem").eq("tipo", "acao").order("ordem", { ascending: false });
  if (acoes.error) return erro(500, "Não foi possível consultar o banco agora.");
  if (acoes.data.length >= MAX_ACOES) return erro(409, `A lista já tem ${MAX_ACOES} ações, o máximo.`);

  const [quote, lista] = await Promise.all([
    brapi<RespostaQuoteBrapi>(`quote/${encodeURIComponent(ticker)}`, token),
    brapi<RespostaListaBrapi>(`quote/list?search=${encodeURIComponent(ticker)}`, token),
  ]);
  const acao = quote ? validarCotacao(quote, ticker) : null;
  if (!acao) return erro(404, `Não encontrei a ação ${ticker} na B3.`);
  if (lista && eAcaoNaLista(lista, ticker) === false) {
    return erro(400, `${ticker} não é uma ação (pode ser fundo, ETF ou BDR).`);
  }

  const ativo: Ativo = {
    id: ticker,
    nome: acao.nome,
    tipo: "acao",
    grupo: "acoes",
    casas: 2,
    ordem: (acoes.data[0]?.ordem ?? 0) + 1,
    fonte: "brapi",
    logo_url: acao.logo_url,
    rank: null,
    adicionado_por_usuario: true,
  };
  const criado = await db.from("ativos").insert(ativo);
  if (criado.error) {
    // dois pedidos ao mesmo tempo: o outro criou primeiro
    if (criado.error.code === "23505") return erro(409, `${ticker} já está na lista.`);
    return erro(500, "Não foi possível adicionar a ação agora.");
  }

  const cotacao: Cotacao = {
    ativo_id: ticker,
    preco: acao.preco,
    var_dia: acao.var_dia,
    var_7d: null,
    valor_mercado: null,
    var_1h: null,
    var_30d: null,
    var_1a: null,
    volume_24h: null,
    atualizado_em: new Date().toISOString(),
  };
  const gravada = await db.from("cotacoes").upsert(cotacao, { onConflict: "ativo_id" });
  if (gravada.error) return Response.json({ ativo, cotacao: null }, { status: 201 });

  return Response.json({ ativo, cotacao }, { status: 201 });
}
