"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ListaNoticias } from "@/components/noticias";
import { AvisoExemplo, Bloco, LogoAtivo, Segmentado, Variacao } from "@/components/ui";
import { useCotacoes, type FiltroCotacoes } from "@/hooks/useCotacoes";
import { brl, usd } from "@/lib/formato";
import { AbaGrafico } from "./AbaGrafico";
import { ATALHOS, casasPreco, primeiraFrase } from "./calculos";
import { useMoeda, useNoticiasMoeda } from "./useMoeda";
import { CartoesVisaoGeral, textoOferta } from "./VisaoGeral";

type Aba = "geral" | "grafico" | "projeto" | "noticias";
const ABAS = [
  { valor: "geral", rotulo: "Visão geral" },
  { valor: "grafico", rotulo: "Gráfico" },
  { valor: "projeto", rotulo: "O projeto" },
  { valor: "noticias", rotulo: "Notícias" },
] as const;

/** Atalhos para as 5 maiores (troca de moeda, não de seção). */
function SeletorRapido({ atual }: { atual: string }) {
  return (
    <nav aria-label="Outras moedas" className="mb-4 flex flex-wrap gap-2">
      {ATALHOS.map((id) => (
        <Link
          key={id}
          href={`/cripto/${id}`}
          aria-current={id === atual ? "page" : undefined}
          className={`border-2 border-linha px-3 py-1.5 text-sm font-semibold no-underline ${
            id === atual ? "bg-marca text-sobre-marca" : "bg-cartao text-tinta"
          }`}
        >
          {id}
        </Link>
      ))}
    </nav>
  );
}

/** Página de uma cripto: "como está esse ativo e por quê". */
export function PaginaCripto({ id }: { id: string }) {
  const filtro = useMemo<FiltroCotacoes>(() => ({ ids: [id, "USDBRL"] }), [id]);
  const vivas = useCotacoes(filtro);
  const dados = useMoeda(id);
  const noticias = useNoticiasMoeda(id);
  const [aba, setAba] = useState<Aba>("geral");

  const viva = vivas.porId.get(id);
  const ativo = dados.ativo ?? (viva?.ativo.tipo === "cripto" ? viva.ativo : null);
  const cotacao = viva?.cotacao ?? dados.cotacaoFixa;
  const usdbrl = vivas.porId.get("USDBRL")?.cotacao?.preco ?? null;
  const exemplo = dados.exemplo || vivas.exemplo;

  if (dados.carregando) {
    return (
      <>
        <SeletorRapido atual={id} />
        <p className="text-mudo">Carregando {id}…</p>
      </>
    );
  }

  if (!ativo) {
    return (
      <>
        <SeletorRapido atual={id} />
        <h1>Moeda não encontrada</h1>
        <p>
          {dados.erro ?? (
            <>
              Não achamos nenhuma cripto com o código <b>{id}</b>. Veja as maiores acima ou volte para o{" "}
              <Link href="/cripto">Panorama cripto</Link>.
            </>
          )}
        </p>
      </>
    );
  }

  const d = dados.detalhes;
  const preco = cotacao?.preco ?? null;
  const casas = casasPreco(preco);
  const frase = primeiraFrase(d?.descricao) ?? (ativo.rank ? `É a ${ativo.rank}ª maior criptomoeda por valor de mercado.` : "Criptomoeda.");
  const pisca = viva?.direcao === "sobe" ? "pisca-sobe" : viva?.direcao === "cai" ? "pisca-cai" : "";

  return (
    <>
      <SeletorRapido atual={id} />

      <header className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-1 basis-[300px] items-start gap-3">
          <LogoAtivo ativo={ativo} tamanho={48} className="mt-1" />
          <div className="min-w-0">
            <h1 className="m-0">
              {ativo.nome} <span className="text-mudo">{ativo.id}</span>
            </h1>
            <p className="m-0 mt-1 max-w-[60ch] text-mudo">{frase}</p>
            {exemplo && <AvisoExemplo className="mt-2" />}
          </div>
        </div>
        <div className="min-[560px]:text-right">
          <div key={viva?.marca ?? 0} className={`num text-[32px] leading-tight font-extrabold ${pisca}`}>
            {usd(preco, casas)}
          </div>
          <div className="num text-mudo">{usdbrl !== null && preco !== null ? brl(preco * usdbrl, casas) : "–"}</div>
          <div className="mt-0.5">
            <Variacao valor={cotacao?.var_dia} /> <span className="text-[13px] text-mudo">em 24 h</span>
          </div>
        </div>
      </header>

      <Segmentado rotulo="Ver" esconderRotulo opcoes={ABAS} valor={aba} aoMudar={setAba} className="mb-4" />

      {aba === "geral" && (
        <div className="grid gap-4">
          <CartoesVisaoGeral ativo={ativo} cotacao={cotacao} detalhes={d} />
          <div className="grid grid-cols-1 items-start gap-4 min-[1000px]:grid-cols-2">
            <Bloco titulo="Em resumo">
              <p className="m-0 px-3 py-3">{d?.descricao ?? "Ainda não temos um resumo em português desta moeda."}</p>
            </Bloco>
            <div>
              <h3 className="m-0 mb-2 text-base font-extrabold">Últimas notícias</h3>
              <ListaNoticias
                noticias={noticias.noticias.slice(0, 5)}
                agora={noticias.agora}
                mostrarTema={false}
                vazio={noticias.carregando ? "Carregando…" : (noticias.erro ?? `Nenhuma notícia sobre ${ativo.id} nas últimas 72 h.`)}
              />
            </div>
          </div>
        </div>
      )}

      {aba === "grafico" && (
        <AbaGrafico id={ativo.id} nome={ativo.nome} diario={dados.diario} cambio={dados.cambio} taxaAtual={usdbrl} />
      )}

      {aba === "projeto" && (
        <Bloco titulo={`Sobre ${ativo.nome}`}>
          <div className="grid gap-3 px-3 py-3">
            <p className="m-0 max-w-[70ch]">{d?.descricao ?? "Ainda não temos uma descrição em português desta moeda."}</p>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
              <dt className="font-semibold">Site oficial</dt>
              <dd className="m-0 break-all">
                {d?.site ? (
                  <a href={d.site} target="_blank" rel="noopener noreferrer">
                    {d.site.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </a>
                ) : (
                  "–"
                )}
              </dd>
              <dt className="font-semibold">Oferta máxima</dt>
              <dd className="num m-0">{textoOferta(d, ativo.id)}</dd>
            </dl>
            <p className="m-0 bg-realce px-3 py-2 text-[13px] text-sobre-realce">
              Informação para estudo. Nada aqui é recomendação de compra ou venda: criptomoedas oscilam muito e podem perder
              a maior parte do valor.
            </p>
          </div>
        </Bloco>
      )}

      {aba === "noticias" && (
        <ListaNoticias
          noticias={noticias.noticias}
          agora={noticias.agora}
          vazio={noticias.carregando ? "Carregando…" : (noticias.erro ?? `Nenhuma notícia sobre ${ativo.id} nas últimas 72 h.`)}
        />
      )}
    </>
  );
}
