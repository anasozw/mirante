"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Ícones de traço simples (24×24, cor do texto). */
export const ICONES: Record<string, ReactNode> = {
  // linha de gráfico
  "/": <polyline points="3 17 9 11 13 15 21 7" />,
  // duas moedas
  "/cripto": (
    <>
      <circle cx="9" cy="9" r="6" />
      <path d="M15.5 9.5a6 6 0 1 1-6 6" />
    </>
  ),
  // teto com seta subindo até ele
  "/teto": (
    <>
      <path d="M4 4h16" />
      <path d="M12 20V9" />
      <path d="m8 13 4-4 4 4" />
    </>
  ),
  // colunas lado a lado
  "/comparar": (
    <>
      <path d="M6 20V11" />
      <path d="M12 20V5" />
      <path d="M18 20v-6" />
    </>
  ),
  // jornal
  "/noticias": (
    <>
      <rect x="4" y="4" width="16" height="16" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  // folha de calendário
  "/calendario": (
    <>
      <rect x="4" y="5" width="16" height="15" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </>
  ),
};

export const ABAS = [
  { href: "/", rotulo: "Panorama" },
  { href: "/cripto", rotulo: "Cripto" },
  { href: "/teto", rotulo: "Preço-teto" },
  { href: "/comparar", rotulo: "Comparar" },
  { href: "/noticias", rotulo: "Notícias" },
  { href: "/calendario", rotulo: "Calendário" },
] as const;

/** Aba ativa para um caminho. `/acao/...` conta como Preço-teto. */
export function abaAtiva(caminho: string | null): string | null {
  if (!caminho) return null;
  if (caminho === "/") return "/";
  if (caminho.startsWith("/acao/")) return "/teto";
  const aba = ABAS.find((a) => a.href !== "/" && (caminho === a.href || caminho.startsWith(`${a.href}/`)));
  return aba?.href ?? null;
}

export function Icone({ children, tamanho = 20 }: { children: ReactNode; tamanho?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

type PropsItens = { ativa: string | null; aoEscolher?: () => void };

function Itens({ ativa, aoEscolher }: PropsItens) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {ABAS.map((a) => {
        const atual = a.href === ativa;
        return (
          <li key={a.href}>
            <Link
              href={a.href}
              onClick={aoEscolher}
              aria-current={atual ? "page" : undefined}
              aria-label={a.rotulo}
              className={`item-menu relative flex min-h-11 items-center gap-3 px-3 py-2 font-semibold whitespace-nowrap no-underline ${
                atual ? "bg-marca text-sobre-marca" : "text-tinta hover:bg-realce hover:text-sobre-realce"
              }`}
            >
              <Icone>{ICONES[a.href]}</Icone>
              {/* No menu recolhido, o rótulo vira tooltip (globals.css). */}
              <span className="rotulo-menu">{a.rotulo}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Itens do menu com a página atual marcada. Fica dentro de <Suspense> (usa a URL). */
export function ItensNavegacao({ aoEscolher }: { aoEscolher?: () => void }) {
  return <Itens ativa={abaAtiva(usePathname())} aoEscolher={aoEscolher} />;
}

/** Mesmos itens sem marcação, para o fallback do <Suspense>. */
export function ItensSemMarcacao({ aoEscolher }: { aoEscolher?: () => void }) {
  return <Itens ativa={null} aoEscolher={aoEscolher} />;
}
