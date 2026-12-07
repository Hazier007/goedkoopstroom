"use client";

import { PriceResponse, formatPrice } from "../lib/types";

interface Props {
  data: PriceResponse | null;
  loading: boolean;
}

export default function HeroSection({ data, loading }: Props) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary-800 via-primary-700 to-primary-600 text-white">
      {/* Decorative background elements */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-accent-400" />
        <div className="absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-primary-300" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 py-14 md:py-20">
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4">
            Dynamische Stroomprijzen
          </h1>
          <p className="text-lg md:text-xl text-primary-100 max-w-2xl mx-auto">
            Day-ahead beursprijzen voor elektriciteit, exclusief btw, netkosten en leverancierskosten.
          </p>
          <p className="mt-3 text-sm md:text-base text-primary-200 max-w-2xl mx-auto">
            De grafiek toont uurgemiddelden van de kwartierprijzen.
          </p>
        </div>

        {data && !loading && (
          <div className="mx-auto max-w-3xl">
            {data.isHistorical && (
              <p role="status" className="mb-4 rounded-xl border border-amber-200 bg-amber-100 px-4 py-3 font-semibold text-amber-950">
                Geen actuele reeks geverifieerd. Je ziet historische beursprijzen van {data.dateLabel}, niet de prijzen van nu.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              {data.current && (
                <div className="rounded-2xl border border-white/20 bg-white/15 p-5 text-center">
                  <div className="text-sm text-primary-200">Huidig kwartier · {data.current.range}</div>
                  <div className="text-3xl font-bold">{formatPrice(data.current.price)} ct/kWh</div>
                </div>
              )}
              {(data.cheapestRemaining || data.historicalMinimum) && (() => {
                const slot = (data.cheapestRemaining ?? data.historicalMinimum)!;
                return (
                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/30 p-5 text-center">
                    <div className="text-sm text-emerald-100">
                      {data.isHistorical ? "Laagste kwartier van die dag" : "Laagste resterende kwartier vandaag"}
                    </div>
                    <div className="text-2xl font-bold">{slot.range}</div>
                    <div className="text-emerald-100">{formatPrice(slot.price)} ct/kWh</div>
                  </div>
                );
              })()}
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5 text-center">
                <div className="text-sm text-primary-200">Daggemiddelde</div>
                <div className="text-3xl font-bold">{formatPrice(data.averagePrice)} ct/kWh</div>
              </div>
            </div>
            <p className="mt-4 text-center text-sm text-primary-100">
              {data.dateLabel} · Bron: <a className="underline" href="https://www.smard.de/en/datennutzung">Bundesnetzagentur | SMARD.de</a>
              {" · "}<a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
              {" · Omgerekend naar ct/kWh"}
            </p>
          </div>
        )}

        {loading && (
          <div className="text-center py-8">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
            <p className="mt-3 text-primary-200">Prijzen ophalen...</p>
          </div>
        )}
      </div>
    </section>
  );
}
