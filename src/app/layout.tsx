import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { SCRIPT_INICIAL } from "@/components/ui/preferencias";
import { MenuLateral } from "@/components/ui/MenuLateral";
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
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INICIAL }} />
        {/* Dígitos tabulares da classe .num (globals.css) */}
        <link rel="preload" href="/fonts/bullio-digitos.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body className="min-h-full">
        <div className="flex min-h-dvh flex-col min-[900px]:flex-row">
          <MenuLateral exemplo={exemplo} />

          {/* Área de conteúdo: as páginas e o rodapé ficam aqui, ao lado do menu. */}
          <div className="flex min-w-0 flex-1 flex-col">
            <main className="flex-1">{children}</main>

            <footer id="aviso-dados" className="faixa border-t-2 border-linha text-[13px] text-mudo">
              <div className="miolo">
                {exemplo && (
                  <>Mostrando dados de exemplo: o banco ainda não está configurado, os números não são reais. </>
                )}
                Nada aqui é recomendação de investimento.
              </div>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
