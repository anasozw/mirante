import type { Metadata } from "next";
import { PainelNoticias } from "@/components/noticias";
import { AoVivo, AvisoExemplo, Cabecalho } from "@/components/ui";
import { usarExemplo } from "@/dados-exemplo";

export const metadata: Metadata = { title: "Notícias" };

export default function Noticias() {
  const exemplo = usarExemplo();
  return (
    <section className="faixa">
      <div className="miolo">
        <Cabecalho titulo="Notícias que movem o mercado">
          <span className="flex flex-wrap items-center gap-2">
            <AoVivo>Últimas 24 h{exemplo ? "" : " · ao vivo"}</AoVivo>
            {exemplo && <AvisoExemplo texto="Manchetes de exemplo" />}
          </span>
        </Cabecalho>
        <PainelNoticias />
      </div>
    </section>
  );
}
