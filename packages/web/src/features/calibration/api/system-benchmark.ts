import { apiPost } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/api";
import {
  SYSTEM_BENCHMARK_PATH,
  type SystemBenchmarkServerResponse,
} from "@magic-vault/shared";

export function runServerSystemBenchmark(): Promise<SystemBenchmarkServerResponse> {
  return apiPost<SystemBenchmarkServerResponse>(`/api${SYSTEM_BENCHMARK_PATH}`);
}

export async function pingPublicVersion(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/public/version`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  await res.arrayBuffer();
}
