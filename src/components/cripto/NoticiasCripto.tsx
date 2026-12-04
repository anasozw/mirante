import type { CotacaoViva } from "@/hooks/useCotacoes";
import { haQuanto, pct } from "@/lib/formato";
import type { NivelImpacto, Noticia } from "@/types/banco";
import { ROTULO_IMPACTO } from "@/types/rotulos";

type Props = {
  noticias: readonly Noticia[];
  agora: number | null;
  carregando: boolean;
  /** Cotações ao vivo, para a variação 24 h nos chips de ativo. */
  cotacoes: ReadonlyMap<string, CotacaoViva>;
};

const BARRAS_ACESAS: Record<NivelImpacto, number> = { baixo: 1, medio: 2, alto: 3 };
const ALTURAS = ["h-2", "h-[13px]", "h-[18px]"];

/** Três barrinhas, acesas conforme o impacto. */
function Impacto({ nivel }: { nivel: NivelImpacto }) {
  const acesas = BARRAS_ACESAS[nivel];
  return (
    <div
      role="img"
      aria-label={`Impacto ${ROTULO_IMPACTO[nivel].toLowerCase()}`}
      className="flex h-[22px] items-end gap-[3px] pt-1"
    >
      {ALTURAS.map((h, i) => (
        <i key={h} className={`block w-[7px] ${h} ${i < acesas ? "bg-dourado" : "bg-trilho"}`} />
      ))}
    </div>
  );
}

/** Chip de um ativo afetado, com a variação 24 h ao vivo. */
function ChipAtivo({ id, viva }: { id: string; viva: CotacaoViva | undefined }) {
  const v = viva?.cotacao?.var_dia;
  return (
    <span className="bg-realce px-2 py-0.5 text-xs font-semibold text-sobre-realce">
      {id}
      {v !== null && v !== undefined && (
        <b className={`num ml-1 ${v >= 0 ? "text-sobe" : "text-cai"}`}>{pct(v, 1)}</b>
      )}
    </span>
  );
}

/**
 * "Por que o cripto está assim": as notícias de cripto mais recentes,
 * com o mesmo visual da lista de notícias do protótipo.
 */
export function NoticiasCripto({ noticias, agora, carregando, cotacoes }: Props) {
  if (noticias.length === 0) {
    return (
      <div className="border-2 border-linha px-4 py-3 text-mudo">
        {carregando || agora === null ? "Carregando notícias…" : "Nenhuma notícia de cripto nas últimas 24 h."}
      </div>
    );
  }
  return (
    <ul className="m-0 list-none border-2 border-linha p-0">
      {noticias.map((n) => (
        <li
          key={n.id}
          className="grid grid-cols-[44px_minmax(0,1fr)] gap-3 border-t border-linha-fina px-4 py-3 first:border-t-0 max-sm:px-3"
        >
          <Impacto nivel={n.impacto} />
          <article>
            <h3 className="m-0 mb-1 text-[17px] leading-snug font-extrabold">
              <a href={n.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {n.titulo}
              </a>
            </h3>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] text-mudo">
              <span>{n.fonte}</span>
              {agora !== null && <time dateTime={n.publicada_em}>{haQuanto(n.publicada_em, agora)}</time>}
              {(n.ativos ?? []).map((id) => (
                <ChipAtivo key={id} id={id} viva={cotacoes.get(id)} />
              ))}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
