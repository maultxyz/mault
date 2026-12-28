# Cardmarket conditions

Mault grades copies on TCGplayer's US scale (`NM`, `LP`, `MP`, `HP`, `DMG`). European sellers
(Cardmarket, TCG Powertools, ManaBox, Dragon Shield) use seven grades: `MT` Mint, `NM` Near Mint,
`EX` Excellent, `GD` Good, `LP` Light Played, `PL` Played, `PO` Poor. This note records how Mault
stores and uses both scales. Flag: `cardmarketConditions`.

## The trap: `LP` means two things

TCGplayer `LP` (Lightly Played) is Cardmarket `EX`. Cardmarket `LP` (Light Played) is roughly
TCGplayer `MP`. Appending the seven codes to `CardCondition` would make every stored `LP`
ambiguous, so the two scales never share a column.

## Storage

- `collection_cards.condition` keeps its meaning: always a US grade, never null. Every existing
  row, every price rule, every SQL total, `/v1`, the Chrome extension and every store app keep
  reading it unchanged.
- New nullable `collection_cards.cardmarket_condition` (text, validated on write by shared
  `toCardmarketCondition`) holds the exact Cardmarket grade when one was chosen. Invariant: when it is set,
  `condition = usConditionOfCardmarketCondition(cardmarket_condition)`.
- `card_sales.cardmarket_condition` keeps the grade on sales the same way.
- New `org_settings.condition_scale` (`tcgplayer` default, `cardmarket`) picks which scale an
  organization sees and enters. It is read only while the flag is on; with the flag off the scale
  is always `tcgplayer` and responses omit it.

Considered and rejected: a single column holding collision-free keys (`CM_LP`, ...). Old store apps
would read keys they do not know, `/v1` and the Chrome extension would need a translation layer,
and every pricing statement would have to map keys first. A `condition_scale` column per copy
with the raw codes was rejected too: an old app reading `LP` cannot tell which `LP` it is.

## Conversion (one place: shared `card-condition-scales.ts`)

| Cardmarket | US  |     | US  | Cardmarket |
| ---------- | --- | --- | --- | ---------- |
| MT         | NM  |     | NM  | NM         |
| NM         | NM  |     | LP  | EX         |
| EX         | LP  |     | MP  | GD         |
| GD         | MP  |     | HP  | PL         |
| LP         | MP  |     | DMG | PO         |
| PL         | HP  |     |     |            |
| PO         | DMG |     |     |            |

US to Cardmarket equals the existing `POWERTOOLS_CONDITION_CODES`; Cardmarket to US is a
left inverse of it (`US -> CM -> US` is the identity).

A copy's grade on the Cardmarket scale is `cardmarket_condition ?? cardmarketConditionOfUsCondition(condition)`
(`effectiveCardmarketCondition`, SQL `cardmarketConditionSql`). On the US scale it is `condition`.

## Prices

Prices do not change. TCGplayer prices below NM come from the SKU of the US grade, else NM times
the multiplier of the US grade, exactly as today; a Cardmarket copy is priced through its US grade
(`GD` and `LP` both price as `MP`, `MT` as `NM`). TCGplayer has no finer grades, Cardmarket's trend
does not depend on the condition, and multipliers stay keyed by US grade, so
`CARD_PRICE_RULES_VERSION` is not bumped. On the Cardmarket scale the multiplier rows are labelled
with the Cardmarket grades they cover (`MT, NM`, `EX`, `GD, LP`, `PL`, `PO`). Pricing rules and
sorting rules keep matching US grades the same way; on the Cardmarket scale the pricing rule
condition step lists the Cardmarket grades each US grade covers.

## Writes

Requests take a new optional `cardmarketCondition` beside `condition` (shared
`resolveCardConditionWrite`):

1. `cardmarketCondition` given and the flag on: store it and set `condition` to its US grade.
2. Only `condition` given and equal to the stored one: keep the stored Cardmarket grade, so an old
   app resending an unchanged condition never drops it.
3. Only `condition` given and different: store it and clear the Cardmarket grade (the copy then
   reads as the Cardmarket equivalent of the new US grade).
4. `cardmarketCondition: null` clears the Cardmarket grade.

Clients send `cardmarketCondition` only when it is set (shared `conditionRequestFields`), so Pi
hosts and servers that predate it keep accepting their requests.

## Old store apps

They see `condition`, always one of the five US grades, so they cannot crash and only write back
a US grade, handled by rules 2 and 3. They never see `cardmarketCondition`.

## Imports and exports

- Collection CSV import gains a TCG Powertools format, and ManaBox, Dragon Shield and Powertools
  files are read on the Cardmarket scale while the flag is on (`light_played` becomes Cardmarket
  `LP`, US `MP`). Typed or generic files follow the organization's scale.
- The Powertools exports write the Cardmarket grade 1:1 while the flag is on (the Pokémon
  Powertools export used to write the raw US code; with the flag off it still does).
- TCGplayer and other US exports keep writing the US grade.
- `/v1` copies add `cardmarket_condition` (only when the flag is on), `POST /collections/:guid/cards/manual`
  accepts `cardmarketCondition`.

## Filters and grouping

On the Cardmarket scale condition filters, facet counts and grouped tiles use the effective
Cardmarket grade, so `GD` and `LP` copies are counted and grouped apart. On the US scale nothing
changes.

Change history records a Cardmarket grade as `cardmarket:<code>` beside plain US values, so old
entries keep their meaning.

## Clients

- Grade lists, labels, facet options and history labels come from shared `conditionGradesFor`
  (web `useConditionGrades`, Expo `useConditionGrades`), so every picker shows the same grades.
- Card lists send `conditionScale=cardmarket` (part of their query keys) while that scale is on.
- Scan mark hotkeys are positional: 1 to 5 keep their ids, 6 and 7 apply only on the Cardmarket
  scale.
- Quick add remembers a Cardmarket grade under its own storage key, so a stored `LP` is never read
  on the wrong scale.
- Public share pages and catalogs get the organization's scale in `info.conditionScale`.

## Not changed

Trade offers, control cards, price detail columns and pricing rule matching stay on US grades.
