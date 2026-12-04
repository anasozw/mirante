import type { Metadata } from "next";
import { PaginaTeto } from "@/components/teto/PaginaTeto";

export const metadata: Metadata = { title: "Preço-teto" };

export default function Teto() {
  return (
    <section className="faixa">
      <div className="miolo">
        <PaginaTeto />
      </div>
    </section>
  );
}
