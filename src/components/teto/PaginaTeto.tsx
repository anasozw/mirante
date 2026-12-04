"use client";

import { AvisoExemplo, Bloco, Cabecalho } from "@/components/ui";
import { useAcoes } from "./dados";
import { Simulador } from "./Simulador";
import { TabelaTeto } from "./TabelaTeto";

/** Conteúdo de /teto: simulador e tabela de todas as ações. */
export function PaginaTeto() {
  const { linhas, estado, exemplo, piscas } = useAcoes();
  return (
    <>
      <Cabecalho titulo="Preço-teto das ações">
        {exemplo ? <AvisoExemplo texto="Dados de exemplo · não é recomendação" /> : <span className="text-[13px] text-mudo">Não é recomendação</span>}
      </Cabecalho>
      <Situacao estado={estado} vazia={linhas.length === 0} />
      {linhas.length > 0 && (
        <>
          <Simulador linhas={linhas} />
          <TabelaTeto linhas={linhas} piscas={piscas} />
        </>
      )}
    </>
  );
}

/** Mensagem de carregando / erro / sem ações. */
export function Situacao({ estado, vazia }: { estado: "carregando" | "pronto" | "erro"; vazia: boolean }) {
  if (estado === "carregando") return <Bloco className="p-5 text-mudo">Carregando as ações…</Bloco>;
  if (estado === "erro") return <Bloco className="p-5">Não foi possível carregar os dados agora. Tente recarregar a página.</Bloco>;
  if (vazia) return <Bloco className="p-5 text-mudo">Nenhuma ação cadastrada.</Bloco>;
  return null;
}
