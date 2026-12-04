import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Image from "next/image";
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
  title: { default: "Bullio — mercado", template: "%s · Bullio" },
  applicationName: "Bullio",
  description:
    "Cotações ao vivo, panorama cripto, preço-teto de ações (Bazin e Graham), comparador e notícias que movem o mercado.",
  icons: {
    icon: [
      { url: "/marca/favicon.svg", type: "image/svg+xml" },
      { url: "/marca/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/marca/apple-touch-icon-180.png", sizes: "180x180" }],
  },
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
          <div className="miolo flex flex-wrap items-center gap-x-[18px] gap-y-1 py-2">
            <Link href="/" className="mr-auto flex items-center">
              {/* Uma versão por tema; o CSS (globals.css) mostra só a certa. */}
              <Image
                src="/marca/bullio-logo-fundo-claro.svg"
                alt="Bullio"
                width={149}
                height={40}
                unoptimized
                priority
                className="logo-claro h-8 w-auto min-[600px]:h-10"
              />
              <Image
                src="/marca/bullio-logo-fundo-escuro.svg"
                alt="Bullio"
                width={149}
                height={40}
                unoptimized
                priority
                className="logo-escuro h-8 w-auto min-[600px]:h-10"
              />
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
