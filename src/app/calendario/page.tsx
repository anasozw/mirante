import type { Metadata } from "next";
import { PaginaCalendario } from "@/components/calendario/PaginaCalendario";

export const metadata: Metadata = { title: "Calendário" };

export default function Calendario() {
  return (
    <section className="faixa">
      <div className="miolo">
        <PaginaCalendario />
      </div>
    </section>
  );
}
