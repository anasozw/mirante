import type { Metadata } from "next";
import { EmConstrucao } from "@/components/ui";

export const metadata: Metadata = { title: "Notícias" };

export default function Noticias() {
  return <EmConstrucao titulo="Notícias que movem o mercado" tarefa="06 (Notícias)" />;
}
