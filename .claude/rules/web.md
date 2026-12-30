---
paths:
  - "packages/web/**"
---

# Web

Structure and loading:

- Feature-first: `features/<name>/{api,components,lib}`; cross-feature code in top-level `components/`, `hooks/`, `lib/`. API calls through `lib/api/client.ts` or `features/*/api/`.
- Route components use `lazyRoute`; links never preload route chunks. The service worker registers from the app layout, never `main.tsx`.
- The service worker never answers page navigations from the precache (`navigateFallback: null`, `directoryIndex: null`, no HTML but `index.html` precached): pages go network-first, or iOS users stay on the old build after deploys.
- Only `common` i18n loads at startup; a route using a namespace in `ROUTE_LOADED_NAMESPACES` wraps its loader in `withNamespaces()`.
- First paint on `/app/home`: queries Home doesn't show wait for `useSecondaryRequestsEnabled()`.
- Sorter, bin, sound rule and unmatched data waits for `useScannerStateEnabled()`: on once any page outside `PATHS_WITHOUT_SCANNER_STATE` opens, a sorter connects or on a Pi host, then for the whole visit. A listed page that starts using bins or `useScannedCards` data leaves the list.
- Games are remembered between reloads for 15 minutes (`remembered-games.ts`, per app version); every write to games forgets them. Sorter calibration is never remembered: an old copy would sort cards into the wrong bins.
- `/overview` and `/overview/widgets` never poll.
- Public marketing pages render outside the app's `QueryClientProvider`. Runtime `VITE_MARKETING_PAGES=false` (CLI installs, off by default there; unset keeps them) hides them: `/` opens the app, the other marketing paths redirect to the same path on mault.xyz (`HostedMarketingPageRedirect`), legal pages stay, and the prerender guard script clears their static HTML before it shows.
- `VITE_*` config is runtime: read it through `runtimeEnv()`, never `import.meta.env.VITE_*`.
- Code loaded by `vite.config.ts` imports `shared` by relative path, never `@magic-vault/shared` (`ERR_MODULE_NOT_FOUND`). Type-only imports are fine.
- `shared`'s `sideEffects` lists only `schemas/public-api.schema.ts`; a new shared module with import-time effects must be added.

Behaviour:

- Nothing auto-saves: settings edit a draft saved through the page's single `SaveBar` with `UnsavedChangesGuard`. Draft forms take server data via `values` with `resetOptions: { keepDirtyValues: true }`; Discard passes `DISCARD_RESET_OPTIONS`.
- Admin pages are `ADMIN_SECTIONS` entries with a `group` and an `introKey` (`admin:sectionIntros`), their sections in `SettingsGroupCard`; the Expo admin menu uses the same groups.
- Settings and Admin on desktop web open on a `SettingsHub` of grouped links, never a side menu; their pages use `SettingsPageShell` (the app's `PageHeader` with a back arrow and the page's name). A page's tabs are its own sections, never its sibling pages: `SettingsGroups` puts its `SettingsGroup`s in the header as tabs, saves the open one in the address (`?tab=`, `useSettingsTab`) and keeps hidden ones mounted so drafts survive, and other view switches go there through `SettingsHeaderTabs`. Phones show the groups in one list with `SettingsJumpList`. Sorter setup keeps its toolbar and `SectionTabs` in the same header. Sections there render in the `flat` layout: heading and description on top, content underneath (never beside it), hairlines between, no cards. Phones keep `SettingsMobileMenu`/`AdminMobileMenu` and cards.
- Settings sub-pages use `SETTINGS_PATHS`, `SettingsSection` panels and a `settings:sectionIntros` entry; moving a panel means updating `CALIBRATION_TOUR_STEPS`.
- Settings search (flag `settingsSearch`): the bar in settings, admin and Sorter setup headers (`SettingsSearch`) finds single settings only on the page it is on (`SettingsSearchScope`), never across pages; the Settings and Admin overviews and the settings menu on mobile web and Expo search the pages they list. Pages with fewer than `SETTINGS_SEARCH_MIN_SETTINGS_ON_PAGE` listed settings show no bar. A new, moved or removed section updates `SETTINGS_SEARCH_DEFINITIONS` (web and Expo `lib/constants/settings-search.ts`) with the same heading key its `SettingsSection` shows, since opening a result finds the section by that heading (`useSettingsSearchTarget`). Matching is shared `rankSettingsSearchEntries`.
- Hotkeys only through `useHotkeys`, declared in `HOTKEYS`. Toasts only through the root `Toaster`.
- Sorters page (flag `sortersPage`): every sorter type (browser station, linked Pi) renders through `StationOverviewCard`; tiles are ordered by `SORTER_TILE_PRIORITY` (needs you, sorting, paused, ready) and unconnected sorters go to `OfflineSorterList`. Machines (mobile web, Expo) orders through shared `machinesPageEntriesNeedingYouFirst` only when its set of machines changes, so the pager never jumps under a swipe. "What to do" text per attention kind is `scanner:stations.attention.howToFix` (Expo `machines.attention.howToFix`).
- Buy and sell > Pricing on desktop web with flag `pricingPipeline` (people who can manage business settings) is `PricingWorkspace`: a rail (Review, Sell price rules, Setup and history; `?view=`, `?rule=`, old `?tab=` links still open the matching view), the chosen view in the middle and Test a card beside it. Rules are edited in place in the page's one draft: write them with `setValue("sell.rules", ...)`, never register fields below `sell.rules`, and keep half-finished rules out of the draft (`useSellRuleDrafts`). Test cards and the count of prices a draft changes come from `POST /business/pricing-pipeline` through the same code as a reprice (`pricingPipelineExample`, `repricedSellRule`), never a second pricing implementation in the client; the whole-inventory count runs only while the draft has unsaved changes. Without the flag, for members who can't manage the settings and below `md` the page keeps its tabs (`PricingTabSections`), like the Expo app; with flag `mobilePricing` phones edit, order and test rules there and review every waiting price (needs review, to approve, no price, at a limit, to send) on their own page (web `usePhonePricing`, Expo `useMobilePricing`), sharing form logic in shared `pricing-rule-form.ts`. A new pricing setting joins a workspace view and the tabs.
- Global search is a command palette (`GlobalSearchCommand`, opened through `openGlobalSearch()`), not a page.
- Card actions belong in `useCardActions`. Bulk-selectable items spread `modifierClickSelectHandlers` (Ctrl/Cmd-click toggles selection).
- Every `ui/dialog` `Dialog` is a vaul drawer below `md`: a dialog containing a combobox or popover passes `drawerOnMobile={false}`.
- `DrawerContent` and `DialogContent` fit themselves above the on-screen keyboard (`useKeyboardAwareOverlay`, from `visualViewport`, since `dvh`/`vh` ignore the keyboard). A popup portaled into a drawer adds no keyboard inset of its own, and a drawer with a fixed height sets a `data-keyboard-open:h-*` too.
- The app stream (`lib/app-stream.tsx`) is one shared EventSource: subscribe with `addEventListener`, never `onerror`/`onopen`. Watching another collection changes the open stream (`watchCollectionsOnAppStream`), never reconnects it, except when the server doesn't know the stream.
- localStorage access can throw: always guard it.
- A new tour or first-run prompt's "seen" key also goes in tutorials `TUTORIAL_PRESEEDED_LOCAL_STORAGE`.
