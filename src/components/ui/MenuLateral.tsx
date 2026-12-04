"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { BotaoTema } from "./BotaoTema";
import { Logo } from "./Logo";
import { definirRecolhido, useMenuRecolhido } from "./menuRecolhido";
import { Icone, ItensNavegacao, ItensSemMarcacao } from "./Navegacao";

/** Largura a partir da qual o menu fica fixo à esquerda (igual ao `min-[900px]` das classes). */
const DESKTOP = "(min-width: 900px)";

type Props = {
  /** Mostra o link "Dados de exemplo" no pé do menu. */
  exemplo: boolean;
};

function Conteudo({ exemplo, aoEscolher }: Props & { aoEscolher?: () => void }) {
  return (
    <>
      <nav aria-label="Principal" className="flex-1">
        <Suspense fallback={<ItensSemMarcacao aoEscolher={aoEscolher} />}>
          <ItensNavegacao aoEscolher={aoEscolher} />
        </Suspense>
      </nav>
      <div className="pe-menu flex items-center justify-between gap-3 border-t-2 border-linha pt-4">
        <BotaoTema />
        {exemplo && (
          <Link
            href="#aviso-dados"
            onClick={aoEscolher}
            aria-label="Dados de exemplo"
            className="relative flex items-center gap-1.5 text-[13px] text-mudo underline"
          >
            <span className="so-recolhido">
              <Icone>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6M12 7.5v.5" />
              </Icone>
            </span>
            <span className="rotulo-menu">Dados de exemplo</span>
          </Link>
        )}
      </div>
    </>
  );
}

/**
 * Menu do site.
 * - 900px ou mais: coluna fixa à esquerda, 240px, parada enquanto o conteúdo rola.
 *   Pode ser recolhida para 72px (só ícones; o nome vira tooltip). A escolha fica no
 *   localStorage e é aplicada antes da pintura pelo SCRIPT_INICIAL (preferencias.ts).
 * - Abaixo: barra no topo com logo e botão que abre o menu como gaveta (<dialog> modal:
 *   prende o foco, fecha com Esc, ao tocar fora, no X ou ao escolher um item).
 */
function BotaoRecolher() {
  const recolhido = useMenuRecolhido();
  return (
    <button
      type="button"
      onClick={() => definirRecolhido(!recolhido)}
      aria-label={recolhido ? "Expandir menu" : "Recolher menu"}
      aria-expanded={!recolhido}
      aria-controls="menu-lateral"
      title={recolhido ? "Expandir menu" : "Recolher menu"}
      className="flex size-10 shrink-0 cursor-pointer items-center justify-center border-2 border-linha bg-cartao hover:bg-realce hover:text-sobre-realce"
    >
      {/* painel lateral */}
      <Icone>
        <rect x="3" y="4" width="18" height="16" />
        <path d="M9 4v16" />
      </Icone>
    </button>
  );
}

export function MenuLateral({ exemplo }: Props) {
  const gaveta = useRef<HTMLDialogElement>(null);

  const abrir = () => gaveta.current?.showModal();
  const fechar = () => gaveta.current?.close();

  // Se a tela crescer para desktop com a gaveta aberta, fecha (senão a página fica inerte).
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const aoMudar = () => {
      if (mq.matches) gaveta.current?.close();
    };
    mq.addEventListener("change", aoMudar);
    return () => mq.removeEventListener("change", aoMudar);
  }, []);

  return (
    <>
      {/* Desktop */}
      <aside
        id="menu-lateral"
        className="menu-lateral sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 self-start overflow-y-auto border-r-2 border-linha bg-fundo px-4 py-5 min-[900px]:flex"
      >
        <div className="topo-menu flex items-center justify-between gap-2">
          <Logo altura={40} className="so-expandido px-1" />
          <Link href="/" className="so-recolhido" aria-label="Bullio">
            <Image src="/marca/bullio-icone.svg" alt="Bullio" width={40} height={40} unoptimized />
          </Link>
          <BotaoRecolher />
        </div>
        <Conteudo exemplo={exemplo} />
      </aside>

      {/* Celular e tablet */}
      <header className="sticky top-0 z-20 border-b-2 border-linha bg-fundo min-[900px]:hidden">
        <div className="miolo flex items-center justify-between gap-4 py-2">
          <Logo altura={32} />
          <button
            type="button"
            onClick={abrir}
            aria-label="Abrir menu"
            aria-haspopup="dialog"
            className="flex size-11 cursor-pointer items-center justify-center border-2 border-linha bg-cartao"
          >
            <Icone tamanho={22}>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </Icone>
          </button>
        </div>
      </header>

      {/* Clique no fundo escurecido acerta o próprio <dialog>, não o painel de dentro. */}
      <dialog
        ref={gaveta}
        aria-label="Menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) fechar();
        }}
        className="m-0 h-dvh max-h-none w-[min(300px,85vw)] max-w-none border-0 border-r-2 border-linha bg-fundo p-0 text-tinta backdrop:bg-black/55 min-[900px]:hidden"
      >
        <div className="flex h-full flex-col gap-6 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <Logo altura={32} className="px-1" aoClicar={fechar} />
            <button
              type="button"
              onClick={fechar}
              aria-label="Fechar menu"
              className="flex size-11 cursor-pointer items-center justify-center border-2 border-linha bg-cartao"
            >
              <Icone tamanho={22}>
                <path d="M6 6l12 12M18 6L6 18" />
              </Icone>
            </button>
          </div>
          <Conteudo exemplo={exemplo} aoEscolher={fechar} />
        </div>
      </dialog>
    </>
  );
}
