import { Barra, Bloco } from "@/components/ui";
import { num, pct } from "@/lib/formato";
import type { Indicador } from "@/types/banco";

type Props = {
  medoGanancia: Indicador | undefined;
  dominanciaBtc: Indicador | undefined;
};

/** Faixas do índice de medo e ganância (0–100), como no protótipo. Exportado para teste. */
export function rotuloMedoGanancia(valor: number): string {
  if (valor < 25) return "Medo extremo";
  if (valor < 45) return "Medo";
  if (valor < 55) return "Neutro";
  if (valor < 75) return "Ganância";
  return "Ganância extrema";
}

/** Cartão do índice de medo e ganância, com barra, e a dominância do Bitcoin. */
export function MedoGanancia({ medoGanancia, dominanciaBtc }: Props) {
  const valor = medoGanancia?.valor;
  const rotulo = valor === undefined ? "Sem dado" : rotuloMedoGanancia(valor);
  return (
    <Bloco className="flex flex-col">
      <div className="flex flex-col gap-2 p-4">
        <h2 className="m-0 text-base font-extrabold">Índice de medo e ganância</h2>
        <div className="flex items-baseline gap-3">
          <span className="num text-[52px] leading-none font-extrabold">{num(valor, 0)}</span>
          <span className="text-lg font-semibold">{rotulo}</span>
        </div>
        <Barra valor={valor ?? 0} rotulo={`Medo e ganância: ${num(valor, 0)} de 100, ${rotulo}`} altura={12} />
        <div className="flex justify-between text-[13px] text-mudo">
          <span>0 · Medo extremo</span>
          <span>Ganância extrema · 100</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t-2 border-linha p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="m-0 text-base font-extrabold">Dominância do Bitcoin</h2>
          <span className="num text-2xl font-extrabold">{pct(dominanciaBtc?.valor, 1, { sinal: false })}</span>
        </div>
        <Barra
          valor={dominanciaBtc?.valor ?? 0}
          rotulo={`Dominância do Bitcoin: ${pct(dominanciaBtc?.valor, 1, { sinal: false })} do valor de mercado das criptos`}
          altura={8}
        />
        <p className="m-0 text-[13px] text-mudo">Parte do valor de mercado de todas as criptos que é Bitcoin.</p>
      </div>
    </Bloco>
  );
}
