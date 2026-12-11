import "../src/lib/console-timestamps";
import { pool } from "../src/db";
import { MANAPOOL_IDLE_REFRESH_AFTER_DAYS } from "../src/lib/constants/manapool";
import { refreshIdleManapoolConnections } from "../src/lib/manapool/connection";

refreshIdleManapoolConnections()
  .then(({ refreshed, failed }) => {
    console.log(
      `[refresh-manapool-connections] Refreshed ${refreshed} connections idle for ${MANAPOOL_IDLE_REFRESH_AFTER_DAYS}+ days, ${failed} failed.`,
    );
  })
  .catch((err) => {
    console.error("[refresh-manapool-connections] Fatal:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
