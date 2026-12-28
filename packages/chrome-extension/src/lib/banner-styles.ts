export const BANNER_STYLES = `
:host { all: initial; display: block; }
.panel, .pill {
  --bg: #ffffff; --fg: #18181b; --muted: #52525b; --border: #d4d4d8; --hover: #f4f4f5;
  --primary: #6265f0; --primary-hover: #4f46e5; --primary-fg: #ffffff;
  --success-bg: #dcfce7; --success-fg: #166534; --error-bg: #fee2e2; --error-fg: #991b1b;
  --shadow: 0 8px 28px rgba(0, 0, 0, 0.22), 0 1px 3px rgba(0, 0, 0, 0.12);
  z-index: 2147483647; box-sizing: border-box; color: var(--fg);
  font: 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
  font-variant-numeric: tabular-nums;
}
@media (prefers-color-scheme: dark) {
  .panel, .pill {
    --bg: #1c1c21; --fg: #fafafa; --muted: #a1a1aa; --border: #52525b; --hover: #2e2e36;
    --success-bg: #14532d; --success-fg: #bbf7d0; --error-bg: #7f1d1d; --error-fg: #fecaca;
  }
}
.panel {
  position: fixed; left: 16px; right: 16px; bottom: 12px; margin: 0 auto; max-width: 1280px;
  display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none;
}
.panel > * { pointer-events: auto; }
.visually-hidden {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%);
  white-space: nowrap;
}
.bar {
  display: flex; flex-wrap: nowrap; align-items: center; gap: 6px 16px; width: 100%; box-sizing: border-box;
  padding: 6px 8px 6px 10px; border-radius: 12px; border: 1px solid var(--border);
  background: var(--bg); box-shadow: var(--shadow);
}
.block { min-width: 0; flex: 0 1 auto; }
.block > p, .block > h2 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.brand { display: flex; align-items: center; gap: 10px; }
.logo { flex-shrink: 0; border-radius: 7px; }
.divided { padding-left: 16px; border-left: 1px solid var(--border); }
.title { margin: 0; font-size: 13px; font-weight: 600; }
.text { margin: 0; color: var(--muted); font-size: 12px; }
progress {
  display: block; width: 180px; height: 6px; margin: 4px 0; border: 0; border-radius: 3px; overflow: hidden;
  appearance: none; background: var(--hover);
}
progress::-webkit-progress-bar { background: var(--hover); }
progress::-webkit-progress-value { background: var(--primary); border-radius: 3px; }
.item-name { margin: 0; max-width: 300px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item-action { margin: 0; font-weight: 600; }
.status { max-width: 100%; margin: 0; }
.chip {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px; border-radius: 999px;
  border: 1px solid var(--border); background: var(--bg); color: var(--fg); box-shadow: var(--shadow);
  font-size: 12px; font-weight: 500;
}
.chip-icon {
  flex-shrink: 0; width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid currentColor; box-sizing: border-box;
  font-size: 10px; font-weight: 700; line-height: 13px; text-align: center;
}
.chip-success { border-color: transparent; background: var(--success-bg); color: var(--success-fg); }
.chip-error { border-color: transparent; background: var(--error-bg); color: var(--error-fg); }
.actions { display: flex; flex-wrap: nowrap; flex-shrink: 0; align-items: center; gap: 6px; margin-left: auto; }
.button { white-space: nowrap; }
.button, .pill {
  font: inherit; font-weight: 500; cursor: pointer; padding: 5px 12px; min-height: 32px; box-sizing: border-box;
  border-radius: 8px; border: 1px solid var(--border); background: transparent; color: var(--fg);
  transition: background-color 120ms;
}
@media (prefers-reduced-motion: reduce) { .button, .pill { transition: none; } }
.button:hover, .pill:hover { background: var(--hover); }
.button:focus-visible, .pill:focus-visible, .menu-item:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.primary { background: var(--primary); border-color: var(--primary); color: var(--primary-fg); font-weight: 600; }
.primary:hover { background: var(--primary-hover); border-color: var(--primary-hover); }
.shortcut-list { margin: 0; padding: 0 0 4px; }
.shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 10px; color: var(--muted); font-size: 12px; }
.shortcut-row dd { margin: 0; }
.kbd {
  padding: 1px 5px; border: 1px solid currentColor; border-radius: 4px;
  font: 500 11px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; white-space: nowrap;
}
.button.is-working { position: relative; color: transparent; }
.button.is-working .kbd { border-color: transparent; }
.button.is-working::after {
  content: ""; position: absolute; inset: 0; margin: auto; width: 14px; height: 14px; box-sizing: border-box;
  border-radius: 50%; border: 2px solid var(--fg); border-right-color: transparent;
  animation: mault-spin 700ms linear infinite;
}
.primary.is-working::after { border-color: var(--primary-fg); border-right-color: transparent; }
.button.is-working:disabled { opacity: 1; }
.chip-icon.is-spinning { border-right-color: transparent; animation: mault-spin 700ms linear infinite; }
.skeleton { display: inline-block; border-radius: 4px; background: var(--border); animation: mault-pulse 1.2s ease-in-out infinite; }
.skeleton-text { width: 170px; height: 10px; margin-left: 8px; vertical-align: middle; }
@keyframes mault-spin { to { transform: rotate(360deg); } }
@keyframes mault-pulse { 50% { opacity: 0.5; } }
@media (prefers-reduced-motion: reduce) {
  .button.is-working::after, .chip-icon.is-spinning { animation-duration: 2.4s; }
  .skeleton { animation: none; }
}
.button:disabled { cursor: not-allowed; opacity: 0.6; }
.pill {
  position: fixed; right: 16px; bottom: 16px; border-radius: 999px; background: var(--bg); box-shadow: var(--shadow);
}
.menu { position: relative; }
.menu > summary { display: inline-flex; align-items: center; gap: 6px; list-style: none; }
.menu > summary::-webkit-details-marker { display: none; }
.menu > summary::after {
  content: ""; width: 6px; height: 6px; margin-top: 3px;
  border-left: 1.5px solid currentColor; border-top: 1.5px solid currentColor; transform: rotate(45deg);
}
.menu[open] > summary { background: var(--hover); }
.menu[open] > summary::after { margin-top: -3px; transform: rotate(225deg); }
.menu-body {
  position: absolute; right: 0; bottom: calc(100% + 16px); box-sizing: border-box;
  width: min(340px, calc(100vw - 32px)); max-height: min(440px, calc(100vh - 140px)); overflow-y: auto;
  padding: 6px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22);
}
.menu-item, .item-row {
  display: flex; justify-content: space-between; gap: 8px; width: 100%; padding: 7px 10px; box-sizing: border-box;
  border: 0; border-radius: 6px; background: transparent; color: var(--fg); font: inherit; text-align: left; cursor: pointer;
}
.menu-item:hover, .item-row:hover, .item-row.is-current { background: var(--hover); }
.menu-item:disabled { cursor: not-allowed; opacity: 0.6; }
.menu-heading { margin: 6px 0 2px; padding: 10px 10px 0; border-top: 1px solid var(--border); color: var(--muted); font-size: 12px; font-weight: 600; }
.steps { margin: 4px 8px 8px; padding-left: 20px; color: var(--muted); font-size: 12px; }
.item-list { margin: 0; padding: 0; list-style: none; }
.item-row:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.item-row.is-current { font-weight: 600; }
.item-row-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.item-row-status { flex-shrink: 0; color: var(--muted); font-size: 12px; font-weight: 400; }
.item-row-status.status-listed { color: var(--success-fg); font-weight: 600; }
@media (max-width: 900px) {
  .bar { flex-wrap: wrap; }
  .actions { flex-wrap: wrap; }
  .divided { padding-left: 0; border-left: 0; }
}
`;
