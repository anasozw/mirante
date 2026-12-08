import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaCripto } from "@/components/cripto-moeda/PaginaCripto";
import { idDaUrl } from "@/components/cripto-moeda/calculos";

export async function generateMetadata({ params }: PageProps<"/cripto/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: idDaUrl(id) };
}

async function Conteudo({ params }: { params: PageProps<"/cripto/[id]">["params"] }) {
  const { id } = await params;
  return <PaginaCripto id={idDaUrl(id)} />;
}

export default function Cripto({ params }: PageProps<"/cripto/[id]">) {
  return (
    <section className="faixa">
      <div className="miolo">
        <Suspense fallback={<p className="text-mudo">Carregando…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </div>
    </section>
  );
}
