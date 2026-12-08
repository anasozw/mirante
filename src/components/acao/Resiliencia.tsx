import { Barra, Bloco, Medidor } from "@/components/ui";
import { num } from "@/lib/formato";
import { faixaResiliencia, notaResiliencia, partesDaTela } from "@/lib/resiliencia";
import type { Fundamentos } from "@/types";

/** Bloco "Resiliência a crises": nota no medidor e as partes em barras. */
export function Resiliencia({ fundamentos, ticker }: { fundamentos: Fundamentos | null; ticker: string }) {
  const partes = fundamentos ? partesDaTela(fundamentos) : [];
  const nota = fundamentos?.resiliencia ?? notaResiliencia(partes);

  return (
    <Bloco titulo="Resiliência a crises" nivel="h2" extra="0 a 100">
      <div className="grid gap-6 p-4 min-[760px]:grid-cols-[minmax(0,240px)_minmax(0,1fr)] min-[760px]:items-start">
        <div className="mx-auto w-full max-w-[240px]">
          <Medidor
            valor={nota}
            rotulo={faixaResiliencia(nota)}
            titulo={`Resiliência a crises de ${ticker}`}
            pontas={["Frágil", "Resistente"]}
          />
          <p className="mt-3 mb-0 text-[13px] leading-snug text-mudo">
            Mede se a empresa aguenta um período ruim: dívida, juros, caixa de curto prazo, constância do lucro e
            se o dividendo resistiu ao pior ano.
          </p>
        </div>

        {partes.length === 0 ? (
          <p className="m-0 text-mudo">Ainda não há dados para calcular a nota desta ação.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {partes.map((p) => {
              const cinza = p.nota === null;
              return (
                <li key={p.chave} className={cinza ? "text-mudo" : undefined}>
                  <div className="mb-1 flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{p.nome}</span>
                    <b className="num">{cinza ? "–" : num(p.nota, 0)}</b>
                  </div>
                  {cinza ? (
                    <div className="h-[10px] bg-trilho" aria-hidden="true" />
                  ) : (
                    <Barra valor={p.nota ?? 0} rotulo={`${p.nome}: ${num(p.nota, 0)} de 100`} />
                  )}
                  <p className="mt-1 mb-0 text-[13px] leading-snug text-mudo">{p.frase}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Bloco>
  );
}
