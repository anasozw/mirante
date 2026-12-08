"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { AvisoExemplo, Barra, Bloco, Cabecalho, Chip, LogoAtivo, Selo } from "@/components/ui";
import { brl, compacto, num, pct } from "@/lib/formato";
import { notaDe, type LinhaAcao, type Nota } from "./calculos";
import { useAcoes } from "./dados";
import { Situacao } from "./PaginaTeto";
import { MAX_COMPARAR, alternarEscolha, lerEscolhidas, vencedores } from "./util";

/** Escolhidas quando a URL não tem `?a=` (as mesmas do protótipo). */
const PADRAO = "VALE3,PETR4";

const SUBTITULO = "Nota 0–100 · preço 35% · renda 20% · dividendo 20% · resiliência 25%";

/** Conteúdo de /comparar. As escolhidas ficam na URL: /comparar?a=VALE3,PETR4. Usa a URL: fica dentro de <Suspense>. */
export function Comparador() {
  const { linhas, estado, exemplo } = useAcoes();
  const params = useSearchParams();
  const router = useRouter();
  const caminho = usePathname();

  const tickers = useMemo(() => linhas.map((l) => l.ticker), [linhas]);
  const escolhidas = useMemo(() => lerEscolhidas(params.get("a") ?? PADRAO, tickers), [params, tickers]);

  function alternar(ticker: string) {
    const nova = alternarEscolha(escolhidas, ticker);
    router.replace(`${caminho}?a=${nova.join(",")}`, { scroll: false });
  }

  const cartoes = escolhidas
    .map((t) => linhas.find((l) => l.ticker === t))
    .filter((l): l is LinhaAcao => l !== undefined)
    .map((l) => ({ acao: l, nota: notaDe(l) }));
  const melhores = vencedores(cartoes.map((c) => c.nota?.total ?? null));

  return (
    <>
      <Cabecalho titulo="Compare até 4 ações">
        <span className="flex flex-wrap items-center gap-2 text-[13px]">
          {SUBTITULO}
          {exemplo && <AvisoExemplo className="outline-2 outline-current" />}
        </span>
      </Cabecalho>
      <Situacao estado={estado} vazia={linhas.length === 0} />
      {linhas.length > 0 && (
        <>
          <div role="group" aria-label={`Ações para comparar (até ${MAX_COMPARAR})`} className="mb-2 flex flex-wrap gap-2">
            {linhas.map((l) => (
              <Chip key={l.ticker} ativo={escolhidas.includes(l.ticker)} onClick={() => alternar(l.ticker)}>
                {l.ticker}
              </Chip>
            ))}
          </div>
          <p className="mt-0 mb-[18px] text-[13px]">
            {escolhidas.length} de {MAX_COMPARAR} escolhidas. Com {MAX_COMPARAR}, a escolha mais antiga sai.
          </p>

          {cartoes.length === 0 ? (
            <Bloco className="bg-cartao p-5 text-mudo">Escolha uma ação acima para comparar.</Bloco>
          ) : (
            <div className="overflow-hidden border-2 border-linha bg-cartao text-tinta">
              <ul className="-me-[2px] -mb-[2px] grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] p-0 m-0">
                {cartoes.map(({ acao, nota }, i) => (
                  <Cartao key={acao.ticker} acao={acao} nota={nota} melhor={melhores.has(i)} />
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </>
  );
}

function Cartao({ acao, nota, melhor }: { acao: LinhaAcao; nota: Nota | null; melhor: boolean }) {
  return (
    <li className="border-e-2 border-b-2 border-linha p-4">
      <h3 className="m-0 flex items-baseline justify-between gap-2 text-xl font-extrabold">
        <span className="flex flex-wrap items-center gap-1.5">
          <LogoAtivo ativo={{ id: acao.ticker, nome: acao.nome, logo_url: acao.logo_url }} tamanho={28} />
          <Link href={`/acao/${acao.ticker}`} className="no-underline hover:underline">
            {acao.ticker}
          </Link>
          {melhor && <Selo>maior nota</Selo>}
        </span>
        <b className="num text-[40px] leading-none" aria-label={nota ? `Nota ${nota.total} de 100` : "Sem nota"}>
          {nota ? nota.total : "–"}
        </b>
      </h3>
      <div className="text-[13px] text-mudo">
        {acao.nome} · {brl(acao.cotacao)}
      </div>
      {nota ? (
        <>
          <Parte rotulo="Preço" valor={nota.preco} />
          <Parte
            rotulo={`Renda · ${num(acao.dy === null ? null : acao.dy * 100, 1)}% a.a.`}
            valor={nota.renda}
          />
          <Parte rotulo={`Dividendo · ${num(acao.anosDividendos, 0)} de 10 anos`} valor={nota.dividendo} />
          <Parte rotulo={`Resiliência · vol. ${num(acao.volatilidade, 0)}%`} valor={nota.resiliencia} />
        </>
      ) : (
        <p className="mt-3 mb-0 text-[13px] text-mudo">Sem dados suficientes para a nota.</p>
      )}
      <dl className="mt-4 mb-0 grid grid-cols-[1fr_auto] gap-x-3 border-t border-linha-fina pt-2 text-sm">
        <Linha rotulo="P/L" valor={num(acao.pl, 1)} />
        <Linha rotulo="ROE" valor={pct(acao.roe, 1, { sinal: false })} />
        <Linha rotulo="Payout" valor={pct(acao.payout, 0, { sinal: false })} />
        <Linha rotulo="Liquidez média 2m" valor={acao.liquidez2m === null ? brl(null) : `R$ ${compacto(acao.liquidez2m)}`} />
        <Linha rotulo="Resiliência a crises" valor={num(acao.resiliencia, 0)} />
      </dl>
    </li>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <>
      <dt className="py-0.5">{rotulo}</dt>
      <dd className="num m-0 py-0.5 text-right font-semibold">{valor}</dd>
    </>
  );
}

function Parte({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="mt-2.5">
      <div className="flex justify-between text-sm">
        <span>{rotulo}</span>
        <span className="num">{num(valor, 0)}</span>
      </div>
      <Barra valor={valor} rotulo={rotulo} className="mt-1" />
    </div>
  );
}
