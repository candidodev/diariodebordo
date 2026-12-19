import { formatMoment } from './format';

/** Junta registros seguidos do mesmo dia, para a data aparecer uma vez só na margem. */
export function groupByDay<Item extends { createdAt: string }>(
  items: readonly Item[],
): { day: string; items: (Item & { time: string })[] }[] {
  const days: { day: string; items: (Item & { time: string })[] }[] = [];
  for (const item of items) {
    const { day, time } = formatMoment(item.createdAt);
    const last = days.at(-1);
    if (last?.day === day) last.items.push({ ...item, time });
    else days.push({ day, items: [{ ...item, time }] });
  }
  return days;
}
