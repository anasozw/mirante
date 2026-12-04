"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { Chip, Tabela, type Coluna, type Ordenacao } from "@/components/ui";
import { brl, num, pct } from "@/lib/formato";
import type { LinhaAcao } from "./calculos";
import type { Pisca } from "./dados";
import { MargemComBarra, PrecoPiscante, SeloStatus } from "./partes";
import { combina, ordenarPor } from "./util";

type Props = {
  linhas: readonly LinhaAcao[];
  piscas: ReadonlyMap<string, Pisca>;
};

const VALOR: Record<string, (l: LinhaAcao) => number | string | null> = {
  acao: (l) => l.ticker,
  teto: (l) => l.tetoMedio,
  cotacao: (l) => l.cotacao,
  margem: (l) => l.margem,
  bazin: (l) => l.bazin6,
  graham: (l) => l.graham,
  dy: (l) => l.dy,
  pvp: (l) => l.pvp,
};

/** Tabela de todas as ações: busca, ordenação no cabeçalho e filtro "só com margem positiva". */
export function TabelaTeto({ linhas, piscas }: Props) {
  const router = useRouter();
  const id = useId();
  const [busca, setBusca] = useState("");
  const [soMargem, setSoMargem] = useState(false);
  const [ordem, setOrdem] = useState<Ordenacao>({ chave: "margem", direcao: "desc" });

  const visiveis = useMemo(() => {
    const filtradas = linhas.filter(
      (l) => combina(busca, l.ticker, l.nome) && (!soMargem || (l.margem !== null && l.margem > 0)),
    );
    return ordenarPor(filtradas, VALOR[ordem.chave] ?? VALOR.margem, ordem.direcao);
  }, [linhas, busca, soMargem, ordem]);

  const comMargem = linhas.filter((l) => l.margem !== null && l.margem > 0).length;

  function ordenar(chave: string) {
    setOrdem((o) =>
      o.chave === chave
        ? { chave, direcao: o.direcao === "asc" ? "desc" : "asc" }
        : { chave, direcao: chave === "acao" ? "asc" : "desc" },
    );
  }

  const colunas: Coluna<LinhaAcao>[] = [
    {
      chave: "acao",
      titulo: "Ação",
      ordenavel: true,
      celula: (l) => (
        <span className="whitespace-nowrap">
          <Link href={`/acao/${l.ticker}`} onClick={(e) => e.stopPropagation()} className="no-underline hover:underline">
            {l.ticker}
          </Link>{" "}
          <span className="text-[13px] font-normal text-mudo max-sm:hidden">{l.nome}</span>
        </span>
      ),
    },
    { chave: "teto", titulo: "Teto (média)", ordenavel: true, celula: (l) => <span className="num">{brl(l.tetoMedio)}</span> },
    {
      chave: "cotacao",
      titulo: "Cotação",
      ordenavel: true,
      celula: (l) => <PrecoPiscante valor={l.cotacao} pisca={piscas.get(l.ticker)} />,
    },
    { chave: "margem", titulo: "Margem", ordenavel: true, celula: (l) => <MargemComBarra margem={l.margem} /> },
    {
      chave: "status",
      titulo: "Status",
      alinhar: "esquerda",
      celula: (l) => <SeloStatus margem={l.margem} texto={l.status} />,
    },
    { chave: "bazin", titulo: "Bazin 6%", ordenavel: true, celula: (l) => <span className="num">{brl(l.bazin6)}</span> },
    { chave: "graham", titulo: "Graham", ordenavel: true, celula: (l) => <span className="num">{brl(l.graham)}</span> },
    {
      chave: "dy",
      titulo: "DY",
      ordenavel: true,
      celula: (l) => <span className="num">{pct(l.dy === null || l.dy === 0 ? null : l.dy * 100, 1, { sinal: false })}</span>,
    },
    { chave: "pvp", titulo: "P/VP", ordenavel: true, celula: (l) => <span className="num">{num(l.pvp)}</span> },
  ];

  return (
    <div>
      <div className="mb-[18px] flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <h2 className="m-0">
          {linhas.length} ações · {comMargem} com margem positiva
        </h2>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <label htmlFor={`${id}-busca`} className="sr-only">
            Buscar ticker ou empresa
          </label>
          <input
            id={`${id}-busca`}
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar ticker ou empresa"
            className="min-h-11 w-full rounded-none border-2 border-linha bg-cartao px-3 text-base text-tinta sm:w-[280px]"
          />
          <Chip ativo={soMargem} onClick={() => setSoMargem((s) => !s)}>
            Só com margem positiva
          </Chip>
        </div>
      </div>

      <div className="border-2 border-linha">
        <Tabela
          colunas={colunas}
          linhas={visiveis}
          chaveLinha={(l) => l.ticker}
          ordenacao={ordem}
          aoOrdenar={ordenar}
          aoClicarLinha={(l) => router.push(`/acao/${l.ticker}`)}
          legenda="Preço-teto de todas as ações"
          vazio="Nenhuma ação encontrada."
        />
      </div>
      <p className="mt-3 text-[13px] text-mudo">
        Teto (média) = média de Bazin a 6% e Graham. Bazin: dividendo 12m ÷ rendimento. Graham: √(22,5 × LPA × VPA).
        Margem = (teto − cotação) ÷ teto. Toque numa linha para abrir a ação.
      </p>
    </div>
  );
}
