"use client";

import { Bloco } from "@/components/ui";
import { dataBr } from "@/lib/formato";
import type { Dividendo } from "@/types";
import type { Base, Estado } from "./dados";
import { LinhaProvento } from "./partes";

type Props = {
  ate: string;
  lista: readonly Dividendo[];
  estado: Estado;
  base: Base | null;
  favoritas: ReadonlySet<string>;
  vazio: string;
};

/** Proventos com data com de hoje até 30 dias, com valor por ação e DY desse pagamento. */
export function Proximos({ ate, lista, estado, base, favoritas, vazio }: Props) {
  return (
    <Bloco
      nivel="h2"
      titulo="Próximos 30 dias"
      extra={
        <>
          até <span className="num">{dataBr(ate)}</span>
        </>
      }
      className="min-w-0"
    >
      <div className="px-3 py-1">
        {estado === "carregando" && <p className="my-2 text-mudo">Carregando…</p>}
        {estado === "erro" && <p className="my-2">Não foi possível carregar agora.</p>}
        {estado === "pronto" && lista.length === 0 && <p className="my-2 text-mudo">{vazio}</p>}
        {lista.length > 0 && (
          <ul className="m-0 list-none p-0">
            {lista.map((p) => (
              <LinhaProvento
                key={`${p.data_com}-${p.ativo_id}-${p.tipo}`}
                provento={p}
                base={base}
                favorita={favoritas.has(p.ativo_id)}
                comData
              />
            ))}
          </ul>
        )}
        <p className="my-2 text-[12px] text-mudo">DY desse pagamento = valor por ação ÷ cotação atual.</p>
      </div>
    </Bloco>
  );
}
