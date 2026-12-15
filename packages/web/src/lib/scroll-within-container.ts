function nearestScrollableAncestor(element: HTMLElement): HTMLElement | null {
  let current = element.parentElement;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if ((overflowY === "auto" || overflowY === "scroll") && current.scrollHeight > current.clientHeight) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

export function scrollElementIntoNearestContainer(element: HTMLElement, behavior: ScrollBehavior) {
  const container = nearestScrollableAncestor(element);
  if (!container) {
    window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY, behavior });
    return;
  }
  const offset = element.getBoundingClientRect().top - container.getBoundingClientRect().top;
  container.scrollTo({ top: container.scrollTop + offset, behavior });
}
