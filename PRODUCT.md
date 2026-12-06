# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two co-primary audiences, served by one app:

- **Collectors with a sorter:** trading card hobbyists who build (or buy) a Mault sorter and scan, sort and track their own collection. They work at a desk next to the machine, often with a hopper of hundreds of unsorted cards, and glance at the screen between feeding batches.
- **Card stores:** shops using the Buy and sell tools to run inventory: intake lots, pricing rules, orders and pick lists, trades, reservations and marketplace listings.

Both work inside organizations with roles (owner, admin, member) and may share collections, storage and trade links with guests.

## Product Purpose

Mault scans every card, recognizes it from the picture and drops it into the right bin, then keeps track of where it lives and what it is worth. Success is a stack of unsorted cards turning into a sorted, priced, searchable collection with little hand work, and a store being able to sell from that inventory.

## Positioning

- **Open source, buildable sorter:** printable hardware with a bill of materials, wiring and assembly guide (`/build`), MakerWorld model, in-browser firmware flashing; the software is self-hostable as well as hosted at mault.xyz.
- **Physical sorting plus collection:** not just a scanner app. Each scan routes a real card into a bin by the user's rules, and Mault remembers the bin, box and slot every card ends up in.
- **Multi-TCG:** twelve games recognized from the picture (Magic: The Gathering, Pokemon, Yu-Gi-Oh, One Piece, Lorcana, Gundam, Flesh and Blood, Riftbound, Grand Archive, Star Wars: Unlimited, Cyberpunk, Sorcery: Contested Realm), each a pluggable adapter.
- **Store tooling in the same app:** pricing rules, orders, trades, reservations and marketplace listing (Chrome extension for TCGplayer) sit on the same inventory the sorter fills.

## Operating Context

- Scanning runs at a desk beside the sorter: webcam in the browser, a paired phone as camera, the native app's camera, or a headless Raspberry Pi host that keeps scanning with browsers closed.
- Sorters connect over USB serial, Bluetooth or a Wi-Fi relay; one browser tab can run several sorters as stations.
- Hardware setup is a guided flow: calibration of servos, feeder, bin heights, routes and camera scan region.
- Collections are reviewed after scanning: low-confidence matches, corrections, storage locations, prices and stats.
- Stores work through orders, pick lists, trade offers and customer reservations, sometimes with customers on public share links.
- Discord bot, public REST API (`/v1`, Scryfall conventions) and signed webhooks extend the app.

## Capabilities and Constraints

- Surfaces that must stay in sync: desktop web (also loaded by the Electron shell), mobile web (below `md`, mirrors the Expo app), the Expo app (`packages/mobile`, native controls per OS), and the headless Pi host. The Chrome extension and api-docs are separate UIs.
- The Expo app is native per platform (Compose on Android, SwiftUI on iOS); design work there follows each OS's conventions. A child PRODUCT.md in `packages/mobile` may record `adaptive` if that surface is designed separately.
- Locales: English, German, French, with identical keys; copy never uses em dashes.
- Hosted-only features (billing, linked Pis, extension) are hidden on self-hosted instances.
- New user-facing features ship behind feature flags.
- App Store rules: the mobile app never says "upgrade" or points to the web to buy a plan.
- Terminology: a bin configuration is a "preset", never a "set"; `businessTools` is "Buy and sell".

## Brand Commitments

- Product name: Mault. Legal entity: Mault LLC (copyright and legal references).
- Voice: plain, direct, practical. Says what something does, avoids hype.
- Existing tagline: "Every card, right where it belongs."

## Evidence on Hand

- Hosted app at mault.xyz; printable sorter on MakerWorld; build guide photos in `packages/web/public/instructions/`; 3D model in `3d model/` and `packages/web/public/models/card-sorter.glb`.
- Live community numbers (cards scanned, total card value, sorters, users) come from the stats API, never hard-coded.
- Neon sponsorship logo in `packages/web/public/sponsor/`.
- No customer testimonials or case studies are on hand; do not invent them.

## Product Principles

1. The machine and the screen are one tool: anything shown during scanning must be readable at a glance from beside the sorter.
2. Collectors and stores are equals: store tooling never makes the hobbyist path heavier, and vice versa.
3. Every game is first class: no Magic-only assumptions in layout, copy or fields.
4. Trust the record: prices, positions and counts are exact stored values, shown plainly, with missing values marked rather than guessed.
5. Open and buildable: self-hosters and builders get the same quality as hosted users.

## Accessibility & Inclusion

WCAG 2.2 AA on every surface (contrast in both themes, never color alone, full keyboard and screen reader support, reduced motion respected, zoom and font scaling never blocked). See the Accessibility section of `CLAUDE.md`.
