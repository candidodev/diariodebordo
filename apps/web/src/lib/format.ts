const LOCALE = 'pt-BR';

const plainDate = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' });
const shortDay = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});
const time = new Intl.DateTimeFormat(LOCALE, { timeStyle: 'short' });

/** Data sem hora (`2026-03-02`). Em UTC nas duas pontas, para o fuso não empurrar para outro dia. */
export function formatDay(value: string): string {
  return plainDate.format(new Date(`${value}T00:00:00Z`));
}

export function formatMoment(iso: string): { day: string; time: string } {
  const date = new Date(iso);
  return {
    day: shortDay.format(date).replaceAll(' de ', ' ').replace('.', ''),
    time: time.format(date),
  };
}

export function formatMomentLong(iso: string): string {
  const date = new Date(iso);
  return `${longDate.format(date)}, às ${time.format(date)}`;
}

/** Sugere um código a partir do título: "Germinação de feijão" vira GERMINACAO-2026. */
export function suggestCode(title: string, year = new Date().getFullYear()): string {
  const words = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .match(/[A-Z0-9]+/g);
  const word = words?.find((candidate) => candidate.length > 3) ?? words?.[0];
  return word ? `${word.slice(0, 20)}-${year}` : '';
}
