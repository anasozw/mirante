import type { ReactNode } from "react";

export type Coluna<T> = {
  chave: string;
  titulo: ReactNode;
  /** Conteúdo da célula. */
  celula: (linha: T) => ReactNode;
  /** Padrão: primeira coluna à esquerda, as outras à direita (números). */
  alinhar?: "esquerda" | "direita";
  /** Se definido, o título vira botão de ordenar. */
  ordenavel?: boolean;
  /** Classe extra da célula (ex.: "pisca-sobe"). */
  classeCelula?: (linha: T) => string;
};

export type Ordenacao = { chave: string; direcao: "asc" | "desc" };

type Props<T> = {
  colunas: readonly Coluna<T>[];
  linhas: readonly T[];
  chaveLinha: (linha: T) => string;
  /** Mensagem quando não há linhas. */
  vazio?: ReactNode;
  /** Ordenação atual (só mostra a seta; quem ordena é você). */
  ordenacao?: Ordenacao;
  aoOrdenar?: (chave: string) => void;
  /** Clique na linha (ex.: abrir a ação). */
  aoClicarLinha?: (linha: T) => void;
  legenda?: string;
  className?: string;
};

/**
 * Tabela em grade do protótipo. Quem passa `aoOrdenar`/`aoClicarLinha`
 * precisa estar num componente "use client".
 */
export function Tabela<T>({
  colunas,
  linhas,
  chaveLinha,
  vazio = "Nada para mostrar.",
  ordenacao,
  aoOrdenar,
  aoClicarLinha,
  legenda,
  className = "",
}: Props<T>) {
  const alinhamento = (c: Coluna<T>, i: number) =>
    (c.alinhar ?? (i === 0 ? "esquerda" : "direita")) === "esquerda" ? "text-left" : "text-right";

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full border-collapse">
        {legenda && <caption className="sr-only">{legenda}</caption>}
        <thead>
          <tr>
            {colunas.map((c, i) => {
              const ativa = ordenacao?.chave === c.chave;
              const seta = ativa ? (ordenacao?.direcao === "asc" ? " ↑" : " ↓") : "";
              return (
                <th
                  key={c.chave}
                  scope="col"
                  aria-sort={ativa ? (ordenacao?.direcao === "asc" ? "ascending" : "descending") : undefined}
                  className={`px-3 py-2 text-[13px] font-semibold whitespace-nowrap text-mudo max-sm:px-2 ${alinhamento(c, i)}`}
                >
                  {c.ordenavel && aoOrdenar ? (
                    <button
                      type="button"
                      onClick={() => aoOrdenar(c.chave)}
                      className="cursor-pointer font-semibold hover:text-tinta"
                    >
                      {c.titulo}
                      {seta}
                    </button>
                  ) : (
                    c.titulo
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {linhas.length === 0 ? (
            <tr>
              <td colSpan={colunas.length} className="border-t border-linha-fina px-3 py-2 text-mudo">
                {vazio}
              </td>
            </tr>
          ) : (
            linhas.map((l) => (
              <tr
                key={chaveLinha(l)}
                onClick={aoClicarLinha ? () => aoClicarLinha(l) : undefined}
                className={aoClicarLinha ? "cursor-pointer hover:bg-suave" : undefined}
              >
                {colunas.map((c, i) => (
                  <td
                    key={c.chave}
                    className={`border-t border-linha-fina px-3 py-[7px] max-sm:px-2 ${alinhamento(c, i)} ${
                      i === 0 ? "font-semibold" : ""
                    } ${c.classeCelula?.(l) ?? ""}`}
                  >
                    {c.celula(l)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
