let isRunning = false;

export function isSystemBenchmarkRunning(): boolean {
  return isRunning;
}

export function setSystemBenchmarkRunning(running: boolean): void {
  isRunning = running;
}
