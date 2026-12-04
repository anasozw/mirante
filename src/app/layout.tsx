import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { BotaoTema, SCRIPT_TEMA } from "@/components/ui/BotaoTema";
import { AbasNavegacao, AbasSemMarcacao } from "@/components/ui/Navegacao";
import { usarExemplo } from "@/dados-exemplo";
import "./globals.css";

const fonte = Schibsted_Grotesk({
  variable: "--fonte-schibsted",
  subsets: ["latin"],
  weight: ["400", "600", "800"],
});

export const metadata: Metadata = {
  title: { default: "Mirante — mercado", template: "%s · Mirante" },
  description:
    "Cotações ao vivo, panorama cripto, preço-teto de ações (Bazin e Graham), comparador e notícias que movem o mercado.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const exemplo = usarExemplo();
  return (
    <html lang="pt-BR" className={`${fonte.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col">
        <nav className="sticky top-0 z-10 border-b-2 border-linha bg-fundo">
          <div className="miolo flex flex-wrap items-center gap-x-[18px] gap-y-1 px-[max(5vw,16px)] py-2">
            <Link href="/" className="mr-auto flex items-center gap-2 text-xl font-extrabold no-underline">
              <i
                aria-hidden="true"
                className="size-[22px] bg-esmeralda [clip-path:polygon(0_100%,50%_0,100%_100%)]"
              />
              Mirante
            </Link>
            <Suspense fallback={<AbasSemMarcacao />}>
              <AbasNavegacao />
            </Suspense>
            <BotaoTema />
          </div>
        </nav>

        <main className="flex-1">{children}</main>

        <footer className="faixa border-t-2 border-linha text-[13px] text-mudo">
          <div className="miolo">
            {exemplo && <>Mostrando dados de exemplo. </>}
            Nada aqui é recomendação de investimento.
          </div>
        </footer>
      </body>
    </html>
  );
}
