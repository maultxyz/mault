import type { ElementChild, ElementOptions } from "./interfaces";

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElementOptions = {},
  children: ElementChild[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text != null) node.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs ?? {})) node.setAttribute(name, value);
  if (options.onClick) node.addEventListener("click", options.onClick);
  for (const child of children) {
    if (child == null || child === false) continue;
    node.append(child);
  }
  return node;
}

export function button(label: string, onClick: () => void, className = "button"): HTMLButtonElement {
  return element("button", { className, text: label, attrs: { type: "button" }, onClick });
}

const focusKeysToRestore = new WeakMap<ParentNode, string>();

function focusKeyOf(node: Element): string {
  return node.id || `${node.tagName}:${node.getAttribute("aria-label") ?? node.textContent ?? ""}`;
}

function focusedElementIn(root: HTMLElement | ShadowRoot): Element | null {
  const focused = root instanceof ShadowRoot ? root.activeElement : document.activeElement;
  return focused && root.contains(focused) ? focused : null;
}

export function replaceChildrenKeepingFocus(root: HTMLElement | ShadowRoot, replace: () => void): void {
  const focused = focusedElementIn(root);
  const pageFocusIsElsewhere = !focused && document.activeElement !== document.body;
  if (focused) focusKeysToRestore.set(root, focusKeyOf(focused));
  else if (pageFocusIsElsewhere) focusKeysToRestore.delete(root);
  replace();
  const focusKey = focusKeysToRestore.get(root);
  if (!focusKey) return;
  const target = [...root.querySelectorAll<HTMLElement>("button, a[href], input, select, summary")].find(
    (candidate) => focusKeyOf(candidate) === focusKey,
  );
  target?.focus({ preventScroll: true });
  if (target && focusedElementIn(root) === target) focusKeysToRestore.delete(root);
}

export function announce(region: HTMLElement, text: string): void {
  if (region.textContent !== text) region.textContent = text;
}
