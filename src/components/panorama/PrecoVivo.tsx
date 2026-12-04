import type { Direcao } from "@/hooks/useCotacoes";
import { num } from "@/lib/formato";

type Props = {
  preco: number | null | undefined;
  casas?: number;
  direcao: Direcao;
  /** Muda a cada mudança de preço (`CotacaoViva.marca`): reinicia o pisca. */
  marca: number;
  /** Texto antes do número (ex.: "US$ "). */
  prefixo?: string;
  className?: string;
};

/**
 * Preço que pisca verde ao subir e vermelho ao cair (classes `pisca-sobe`/`pisca-cai`).
 * Com `prefers-reduced-motion`, o `globals.css` desliga a animação e o preço só troca.
 */
export function PrecoVivo({ preco, casas = 2, direcao, marca, prefixo = "", className = "" }: Props) {
  const pisca = direcao === "sobe" ? "pisca-sobe" : direcao === "cai" ? "pisca-cai" : "";
  return (
    <span
      // key nova = elemento novo = animação recomeça, mesmo se subir duas vezes seguidas.
      key={marca}
      className={`num inline-block px-1 -mx-1 ${pisca} ${className}`}
    >
      {prefixo}
      {num(preco, casas)}
    </span>
  );
}
