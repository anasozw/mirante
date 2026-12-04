import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/ui";
import { Comparador } from "@/components/teto/Comparador";

export const metadata: Metadata = { title: "Comparar" };

export default function Comparar() {
  return (
    <section className="faixa bg-realce text-sobre-realce">
      <div className="miolo">
        {/* Lê ?a= da URL: precisa de <Suspense> com Cache Components. */}
        <Suspense fallback={<Cabecalho titulo="Compare até 4 ações" />}>
          <Comparador />
        </Suspense>
      </div>
    </section>
  );
}
