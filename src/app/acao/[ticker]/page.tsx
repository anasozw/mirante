import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/ui";
import { PaginaAcao } from "@/components/acao/PaginaAcao";

export async function generateMetadata({ params }: PageProps<"/acao/[ticker]">): Promise<Metadata> {
  const { ticker } = await params;
  return { title: decodeURIComponent(ticker).toUpperCase() };
}

async function Conteudo({ params }: { params: PageProps<"/acao/[ticker]">["params"] }) {
  const { ticker } = await params;
  return <PaginaAcao ticker={decodeURIComponent(ticker).toUpperCase()} />;
}

export default function Acao({ params }: PageProps<"/acao/[ticker]">) {
  return (
    <section className="faixa">
      <div className="miolo">
        <Suspense fallback={<Cabecalho titulo="Ação" />}>
          <Conteudo params={params} />
        </Suspense>
      </div>
    </section>
  );
}
