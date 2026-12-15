# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Salaried individuals anywhere in the world (launched in Malaysia, but the look carries no regional flavour), using Spendid on their phone as an installed PWA, many times a day, in short bursts: logging a coffee in the queue, checking what is safe to spend before dinner, setting money aside the day salary lands. Some share parts of their money life with family.

## Product Purpose
Spendid makes spending effortless to log (voice, receipt photo, chat, or a fast form) and answers one question at a glance: how much is safe to spend today. Success is a person who logs without friction, understands where their money flowed this period, and ends each period with what they planned to keep.

## Positioning
One clear number (safe to spend today) computed from income, pay-yourself-first transfers, bills, goals and real spending, kept honest by near-zero-effort capture, and explained by Ask Spendid, an assistant that reads only the person's own data. Periods follow the person's own pay cycle or the calendar month.

## Operating Context
- Mobile-first at 390px; desktop gets a sidebar layout.
- Primary routes: Home, Activity (Expenses and Insights), Plan, Family, Ask Spendid, Me. The centre + opens Voice, Scan, Type.
- Pay-yourself-first: each pay cycle (or month) keeps its own transfer list; a new period starts as a copy of the last; earlier periods are view-only.
- Default categories are the same for every user; people can add their own.
- English and Bahasa Melayu (Malay runs about 20% longer and must wrap, not cut).
- "Hide money" blurs every amount in place.

## Capabilities and Constraints
- React 19, TanStack Router and Query, Tailwind v4, Vite, Fastify API, Postgres.
- Admin never sees financial data. Sharing is two-way consent.
- Money is stored in minor units in the home currency; amounts render with tabular digits.
- Works offline for viewing; capture queues.

## Brand Commitments
- Name: Spendid.
- The round coin "S" logo stays.
- Light and dark modes both stay, with the header toggle.
- Everything else about the previous look (plum, gradients, Bricolage Grotesque/Figtree, pastel category tiles, pangolin scales) may be replaced.
- Visual standard (user chose, 2026-12-15): the category standard for money apps, played straight, at the craft level of Copilot Money, Revolut and Apple Wallet / Apple Card. Conventions are embraced, not subverted.

## Evidence on Hand
Demo accounts only (`make demo`). No testimonials, customers, or benchmarks exist; none may be invented.

## Product Principles
1. One clear number beats many charts; every other figure must explain that number.
2. Capture takes seconds; if logging feels like work it is not done.
3. Show the flow of money, not a dashboard of tiles: where it came from, where it went, what is left.
4. Alerts and celebration only when they matter.
5. The person owns their data; nothing is shown they did not create or consent to.

## Accessibility & Inclusion
WCAG 2.2 AA contrast in both themes, 44px touch targets, reduced-motion respected, screen-reader labels on every amount and chart.
