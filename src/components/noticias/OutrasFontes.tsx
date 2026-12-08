import type { OutraFonte } from "@/types";
import { linkReal } from "./links";

/** "Também publicado por N veículos ▸": abre a lista com o link de cada portal. */
export function OutrasFontes({ fontes }: { fontes: readonly OutraFonte[] }) {
  if (fontes.length === 0) return null;
  const n = fontes.length;
  return (
    <details className="group mt-2 text-[13px]">
      <summary className="inline-flex min-h-6 cursor-pointer list-none items-center gap-1 font-semibold text-tinta hover:underline [&::-webkit-details-marker]:hidden">
        Também publicado por {n} {n === 1 ? "veículo" : "veículos"}
        <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">
          ▸
        </span>
      </summary>
      <ul className="m-0 mt-1.5 list-none border-l-2 border-dourado p-0 pl-3">
        {fontes.map((f) => (
          <li key={f.url} className="py-0.5">
            {linkReal(f.url) ? (
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline">
                {f.fonte}
              </a>
            ) : (
              <span>{f.fonte} (exemplo)</span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
