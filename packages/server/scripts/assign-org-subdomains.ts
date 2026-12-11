import "../src/lib/console-timestamps";
import { sql } from "drizzle-orm";
import { db, pool } from "../src/db";
import { ensureOrgSubdomain, orgDomainsConfigured } from "../src/lib/org-domains";

const onlyCountsWithoutAssigning = process.argv.includes("--dry-run");

async function orgIdsWithoutSubdomain(): Promise<string[]> {
  const rows = await db.execute<{ org_id: string }>(sql`
    SELECT org_id FROM devices
    UNION
    SELECT org_id FROM org_settings
    EXCEPT
    SELECT org_id FROM org_settings WHERE subdomain IS NOT NULL
    ORDER BY org_id
  `);
  return rows.rows.map((row) => row.org_id);
}

async function assignOrgSubdomains(): Promise<void> {
  if (!orgDomainsConfigured()) {
    console.log("[assign-org-subdomains] Org domains aren't configured here: nothing to do.");
    return;
  }
  const orgIds = await orgIdsWithoutSubdomain();
  if (onlyCountsWithoutAssigning) {
    console.log(`[assign-org-subdomains] Would assign subdomains to ${orgIds.length} organizations.`);
    return;
  }
  let assigned = 0;
  for (const orgId of orgIds) {
    const site = await db.transaction((tx) => ensureOrgSubdomain(tx, orgId));
    if (site.subdomain) assigned += 1;
  }
  console.log(`[assign-org-subdomains] Assigned subdomains to ${assigned} of ${orgIds.length} organizations.`);
}

assignOrgSubdomains()
  .catch((err) => {
    console.error("[assign-org-subdomains] Fatal:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
