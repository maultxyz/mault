function normalizeTypedText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesTypedConfirmation(typedText: string, expectedText: string): boolean {
  return normalizeTypedText(typedText) === normalizeTypedText(expectedText);
}
