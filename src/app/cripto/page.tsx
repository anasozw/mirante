import type { Metadata } from "next";
import { PainelCripto } from "@/components/cripto/PainelCripto";

export const metadata: Metadata = { title: "Cripto" };

export default function Cripto() {
  return (
    <section className="faixa">
      <div className="miolo">
        <PainelCripto />
      </div>
    </section>
  );
}
