/** Minusculas y sin acentos, para buscar sin que importen tildes ni mayusculas. */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Todas las palabras de la consulta tienen que aparecer en alguno de los campos. */
export function matchesQuery(query: string, ...fields: Array<string | undefined>): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize(fields.filter(Boolean).join(' '));
  return words.every((w) => haystack.includes(w));
}

const money = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

export const formatMoney = (value: number) => money.format(value);

/** "1 turno" / "3 turnos". */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

const pct = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1, minimumFractionDigits: 0 });

/** "31 %" / "8,9 %": el porcentaje ya viene en escala 0 a 100. */
export const formatPct = (value: number) => `${pct.format(Math.round(value * 10) / 10)} %`;

/** Cifra corta para tarjetas: "$ 11,6 M", "$ 467 mil", "$ 850". El detalle exacto va en otro lado. */
export function formatMoneyShort(value: number): string {
  const abs = Math.abs(value);
  const signo = value < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${signo}$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')} M`;
  if (abs >= 1000) return `${signo}$ ${Math.round(abs / 1000)} mil`;
  return `${signo}$ ${Math.round(abs)}`;
}
