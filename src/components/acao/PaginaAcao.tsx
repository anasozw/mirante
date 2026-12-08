"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import { useAcoes, useDividendos, type Pisca } from "@/components/teto/dados";
import type { LinhaAcao } from "@/components/teto/calculos";
import { Dividendos } from "@/components/teto/Dividendos";
import { Situacao } from "@/components/teto/PaginaTeto";
import { MargemComBarra, PrecoPiscante, SeloStatus } from "@/components/teto/partes";
import { Simulador } from "@/components/teto/Simulador";
import { AoVivo, AvisoExemplo, Bloco, Cabecalho, LogoAtivo, Variacao } from "@/components/ui";
import { brl, dataBr, hora, num, pct } from "@/lib/formato";
import { useDetalheAcao } from "./dados";
import { GraficoAcao } from "./GraficoAcao";
import { Indicadores } from "./Indicadores";
import { cartoesIndicadores } from "./contas";
import { Resiliencia } from "./Resiliencia";

/** Conteúdo de /acao/[ticker]: quanto vale, quanto paga e se aguenta uma crise. */
export function PaginaAcao({ ticker }: { ticker: string }) {
  const { linhas, estado, exemplo, piscas } = useAcoes();
  const acao = linhas.find((l) => l.ticker === ticker);

  if (estado !== "pronto" || linhas.length === 0) {
    return (
      <>
        <Cabecalho titulo={ticker} />
        <Situacao estado={estado} vazia={linhas.length === 0} />
      </>
    );
  }
  if (!acao) {
    return (
      <>
        <Cabecalho titulo={ticker} />
        <Bloco className="p-5">
          <p className="m-0 font-semibold">Ação não encontrada.</p>
          <p className="m-0 text-mudo">
            {ticker} não está na nossa lista. <Link href="/teto">Ver todas as ações</Link>.
          </p>
        </Bloco>
      </>
    );
  }
  return <Detalhe acao={acao} linhas={linhas} exemplo={exemplo} pisca={piscas.get(ticker)} />;
}

function Detalhe({
  acao,
  linhas,
  exemplo,
  pisca,
}: {
  acao: LinhaAcao;
  linhas: readonly LinhaAcao[];
  exemplo: boolean;
  pisca?: Pisca;
}) {
  const dividendos = useDividendos(acao.ticker);
  const detalhe = useDetalheAcao(acao.ticker);
  const fund = detalhe.fundamentos;
  const idIndicadores = useId();
  const marcaExemplo = exemplo ? <AvisoExemplo texto="Exemplo" className="whitespace-nowrap" /> : undefined;

  return (
    <>
      <Link href="/teto" className="mb-2 inline-block text-[13px] text-mudo">
        ← Preço-teto de todas as ações
      </Link>
      <Cabecalho
        titulo={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <LogoAtivo ativo={detalhe.ativo ?? { id: acao.ticker, nome: acao.nome, logo_url: null }} tamanho={44} />
            <span>
              {acao.ticker} <span className="text-[0.5em] font-semibold text-mudo">{acao.nome}</span>
            </span>
          </span>
        }
      >
        {exemplo ? (
          <AvisoExemplo texto="Dados de exemplo · não é recomendação" />
        ) : (
          acao.atualizadoEm && <AoVivo>Atualizado às {hora(acao.atualizadoEm)}</AoVivo>
        )}
      </Cabecalho>

      {/* Cotação e tetos (grade com linhas de 2px: o fundo aparece no vão) */}
      <div className="@container mb-[26px] border-2 border-linha bg-linha">
        <div className="grid grid-cols-2 gap-[2px] @min-[560px]:grid-cols-3 @min-[1000px]:grid-cols-6">
          <Caixa titulo="Cotação" destaque>
            <PrecoPiscante
              valor={acao.cotacao}
              pisca={pisca}
              className="block text-[28px] leading-tight font-extrabold [font-variant-numeric:normal]"
            />
            <Variacao valor={acao.varDia} className="text-[13px]" />
          </Caixa>
          <Caixa titulo="Bazin 6%">
            <Valor>{brl(acao.bazin6)}</Valor>
          </Caixa>
          <Caixa titulo="Graham">
            <Valor>{brl(acao.graham)}</Valor>
          </Caixa>
          <Caixa titulo="Teto médio">
            <Valor>{brl(acao.tetoMedio)}</Valor>
          </Caixa>
          <Caixa titulo="Margem">
            <div className="text-xl font-extrabold">
              <MargemComBarra margem={acao.margem} />
            </div>
            <SeloStatus margem={acao.margem} texto={acao.status} />
          </Caixa>
          <Caixa titulo="DY · P/VP">
            <Valor>
              {pct(acao.dy === null ? null : acao.dy * 100, 1, { sinal: false })} · {num(acao.pvp)}
            </Valor>
          </Caixa>
        </div>
      </div>

      <Bloco titulo="Preço × teto médio" extra={marcaExemplo} nivel="h2" className="mb-[26px]">
        {detalhe.estado === "carregando" ? (
          <div className="p-5 text-mudo">Carregando o histórico…</div>
        ) : detalhe.estado === "erro" ? (
          <div className="p-5">Não foi possível carregar o histórico.</div>
        ) : (
          <GraficoAcao ticker={acao.ticker} diario={detalhe.diario} teto={acao.tetoMedio} />
        )}
      </Bloco>

      <section className="mb-[26px]" aria-labelledby={idIndicadores}>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id={idIndicadores} className="m-0 text-base font-extrabold">
            Indicadores de mercado
          </h2>
          {exemplo ? (
            marcaExemplo
          ) : (
            fund?.atualizado_em && <span className="text-[13px] text-mudo">Atualizado em {dataBr(fund.atualizado_em)}</span>
          )}
        </div>
        {detalhe.estado === "carregando" ? (
          <Bloco className="p-5 text-mudo">Carregando os indicadores…</Bloco>
        ) : (
          <Indicadores cartoes={cartoesIndicadores(acao, fund)} />
        )}
      </section>

      <div className="mb-[26px]">
        {detalhe.estado === "carregando" ? (
          <Bloco titulo="Resiliência a crises" nivel="h2">
            <div className="p-5 text-mudo">Carregando…</div>
          </Bloco>
        ) : (
          <Resiliencia fundamentos={fund} ticker={acao.ticker} />
        )}
      </div>

      <div className="mb-[26px] grid gap-[26px] min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Bloco titulo="Dividendos · últimos 5 anos" nivel="h2" extra={`12m: ${brl(acao.dpa)}`}>
          {dividendos.estado === "carregando" ? (
            <div className="p-5 text-mudo">Carregando os proventos…</div>
          ) : dividendos.estado === "erro" ? (
            <div className="p-5">Não foi possível carregar os proventos.</div>
          ) : (
            <Dividendos lista={dividendos.dados} />
          )}
        </Bloco>
        <div>
          <Simulador linhas={linhas} fixa={acao} titulo={`Simulador de preço-teto de ${acao.ticker}`} />
        </div>
      </div>
    </>
  );
}

function Caixa({ titulo, destaque = false, children }: { titulo: string; destaque?: boolean; children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1 p-3 ${destaque ? "bg-realce text-sobre-realce" : "bg-fundo"}`}>
      <span className="text-[13px] text-mudo">{titulo}</span>
      {children}
    </div>
  );
}

function Valor({ children }: { children: ReactNode }) {
  return <b className="text-xl font-extrabold">{children}</b>;
}
