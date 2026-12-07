This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Day-ahead prices

The public price widget uses the market series published by [Bundesnetzagentur | SMARD.de](https://www.smard.de/en/datennutzung) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The server checks that each displayed local delivery day contains all its 15-minute quotes. Market EUR/MWh quotes are converted to ct/kWh; the chart and table show arithmetic hourly averages. They do not show household tariffs.

If today's full series cannot be validated, the widget first tries a complete earlier day in the available SMARD data. An attributed 7 December 2026 snapshot of the same four bidding zones is a last resort during an upstream outage. A fallback is always explicitly dated and never used for a "now" price or scheduling advice. There is no simulated data. The older data is not a forecast and can be superseded by a recovered feed automatically.

Run `node --test tests/smard.test.mjs` with Node.js 24 to check complete-day selection, signed prices and clock changes.
