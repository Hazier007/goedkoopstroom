import { NextResponse } from "next/server";
import snapshot from "../../data/smard-snapshot.json";
import { localDate, priceResponse, selectCompleteDay, smardSeries, weekCandidates } from "../../lib/smard";

type Area = keyof typeof smardSeries;
const noStore = { "Cache-Control": "no-store" };

async function smardJson(url: string) {
  const response = await fetch(url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(4500) });
  if (!response.ok) throw new Error(`SMARD HTTP ${response.status}`);
  return response.json();
}

export async function GET(request: Request) {
  const candidate = new URL(request.url).searchParams.get("country") ?? "BE";
  if (!Object.hasOwn(smardSeries, candidate)) {
    return NextResponse.json({ error: "Dit land wordt niet ondersteund." }, { status: 400, headers: noStore });
  }
  const area = candidate as Area;
  const [series, region] = smardSeries[area];
  const base = `https://www.smard.de/app/chart_data/${series}/${region}`;
  const now = Date.now();
  let delivery = null;
  try {
    const index = await smardJson(`${base}/index_quarterhour.json`);
    for (const week of weekCandidates(index.timestamps, now)) {
      try {
        const payload = await smardJson(`${base}/${series}_${region}_quarterhour_${week}.json`);
        const day = selectCompleteDay(payload.series, now);
        if (day && (!delivery || day.date > delivery.date)) delivery = day;
        if (delivery?.date === localDate(now)) break;
      } catch {
        // Try the previous week or fall back to verified saved data.
      }
    }
  } catch {
    // The verified snapshot covers a cold start during an upstream outage.
  }
  const stored = selectCompleteDay(snapshot[area], now);
  if (delivery && (!stored || delivery.date >= stored.date)) {
    return NextResponse.json(priceResponse(delivery, area, now, true), { headers: noStore });
  }
  if (stored) {
    return NextResponse.json(priceResponse(stored, area, now, false), { headers: noStore });
  }
  return NextResponse.json({ error: "Er zijn momenteel geen geverifieerde beursprijzen beschikbaar." }, { status: 503, headers: noStore });
}
