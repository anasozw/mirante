import { Suspense } from "react";
import { EmConstrucao } from "@/components/ui";

async function Conteudo({ params }: { params: PageProps<"/acao/[ticker]">["params"] }) {
  const { ticker } = await params;
  return <EmConstrucao titulo={decodeURIComponent(ticker).toUpperCase()} tarefa="05 (Ação)" />;
}

export default function Acao({ params }: PageProps<"/acao/[ticker]">) {
  return (
    <Suspense fallback={<EmConstrucao titulo="Ação" tarefa="05 (Ação)" />}>
      <Conteudo params={params} />
    </Suspense>
  );
}
