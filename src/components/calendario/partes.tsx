"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LogoAtivo } from "@/components/ui";
import { brl, dataBr, pct } from "@/lib/formato";
import type { Dividendo } from "@/types";
import { casasValor, diaDaSemana, dyPagamento, rotuloTipo } from "./contas";
import type { AtivoCalendario, Base } from "./dados";
import { alternarFavorita } from "./favoritas";

/** Ativo da base, ou um mínimo com o ticker (ativo fora da lista). */
export function ativoDe(base: Base | null, id: string): AtivoCalendario {
  return base?.ativos.get(id) ?? { id, nome: id, logo_url: null, tipo: "acao", ordem: 0 };
}

/** Estrela de favorita: liga e desliga a ação (localStorage). */
export function Estrela({ ticker, ativa, className = "" }: { ticker: string; ativa: boolean; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={ativa}
      aria-label={ativa ? `Tirar ${ticker} das favoritas` : `Marcar ${ticker} como favorita`}
      title={ativa ? "Tirar das favoritas" : "Marcar como favorita"}
      onClick={() => alternarFavorita(ticker)}
      className={`grid size-8 shrink-0 cursor-pointer place-items-center border-0 bg-transparent text-lg leading-none ${
        ativa ? "text-dourado-texto" : "text-mudo"
      } ${className}`}
    >
      <span aria-hidden="true">{ativa ? "★" : "☆"}</span>
    </button>
  );
}

/** Chip pequeno da grade: logo + ticker + valor por ação. Leva à página da ação. */
export function ChipProvento({ provento, base }: { provento: Dividendo; base: Base | null }) {
  const ativo = ativoDe(base, provento.ativo_id);
  return (
    <Link
      href={`/acao/${provento.ativo_id}`}
      title={`${provento.ativo_id} · ${rotuloTipo(provento.tipo)} · ${brl(provento.valor, 4)} por ação`}
      className="block border border-linha-fina bg-cartao px-1 py-0.5 text-[11px] leading-tight text-tinta no-underline hover:border-linha"
    >
      <span className="flex min-w-0 items-center gap-1">
        <LogoAtivo ativo={ativo} tamanho={14} />
        <span className="truncate font-bold">{provento.ativo_id}</span>
      </span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-1">
        <span className="num">{brl(provento.valor, casasValor(provento.valor))}</span>
        {provento.tipo === "jcp" && <span className="shrink-0 text-mudo">JCP</span>}
      </span>
    </Link>
  );
}

type PropsLinha = {
  provento: Dividendo;
  base: Base | null;
  favorita: boolean;
  /** Mostra a data com (lista dos próximos 30 dias). */
  comData?: boolean;
};

/** Uma linha de provento: estrela, logo, ticker, tipo, valor por ação e DY desse pagamento. */
export function LinhaProvento({ provento, base, favorita, comData = false }: PropsLinha) {
  const ativo = ativoDe(base, provento.ativo_id);
  const dy = dyPagamento(provento.valor, base?.precos.get(provento.ativo_id));
  return (
    <li className="flex items-center gap-2 border-b border-linha-fina py-1.5 last:border-b-0">
      <Estrela ticker={provento.ativo_id} ativa={favorita} />
      <LogoAtivo ativo={ativo} tamanho={24} />
      <span className="min-w-0 flex-1">
        <Link href={`/acao/${provento.ativo_id}`} className="font-bold text-tinta">
          {provento.ativo_id}
        </Link>
        <span className="block text-[13px] text-mudo">
          {comData && (
            <>
              <span className="num">{dataBr(provento.data_com)}</span> ({diaDaSemana(provento.data_com)}) ·{" "}
            </>
          )}
          {rotuloTipo(provento.tipo)}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="num block font-semibold">{brl(provento.valor, casasValor(provento.valor))}</span>
        <span className="block text-[13px] text-mudo">
          DY <span className="num">{pct(dy, 2, { sinal: false })}</span>
        </span>
      </span>
    </li>
  );
}

/** Botão quadrado da navegação (meses, anos). */
export function BotaoNav({
  rotulo,
  onClick,
  children,
  disabled = false,
}: {
  rotulo?: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      onClick={onClick}
      disabled={disabled}
      className="min-h-11 min-w-11 cursor-pointer border-2 border-linha bg-cartao px-3 font-semibold text-tinta disabled:cursor-default disabled:opacity-40"
    >
      {children}
    </button>
  );
}
