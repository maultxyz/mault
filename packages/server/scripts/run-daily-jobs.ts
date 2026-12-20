import "../src/lib/console-timestamps";
import { spawn } from "node:child_process";
import path from "node:path";
import { DAILY_JOB_SCRIPTS, DAILY_JOBS_HOUR_ENV } from "../src/lib/constants/daily-jobs";
import { dailyJobsHour, millisecondsUntilNextDailyRun } from "../src/lib/daily-jobs";

const log = (msg: string) => console.log(`[daily-jobs] ${msg}`);

function runScript(name: string, args: readonly string[]): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [path.join(__dirname, `${name}.js`), ...args],
      { stdio: "inherit" },
    );
    child.on("error", (err) => {
      log(`${name} could not start: ${err.message}`);
      resolve(1);
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

async function runDailyJobs(): Promise<void> {
  for (const job of DAILY_JOB_SCRIPTS) {
    log(`Running ${job.name}...`);
    const exitCode = await runScript(job.name, job.args);
    log(`${job.name} finished with exit code ${exitCode}.`);
  }
}

async function main(): Promise<void> {
  const hour = dailyJobsHour(process.env[DAILY_JOBS_HOUR_ENV]);
  for (;;) {
    const waitMs = millisecondsUntilNextDailyRun(new Date(), hour);
    log(`Next run in ${Math.round(waitMs / 60_000)} minutes (daily at ${hour}:00).`);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    await runDailyJobs();
  }
}

if (process.argv.includes("--now")) {
  void runDailyJobs().then(() => process.exit(0));
} else {
  void main();
}
