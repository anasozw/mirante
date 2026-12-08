"use client";

import { useId, useState } from "react";
import type { CartaoIndicador } from "./contas";

/** Grade de cartões pequenos; cada um com um "?" que abre a explicação. */
export function Indicadores({ cartoes }: { cartoes: readonly CartaoIndicador[] }) {
  return (
    <div className="@container border-2 border-linha bg-linha">
      <ul className="m-0 grid list-none grid-cols-2 gap-[2px] p-0 @min-[520px]:grid-cols-3 @min-[820px]:grid-cols-4 @min-[1100px]:grid-cols-6">
        {cartoes.map((c) => (
          <Cartao key={c.chave} cartao={c} />
        ))}
      </ul>
    </div>
  );
}

function Cartao({ cartao }: { cartao: CartaoIndicador }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <li className="flex flex-col gap-1 bg-fundo p-3">
      <span className="flex items-center justify-between gap-2 text-[13px] text-mudo">
        {cartao.nome}
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={id}
          aria-label={`O que é ${cartao.nome}?`}
          title={cartao.ajuda}
          onClick={() => setAberto((a) => !a)}
          className={`grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-linha text-[12px] leading-none font-extrabold ${
            aberto ? "bg-marca text-sobre-marca" : "bg-cartao text-tinta"
          }`}
        >
          ?
        </button>
      </span>
      <b className="num text-lg leading-tight font-extrabold">{cartao.valor}</b>
      <p id={id} hidden={!aberto} className="m-0 text-[13px] leading-snug text-mudo">
        {cartao.ajuda}
      </p>
    </li>
  );
}
