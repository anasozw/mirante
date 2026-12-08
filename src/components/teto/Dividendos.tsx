import { Barra, Tabela, type Coluna } from "@/components/ui";
import { brl, dataBr } from "@/lib/formato";
import type { Dividendo } from "@/types";

const TIPO: Record<string, string> = { dividendo: "Dividendo", jcp: "JCP" };

const COLUNAS: Coluna<Dividendo>[] = [
  { chave: "data", titulo: "Data com", celula: (d) => <span className="num">{dataBr(d.data_com)}</span> },
  { chave: "tipo", titulo: "Tipo", alinhar: "esquerda", celula: (d) => TIPO[d.tipo] ?? d.tipo },
  { chave: "valor", titulo: "Valor por ação", celula: (d) => <span className="num">{brl(d.valor, 4)}</span> },
];

/** Total por ano (barras) e a lista de proventos dos últimos 5 anos. */
export function Dividendos({ lista }: { lista: readonly Dividendo[] }) {
  if (lista.length === 0) {
    return <div className="p-5 text-mudo">Sem proventos nos últimos 5 anos.</div>;
  }
  const porAno = new Map<string, number>();
  for (const d of lista) {
    const ano = d.data_com.slice(0, 4);
    porAno.set(ano, (porAno.get(ano) ?? 0) + d.valor);
  }
  const anos = [...porAno.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const maior = Math.max(...anos.map(([, v]) => v));

  return (
    <>
      <ul className="m-0 grid list-none gap-2 border-b-2 border-linha p-3">
        {anos.map(([ano, total]) => (
          <li key={ano} className="grid grid-cols-[3.5rem_minmax(0,1fr)_6.5rem] items-center gap-3">
            <span className="num font-semibold">{ano}</span>
            <Barra valor={maior > 0 ? (total / maior) * 100 : 0} rotulo={`Proventos em ${ano}`} />
            <span className="num text-right">{brl(total)}</span>
          </li>
        ))}
      </ul>
      <div className="max-h-[360px] overflow-y-auto">
        <Tabela
          colunas={COLUNAS}
          linhas={lista}
          chaveLinha={(d) => `${d.data_com}-${d.tipo}`}
          legenda="Proventos dos últimos 5 anos"
        />
      </div>
    </>
  );
}
