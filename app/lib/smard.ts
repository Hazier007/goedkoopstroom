const quarter = 15 * 60 * 1000;
const day = 24 * 60 * 60 * 1000;
const zone = "Europe/Brussels";
const dateFormatter = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFormatter = new Intl.DateTimeFormat("nl-BE", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const offsetFormatter = new Intl.DateTimeFormat("nl-BE", { timeZone: zone, timeZoneName: "shortOffset" });

export const smardSeries = {
  BE: [4996, "DE"],
  NL: [256, "DE"],
  FR: [254, "DE"],
  DE: [4169, "DE-LU"],
} as const;

export const localDate = (time: number) => dateFormatter.format(time);
const time = (stamp: number) => timeFormatter.format(stamp);
const offset = (stamp: number) => offsetFormatter.formatToParts(stamp).find(({ type }) => type === "timeZoneName")?.value;
const range = (start: number, end: number) => `${time(start)}–${time(end)}`;
const round = (price: number) => Number(price.toFixed(2));

type Point = [number, number];
export function selectCompleteDay(raw: unknown, now: number) {
  if (!Array.isArray(raw)) return null;
  const today = localDate(now);
  const byDay = new Map<string, Map<number, number>>();
  const conflicts = new Set<string>();
  for (const point of raw) {
    if (!Array.isArray(point) || point.length !== 2) continue;
    const [stamp, value] = point;
    if (!Number.isSafeInteger(stamp) || stamp % quarter !== 0 || Math.abs(stamp) > 8.64e15 || typeof value !== "number" || !Number.isFinite(value)) continue;
    const date = localDate(stamp);
    if (date > today) continue;
    const entries = byDay.get(date) ?? new Map<number, number>();
    if (entries.has(stamp) && entries.get(stamp) !== value) conflicts.add(date);
    entries.set(stamp, value);
    byDay.set(date, entries);
  }
  for (const date of [...byDay.keys()].sort().reverse()) {
    if (conflicts.has(date)) continue;
    const points = [...byDay.get(date)!.entries()].sort(([a], [b]) => a - b);
    const first = points[0][0];
    const end = points.at(-1)![0] + quarter;
    if (!time(first).startsWith("00:00") || time(end) !== "00:00" || localDate(end) === date ||
      ![92, 96, 100].includes(points.length) ||
      !points.every(([stamp], index) => stamp === first + index * quarter)) continue;
    return { date, points };
  }
  return null;
}

function best(points: Point[]) {
  return points.reduce<Point | null>((winner, point) => !winner || point[1] < winner[1] ? point : winner, null);
}

export function priceResponse(delivery: NonNullable<ReturnType<typeof selectCompleteDay>>, area: string, now: number, fromFeed: boolean) {
  const { date, points } = delivery;
  const live = fromFeed && date === localDate(now);
  const current = live ? points.find(([stamp]) => stamp <= now && now < stamp + quarter) : undefined;
  const next = live ? best(points.filter(([stamp]) => stamp + quarter > now)) : null;
  const historicalMinimum = live ? null : best(points);
  const prices = [];
  for (let i = 0; i < points.length; i += 4) {
    const start = points[i][0];
    const end = start + 4 * quarter;
    const rawPrice = points.slice(i, i + 4).reduce((sum, [, value]) => sum + value, 0) / 40;
    const duplicated = points.some(([stamp], pos) => pos % 4 === 0 && stamp !== start && time(stamp) === time(start));
    const label = duplicated ? `${time(start)} (${offset(start)})` : time(start);
    prices.push({ id: start, time: label, range: duplicated || offset(start) !== offset(end) ? `${label}–${time(end)} (${offset(end)})` : range(start, end), price: round(rawPrice), rawPrice, isPast: live && end <= now });
  }
  const cheapest = prices.reduce((a, b) => a.rawPrice <= b.rawPrice ? a : b);
  const expensive = prices.reduce((a, b) => a.rawPrice >= b.rawPrice ? a : b);
  const asQuarter = (point: Point | null | undefined) => point ? { price: round(point[1] / 10), range: range(point[0], point[0] + quarter), start: point[0] } : null;
  return {
    area, date, isHistorical: !live,
    dateLabel: new Intl.DateTimeFormat("nl-BE", { timeZone: zone, dateStyle: "long" }).format(points[0][0]),
    prices: prices.map(({ id, time, range, price, isPast }) => ({ id, time, range, price, isPast })),
    averagePrice: round(points.reduce((sum, [, value]) => sum + value, 0) / (points.length * 10)),
    cheapestId: cheapest.id, expensiveId: expensive.id,
    currentId: current ? prices.find(({ id }) => id <= now && now < id + 4 * quarter)?.id ?? null : null,
    current: asQuarter(current), cheapestRemaining: asQuarter(next), historicalMinimum: asQuarter(historicalMinimum),
  };
}

export function weekCandidates(raw: unknown, now: number) {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((value): value is number => Number.isSafeInteger(value) && value <= now && value >= now - 15 * day))].sort((a, b) => b - a).slice(0, 2);
}
