import { Bloco } from "./Bloco";
import { Cabecalho } from "./Cabecalho";

/** Página provisória, até a tarefa da tela ficar pronta. */
export function EmConstrucao({ titulo, tarefa }: { titulo: string; tarefa: string }) {
  return (
    <section className="faixa">
      <div className="miolo">
        <Cabecalho titulo={titulo} />
        <Bloco className="p-5">
          <p className="m-0 font-semibold">Em construção.</p>
          <p className="m-0 text-mudo">Esta tela vem da tarefa {tarefa}.</p>
        </Bloco>
      </div>
    </section>
  );
}
