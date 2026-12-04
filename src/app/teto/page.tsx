import type { Metadata } from "next";
import { EmConstrucao } from "@/components/ui";

export const metadata: Metadata = { title: "Preço-teto" };

export default function Teto() {
  return <EmConstrucao titulo="Preço-teto das ações" tarefa="05 (Preço-teto)" />;
}
