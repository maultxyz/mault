export function firstFormErrorPath(errors: object): string | null {
  for (const [key, error] of Object.entries(errors)) {
    if (!error || typeof error !== "object") continue;
    if ("type" in error && typeof error.type === "string") return key;
    const nestedPath = firstFormErrorPath(error);
    if (nestedPath !== null) return `${key}.${nestedPath}`;
  }
  return null;
}

export function pricingTabOfBusinessField(fieldPath: string): "buying" | "selling" {
  return fieldPath.startsWith("buylist") ? "buying" : "selling";
}
