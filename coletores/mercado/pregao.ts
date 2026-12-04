/**
 * Horário do pregão da B3 (fuso de Brasília): segunda a sexta, 10h às 18h
 * (inclui o leilão de fechamento). Feriados não são considerados: num feriado
 * o coletor só busca à toa no ritmo rápido, sem gravar nada (o preço não muda).
 */
const ABRE_MIN = 10 * 60;
const FECHA_MIN = 18 * 60;

const formatador = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Sao_Paulo",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function emPregaoB3(agora: Date = new Date()): boolean {
  const partes = Object.fromEntries(formatador.formatToParts(agora).map((p) => [p.type, p.value]));
  if (partes.weekday === "Sat" || partes.weekday === "Sun") return false;
  const minutos = Number(partes.hour) * 60 + Number(partes.minute);
  return minutos >= ABRE_MIN && minutos < FECHA_MIN;
}
