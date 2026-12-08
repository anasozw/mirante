import { dividendosExemplo } from "@/dados-exemplo";
import type { Dividendo } from "@/types";

/**
 * Proventos de exemplo do calendário. Parte de `dividendosExemplo` (todos no dia 15
 * de mar/jun/set/dez, só até set/2026) e:
 * - espalha a data com de cada ação num dia fixo do mês (senão a grade teria tudo no dia 15);
 * - acrescenta os anúncios de dez/2026 e mar/2027 (mesmo valor do último), para a
 *   grade do mês e os próximos 30 dias terem o que mostrar perto de `REFERENCIA_EXEMPLO`.
 * Determinístico: o servidor e o navegador desenham igual.
 */

function diaDoTicker(ticker: string): number {
  let h = 0;
  for (const c of ticker) h = (h * 31 + c.charCodeAt(0)) % 997;
  return (h % 27) + 2;
}

function comDia(d: Dividendo, dia: number): Dividendo {
  return { ...d, data_com: `${d.data_com.slice(0, 8)}${String(dia).padStart(2, "0")}` };
}

function montar(): Dividendo[] {
  const lista: Dividendo[] = [];
  const ultimo = new Map<string, Dividendo>();
  for (const d of dividendosExemplo) {
    const novo = comDia(d, diaDoTicker(d.ativo_id));
    lista.push(novo);
    const antes = ultimo.get(d.ativo_id);
    if (!antes || novo.data_com > antes.data_com) ultimo.set(d.ativo_id, novo);
  }
  for (const [ativo_id, d] of ultimo) {
    const dia = d.data_com.slice(8);
    lista.push({ ativo_id, valor: d.valor, tipo: "jcp", data_com: `2026-12-${dia}` });
    lista.push({ ativo_id, valor: d.valor, tipo: "dividendo", data_com: `2027-03-${dia}` });
  }
  return lista;
}

export const dividendosCalendarioExemplo: readonly Dividendo[] = montar();
