"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, type ReactNode } from "react";
import { Chip, LogoAtivo, Tabela, type Coluna, type Ordenacao } from "@/components/ui";
import { brl, compacto, num, pct } from "@/lib/formato";
import type { Ativo, Cotacao } from "@/types";
import type { LinhaAcao } from "./calculos";
import { salvarColunas, useColunasSalvas } from "./colunasSalvas";
import type { Pisca } from "./dados";
import { NovaAcao } from "./NovaAcao";
import {
  COLUNAS_OPCIONAIS,
  FILTROS_VAZIOS,
  alternarColuna,
  filtrosAtivos,
  numeroDoCampo,
  passaFiltros,
  type ChaveColuna,
  type Filtros,
} from "./opcoesTabela";
import { MargemComBarra, PrecoPiscante, SeloStatus } from "./partes";
import { combina, ordenarPor } from "./util";

type Props = {
  linhas: readonly LinhaAcao[];
  piscas: ReadonlyMap<string, Pisca>;
  exemplo: boolean;
  aoCriar: (ativo: Ativo, cotacao: Cotacao | null) => void;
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
  pl: (l) => l.pl,
  roe: (l) => l.roe,
  payout: (l) => l.payout,
  liquidez: (l) => l.liquidez2m,
  resiliencia: (l) => l.resiliencia,
};

const numero = (texto: string) => <span className="num">{texto}</span>;

/** Célula de cada coluna que liga e desliga. */
function celulas(piscas: ReadonlyMap<string, Pisca>): Record<ChaveColuna, (l: LinhaAcao) => ReactNode> {
  return {
    teto: (l) =>
      l.semFundamentos ? <span className="text-[13px] whitespace-nowrap text-mudo">fundamentos em breve</span> : numero(brl(l.tetoMedio)),
    cotacao: (l) => <PrecoPiscante valor={l.cotacao} pisca={piscas.get(l.ticker)} />,
    margem: (l) => <MargemComBarra margem={l.margem} />,
    status: (l) => <SeloStatus margem={l.margem} texto={l.status} />,
    bazin: (l) => numero(brl(l.bazin6)),
    graham: (l) => numero(brl(l.graham)),
    dy: (l) => numero(pct(l.dy === null || l.dy === 0 ? null : l.dy * 100, 1, { sinal: false })),
    pvp: (l) => numero(num(l.pvp)),
    pl: (l) => numero(num(l.pl, 1)),
    roe: (l) => numero(pct(l.roe, 1, { sinal: false })),
    payout: (l) => numero(pct(l.payout, 0, { sinal: false })),
    liquidez: (l) => numero(l.liquidez2m === null ? brl(null) : `R$ ${compacto(l.liquidez2m)}`),
    resiliencia: (l) => numero(num(l.resiliencia, 0)),
  };
}

/** Tabela de todas as ações: busca, colunas que ligam e desligam, filtros e "Nova ação". */
export function TabelaTeto({ linhas, piscas, exemplo, aoCriar }: Props) {
  const router = useRouter();
  const id = useId();
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VAZIOS);
  const [painel, setPainel] = useState<"filtros" | "colunas" | null>(null);
  const [ordem, setOrdem] = useState<Ordenacao>({ chave: "margem", direcao: "desc" });
  const ligadas = useColunasSalvas();

  const visiveis = useMemo(() => {
    const filtradas = linhas.filter((l) => combina(busca, l.ticker, l.nome) && passaFiltros(l, filtros));
    return ordenarPor(filtradas, VALOR[ordem.chave] ?? VALOR.margem, ordem.direcao);
  }, [linhas, busca, filtros, ordem]);

  function ordenar(chave: string) {
    setOrdem((o) =>
      o.chave === chave
        ? { chave, direcao: o.direcao === "asc" ? "desc" : "asc" }
        : { chave, direcao: chave === "acao" ? "asc" : "desc" },
    );
  }

  const celula = celulas(piscas);
  const colunas: Coluna<LinhaAcao>[] = [
    {
      chave: "acao",
      titulo: "Ação",
      ordenavel: true,
      celula: (l) => (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <LogoAtivo ativo={{ id: l.ticker, nome: l.nome, logo_url: l.logo_url }} tamanho={24} />
          <Link href={`/acao/${l.ticker}`} onClick={(e) => e.stopPropagation()} className="no-underline hover:underline">
            {l.ticker}
          </Link>
          <span className="text-[13px] font-normal text-mudo max-sm:hidden">{l.nome}</span>
        </span>
      ),
    },
    ...COLUNAS_OPCIONAIS.filter((c) => ligadas.includes(c.chave)).map(
      (c): Coluna<LinhaAcao> => ({
        chave: c.chave,
        titulo: c.rotulo,
        ordenavel: c.chave !== "status",
        alinhar: c.chave === "status" ? "esquerda" : undefined,
        celula: celula[c.chave],
      }),
    ),
  ];

  const nFiltros = filtrosAtivos(filtros);
  const alternarPainel = (p: "filtros" | "colunas") => setPainel((atual) => (atual === p ? null : p));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <h2 className="m-0">
          {visiveis.length === linhas.length ? "Todas as ações" : `${visiveis.length} de ${linhas.length} ações`}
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
            className="min-h-11 w-full rounded-none border-2 border-linha bg-cartao px-3 text-base text-tinta sm:w-[240px]"
          />
          <Chip
            ativo={painel === "filtros"}
            aria-expanded={painel === "filtros"}
            aria-controls={`${id}-filtros`}
            onClick={() => alternarPainel("filtros")}
          >
            Filtros{nFiltros > 0 && ` · ${nFiltros}`}
          </Chip>
          <Chip
            ativo={painel === "colunas"}
            aria-expanded={painel === "colunas"}
            aria-controls={`${id}-colunas`}
            onClick={() => alternarPainel("colunas")}
          >
            Colunas
          </Chip>
          <NovaAcao exemplo={exemplo} aoCriar={aoCriar} />
        </div>
      </div>

      {painel === "filtros" && <PainelFiltros id={`${id}-filtros`} filtros={filtros} aoMudar={setFiltros} />}
      {painel === "colunas" && (
        <fieldset id={`${id}-colunas`} className="m-0 mb-3 border-2 border-linha p-3">
          <legend className="px-1 font-semibold">Colunas visíveis</legend>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 lg:grid-cols-5">
            {COLUNAS_OPCIONAIS.map((c) => (
              <label key={c.chave} className="flex min-h-9 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={ligadas.includes(c.chave)}
                  onChange={() => salvarColunas(alternarColuna(ligadas, c.chave))}
                  className="size-4 accent-dourado"
                />
                {c.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
      )}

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
        Margem = (teto − cotação) ÷ teto. P/L = cotação ÷ LPA. Resiliência a crises: nota 0–100 (veja na página da
        ação). Toque numa linha para abrir a ação.
      </p>
    </div>
  );
}

function PainelFiltros({ id, filtros, aoMudar }: { id: string; filtros: Filtros; aoMudar: (f: Filtros) => void }) {
  // texto do campo separado do número: deixa digitar "6," sem o campo pular
  const [dy, setDy] = useState(filtros.dyMin === null ? "" : String(filtros.dyMin));
  const [res, setRes] = useState(filtros.resilienciaMin === null ? "" : String(filtros.resilienciaMin));
  const campo = "min-h-11 w-24 rounded-none border-2 border-linha bg-cartao px-3 text-base text-tinta";
  return (
    <fieldset id={id} className="m-0 mb-3 border-2 border-linha p-3">
      <legend className="px-1 font-semibold">Filtros</legend>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <Chip ativo={filtros.soMargem} onClick={() => aoMudar({ ...filtros, soMargem: !filtros.soMargem })}>
          Só com margem positiva
        </Chip>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          DY mínimo (%)
          <input
            inputMode="decimal"
            value={dy}
            placeholder="ex.: 6"
            onChange={(e) => {
              setDy(e.target.value);
              aoMudar({ ...filtros, dyMin: numeroDoCampo(e.target.value, 0, 100) });
            }}
            className={campo}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Resiliência mínima (0–100)
          <input
            inputMode="numeric"
            value={res}
            placeholder="ex.: 60"
            onChange={(e) => {
              setRes(e.target.value);
              aoMudar({ ...filtros, resilienciaMin: numeroDoCampo(e.target.value, 0, 100) });
            }}
            className={campo}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setDy("");
            setRes("");
            aoMudar(FILTROS_VAZIOS);
          }}
          className="min-h-11 cursor-pointer px-2 font-semibold underline"
        >
          Limpar filtros
        </button>
      </div>
    </fieldset>
  );
}
