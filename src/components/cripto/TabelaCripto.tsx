"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LogoAtivo, Tabela, Variacao, type Coluna, type Ordenacao } from "@/components/ui";
import { PrecoVivo } from "@/components/panorama/PrecoVivo";
import type { CotacaoViva } from "@/hooks/useCotacoes";
import { compacto, num } from "@/lib/formato";
import { ordenarLista, type ChaveLista } from "./calculos";

/** Lista das criptos (a outra vista das bolhas): rank, preço (US$), 1h, 24h, 7d, 30d, valor de mercado. Ordenável. */
export function TabelaCripto({ itens }: { itens: readonly CotacaoViva[] }) {
  const router = useRouter();
  const [ordenacao, setOrdenacao] = useState<Ordenacao>({ chave: "rank", direcao: "asc" });
  const linhas = useMemo(
    () => ordenarLista(itens, ordenacao.chave as ChaveLista, ordenacao.direcao),
    [itens, ordenacao],
  );

  const aoOrdenar = (chave: string) =>
    setOrdenacao((o) =>
      o.chave === chave
        ? { chave, direcao: o.direcao === "asc" ? "desc" : "asc" }
        : { chave, direcao: chave === "rank" || chave === "moeda" ? "asc" : "desc" },
    );

  const variacao = (chave: "var_1h" | "var_dia" | "var_7d" | "var_30d", titulo: string): Coluna<CotacaoViva> => ({
    chave,
    titulo,
    ordenavel: true,
    celula: ({ cotacao }) => <Variacao valor={cotacao?.[chave]} casas={1} seta={false} />,
  });

  const colunas: Coluna<CotacaoViva>[] = [
    {
      chave: "rank",
      titulo: "#",
      ordenavel: true,
      alinhar: "direita",
      celula: ({ ativo }) => <span className="num font-normal text-mudo">{ativo.rank ?? "–"}</span>,
    },
    {
      chave: "moeda",
      titulo: "Moeda",
      ordenavel: true,
      alinhar: "esquerda",
      celula: ({ ativo }) => (
        <span className="flex items-center gap-2 font-semibold whitespace-nowrap">
          <LogoAtivo ativo={ativo} tamanho={22} />
          {ativo.id} <span className="text-[13px] font-normal text-mudo max-sm:sr-only">{ativo.nome}</span>
        </span>
      ),
    },
    {
      chave: "preco",
      titulo: "Preço (US$)",
      ordenavel: true,
      celula: ({ ativo, cotacao, direcao, marca }) => (
        <PrecoVivo preco={cotacao?.preco} casas={ativo.casas} direcao={direcao} marca={marca} />
      ),
    },
    variacao("var_1h", "1h"),
    variacao("var_dia", "24h"),
    variacao("var_7d", "7d"),
    variacao("var_30d", "30d"),
    {
      chave: "valor_mercado",
      titulo: "Valor de mercado",
      ordenavel: true,
      celula: ({ cotacao }) => (
        <span className="num whitespace-nowrap">
          {cotacao?.valor_mercado != null ? `US$ ${compacto(cotacao.valor_mercado, 1)}` : num(null)}
        </span>
      ),
    },
  ];

  return (
    <Tabela
      colunas={colunas}
      linhas={linhas}
      chaveLinha={(l) => l.ativo.id}
      ordenacao={ordenacao}
      aoOrdenar={aoOrdenar}
      aoClicarLinha={(l) => router.push(`/cripto/${encodeURIComponent(l.ativo.id)}`)}
      legenda="Criptomoedas: preço, variação e valor de mercado"
      vazio="Nenhuma cripto para mostrar."
      className="border-2 border-linha text-[15px]"
    />
  );
}
