"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const ABAS = [
  { href: "/", rotulo: "Panorama" },
  { href: "/cripto", rotulo: "Cripto" },
  { href: "/teto", rotulo: "Preço-teto" },
  { href: "/comparar", rotulo: "Comparar" },
  { href: "/noticias", rotulo: "Notícias" },
] as const;

/** Aba ativa para um caminho. `/acao/...` conta como Preço-teto. */
export function abaAtiva(caminho: string | null): string | null {
  if (!caminho) return null;
  if (caminho === "/") return "/";
  if (caminho.startsWith("/acao/")) return "/teto";
  const aba = ABAS.find((a) => a.href !== "/" && (caminho === a.href || caminho.startsWith(`${a.href}/`)));
  return aba?.href ?? null;
}

function Abas({ ativa }: { ativa: string | null }) {
  return (
    <div className="flex gap-0.5 overflow-x-auto">
      {ABAS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.href === ativa ? "page" : undefined}
          className={`px-3 py-2.5 font-semibold whitespace-nowrap no-underline ${
            a.href === ativa ? "bg-marca text-sobre-marca" : "text-inherit"
          }`}
        >
          {a.rotulo}
        </Link>
      ))}
    </div>
  );
}

/** Abas com a página atual marcada. Fica dentro de <Suspense> no layout. */
export function AbasNavegacao() {
  return <Abas ativa={abaAtiva(usePathname())} />;
}

/** Mesmas abas sem marcação, para o fallback do <Suspense>. */
export function AbasSemMarcacao() {
  return <Abas ativa={null} />;
}
