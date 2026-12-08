"use client";

import { useId, useState, type FormEvent } from "react";
import type { Ativo, Cotacao } from "@/types";

type Props = {
  /** Dados de exemplo: não dá para adicionar (não há banco). */
  exemplo: boolean;
  /** Chamado com a ação criada, para ela entrar na tabela na hora. */
  aoCriar: (ativo: Ativo, cotacao: Cotacao | null) => void;
};

type Situacao = { tipo: "ok" | "erro"; texto: string } | null;

/** Botão "Nova ação": abre um campo de ticker e chama `POST /api/ativos`. */
export function NovaAcao({ exemplo, aoCriar }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [ticker, setTicker] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [situacao, setSituacao] = useState<Situacao>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando || ticker.trim() === "") return;
    setEnviando(true);
    setSituacao(null);
    try {
      const resp = await fetch("/api/ativos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker }),
      });
      const dados = (await resp.json().catch(() => ({}))) as { erro?: string; ativo?: Ativo; cotacao?: Cotacao | null };
      if (!resp.ok || !dados.ativo) {
        setSituacao({ tipo: "erro", texto: dados.erro ?? "Não foi possível adicionar agora." });
        return;
      }
      aoCriar(dados.ativo, dados.cotacao ?? null);
      setSituacao({
        tipo: "ok",
        texto: `${dados.ativo.id} adicionada. Os fundamentos aparecem quando o coletor rodar.`,
      });
      setTicker("");
    } catch {
      setSituacao({ tipo: "erro", texto: "Sem conexão. Tente de novo." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={`${id}-painel`}
        onClick={() => setAberto((a) => !a)}
        className={`min-h-11 cursor-pointer border-2 border-linha px-3.5 py-2 font-semibold ${
          aberto ? "bg-marca text-sobre-marca" : "bg-cartao text-tinta"
        }`}
      >
        + Nova ação
      </button>
      {aberto && (
        <div
          id={`${id}-painel`}
          className="absolute right-0 z-20 mt-1 w-72 border-2 border-linha bg-fundo p-3 shadow-lg max-sm:left-0 max-sm:right-auto"
        >
          {exemplo ? (
            <p className="m-0 text-sm text-mudo">Com os dados de exemplo não dá para adicionar ações.</p>
          ) : (
            <form onSubmit={enviar}>
              <label htmlFor={`${id}-ticker`} className="mb-1.5 block font-semibold">
                Ticker da B3
              </label>
              <div className="flex gap-2">
                <input
                  id={`${id}-ticker`}
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  placeholder="EGIE3"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={8}
                  className="min-h-11 w-full min-w-0 rounded-none border-2 border-linha bg-cartao px-3 text-base text-tinta uppercase"
                />
                <button
                  type="submit"
                  disabled={enviando}
                  className="min-h-11 shrink-0 cursor-pointer border-2 border-linha bg-marca px-3.5 font-semibold text-sobre-marca disabled:cursor-wait disabled:opacity-60"
                >
                  {enviando ? "Conferindo…" : "Adicionar"}
                </button>
              </div>
              <p className="mt-2 mb-0 text-[13px] text-mudo">Até 100 ações no total.</p>
            </form>
          )}
          <p aria-live="polite" role={situacao?.tipo === "erro" ? "alert" : undefined} className="mt-2 mb-0 text-sm font-semibold empty:hidden">
            {situacao?.texto}
          </p>
        </div>
      )}
    </div>
  );
}
