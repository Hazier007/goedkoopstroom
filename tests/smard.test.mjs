import assert from "node:assert/strict";
import { test } from "node:test";
import { priceResponse, selectCompleteDay, weekCandidates } from "../app/lib/smard.ts";
import snapshot from "../app/data/smard-snapshot.json" with { type: "json" };

const q = 900_000;
const now = Date.parse("2026-12-07T14:00:00+01:00");
const makeDay = (start, count = 96) => Array.from({ length: count }, (_, i) => [Date.parse(start) + q * i, i === 0 ? 0 : i === 1 ? -15 : 50]);
const today = makeDay("2026-12-07T00:00:00+01:00");

test("verified snapshots preserve market identity and a full delivery day", () => {
  for (const [area, rows] of Object.entries(snapshot)) {
    const day = selectCompleteDay(rows, now);
    assert.equal(day.date, "2026-12-07", area);
    assert.equal(day.points.length, 96, area);
  }
  assert.equal(snapshot.BE[0][1], 256.3);
  assert.equal(snapshot.BE.at(-1)[1], 213.47);
  const data = priceResponse(selectCompleteDay(snapshot.BE, now), "BE", now, true);
  assert.equal(data.cheapestRemaining.range, "23:45–00:00");
  assert.equal(data.cheapestRemaining.price, 21.35);
});

test("zero and negative quotes survive; remaining minimum never wraps to tomorrow", () => {
  const endTime = today[0][0] + q / 2;
  const data = priceResponse(selectCompleteDay(today, endTime), "BE", endTime, true);
  assert.equal(data.current.price, 0);
  assert.equal(data.cheapestRemaining.price, -1.5);
  assert.equal(data.cheapestRemaining.range, "00:15–00:30");
  assert.equal(data.prices[0].price, 2.13);
  const endOfDay = today.at(-1)[0] + q / 2;
  const late = priceResponse(selectCompleteDay(today, endOfDay), "BE", endOfDay, true);
  assert.equal(late.cheapestRemaining.range, "23:45–00:00");
});

test("incomplete or conflicting today falls back to the latest complete earlier day", () => {
  const prior = makeDay("2026-12-06T00:00:00+01:00");
  const tomorrow = makeDay("2026-12-08T00:00:00+01:00");
  const result = selectCompleteDay([...prior, ...today.filter((_, n) => n !== 5), ...tomorrow], now);
  assert.equal(result.date, "2026-12-06");
  const historic = priceResponse(result, "BE", now, true);
  assert.equal(historic.isHistorical, true);
  assert.equal(historic.current, null);
  assert.equal(historic.cheapestRemaining, null);
  assert.equal(historic.historicalMinimum.price, -1.5);
  assert.equal(selectCompleteDay([...today, [today[5][0], 123]], now), null);
  assert.equal(selectCompleteDay(tomorrow, now), null);
});

test("upstream outage preserves dated snapshot prices but never shows a live card", () => {
  const data = priceResponse(selectCompleteDay(snapshot.BE, now), "BE", now, false);
  assert.equal(data.isHistorical, true);
  assert.equal(data.date, "2026-12-07");
  assert.equal(data.prices.length, 24);
  assert.equal(data.current, null);
  assert.equal(data.cheapestRemaining, null);
});

test("Brussels DST days remain complete, with distinct repeated hours", () => {
  const spring = makeDay("2026-03-29T00:00:00+01:00", 92);
  const fall = makeDay("2026-10-25T00:00:00+02:00", 100);
  const s = priceResponse(selectCompleteDay(spring, now), "BE", now, true);
  const f = priceResponse(selectCompleteDay(fall, now), "BE", now, true);
  assert.equal(s.prices.length, 23);
  assert.equal(f.prices.length, 25);
  assert.equal(f.prices.filter(({ time }) => time.startsWith("02:00")).length, 2);
  assert.equal(new Set(f.prices.map(({ id }) => id)).size, 25);
});

test("only recent nonfuture distinct weeks are consulted", () => {
  assert.deepEqual(weekCandidates([now - 20 * 86400000, now + 1, now - 7 * 86400000, now, now], now), [now, now - 7 * 86400000]);
});
