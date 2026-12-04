import type { Metadata } from "next";
import { EmConstrucao } from "@/components/ui";

export const metadata: Metadata = { title: "Comparar" };

export default function Comparar() {
  return <EmConstrucao titulo="Compare até 4 ações" tarefa="05 (Comparar)" />;
}
