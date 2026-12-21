import { cancel, isCancel } from "@clack/prompts";

export function answered<T>(value: T | symbol): Exclude<T, symbol> {
  if (isCancel(value)) {
    cancel("Cancelled. Nothing was started.");
    process.exit(0);
  }
  return value as Exclude<T, symbol>;
}

export function requiredText(value: string | undefined): string | undefined {
  return value?.trim() ? undefined : "Required.";
}

export function httpUrl(value: string | undefined): string | undefined {
  try {
    const url = new URL(value?.trim() ?? "");
    return url.protocol === "http:" || url.protocol === "https:"
      ? undefined
      : "Use an http:// or https:// address.";
  } catch {
    return "Enter a full address, like https://mault.example.com.";
  }
}

export function postgresUrl(value: string | undefined): string | undefined {
  return /^postgres(ql)?:\/\//.test(value?.trim() ?? "")
    ? undefined
    : "Paste the connection string that starts with postgresql://.";
}

export function domainName(value: string | undefined): string | undefined {
  return /^(?=.{1,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/i.test(value?.trim() ?? "")
    ? undefined
    : "Enter a domain name only, like mault.example.com.";
}

export function senderAddress(value: string | undefined): string | undefined {
  return /^([^<>@]+<[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)$/.test(value?.trim() ?? "")
    ? undefined
    : "Enter an address like mault@example.com or Mault <mault@example.com>.";
}

export function portNumber(value: string | undefined): string | undefined {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 && port < 65536 ? undefined : "Enter a port from 1 to 65535.";
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function trimmedUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}
