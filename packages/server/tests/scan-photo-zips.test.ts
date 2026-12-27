import {
  bulkJobDestination,
  hasScanPhotoZipDownload,
  PLAN_KEY_RELEASE_FLAGS,
  scanPhotoFileName,
  scanPhotoZipAccess,
  scanPhotoZipFileName,
  type BillingStatus,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import type { ScanPhotoZipStorage } from "../src/lib/interfaces/scan-photo-zips";
import { defaultPlanConfig } from "../src/lib/plan-config";
import {
  completeScanPhotoZip,
  createScanPhotoZipDownloadPath,
  findScanPhotoZipFor,
  openScanPhotoZip,
  removeExpiredScanPhotoZips,
  scanPhotoZipTargetForTicket,
  writeScanPhotoZipPart,
} from "../src/lib/scan-photo-zip-files";
import { createLocalScanPhotoZipStorage } from "../src/lib/scan-photo-zip-storage";
import { buildZipDirectory, buildZipPart } from "../src/lib/zip-file";

const modifiedAt = new Date("2026-05-04T10:20:30.000Z");
const target = { orgId: "org-1", guid: "6f1f5ac8-60dc-4a4c-8a3f-3a0c2f2f0001" };
let directory: string;
let storage: ScanPhotoZipStorage;

before(async () => {
  directory = await mkdtemp(join(tmpdir(), "mault-photo-zips-"));
  storage = createLocalScanPhotoZipStorage(directory);
});
after(() => rm(directory, { recursive: true, force: true }));

function readZipWithPython(path: string): Record<string, string> {
  const script =
    "import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({i.filename:[z.read(i).decode(),list(i.date_time)] for i in z.infolist()}))";
  return JSON.parse(execFileSync("python3", ["-I", "-c", script, path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
}

async function bytesOf(body: AsyncIterable<Uint8Array>): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of body) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function file(name: string, content: string) {
  return { name, body: Buffer.from(content), modifiedAt };
}

test("a ZIP written in parts opens as one ZIP with every photo", async () => {
  await writeScanPhotoZipPart(target, 0, 2, [file("1 Pikachu.jpg", "one"), file("2 Flabébé.jpg", "two")], storage);
  await writeScanPhotoZipPart(target, 2, 1, [], storage);
  await writeScanPhotoZipPart(target, 3, 1, [file("4 Fury Sliver.jpg", "stale")], storage);
  await writeScanPhotoZipPart(target, 3, 1, [file("4 Fury Sliver.jpg", "four")], storage);
  await completeScanPhotoZip(target, { fileName: "Box photos.zip", startedByUserId: "user-1", totalCount: 4 }, storage);
  const zip = await openScanPhotoZip(target, storage);
  assert.ok(zip);
  const bytes = await bytesOf(zip.body);
  assert.equal(bytes.length, zip.byteLength);
  const path = join(directory, "whole.zip");
  await writeFile(path, bytes);
  const time = [2026, 5, 4, 10, 20, 30];
  assert.deepEqual(readZipWithPython(path), {
    "1 Pikachu.jpg": ["one", time],
    "2 Flabébé.jpg": ["two", time],
    "4 Fury Sliver.jpg": ["four", time],
  });
});

test("a ZIP with a missing part is never offered", async () => {
  const incomplete = { ...target, guid: "6f1f5ac8-60dc-4a4c-8a3f-3a0c2f2f0002" };
  await writeScanPhotoZipPart(incomplete, 0, 1, [file("1.jpg", "one")], storage);
  const details = { fileName: "x.zip", startedByUserId: "user-1", totalCount: 3 };
  await assert.rejects(completeScanPhotoZip(incomplete, details, storage), /missing the part at 1/);
  assert.equal(await openScanPhotoZip(incomplete, storage), null);
});

test("only the person who made a ZIP can download it", async () => {
  assert.equal((await findScanPhotoZipFor(target, "user-1", storage))?.fileName, "Box photos.zip");
  assert.equal(await findScanPhotoZipFor(target, "user-2", storage), null);
  assert.equal(await findScanPhotoZipFor({ ...target, orgId: "org-2" }, "user-1", storage), null);
});

test("a download link only opens the ZIP it was made for", () => {
  const ticket = new URL(createScanPhotoZipDownloadPath(target), "http://mault.test").searchParams.get("ticket");
  assert.ok(ticket);
  assert.deepEqual(scanPhotoZipTargetForTicket(target.guid, ticket), target);
  assert.equal(scanPhotoZipTargetForTicket("6f1f5ac8-60dc-4a4c-8a3f-3a0c2f2f0002", ticket), null);
  assert.equal(scanPhotoZipTargetForTicket(target.guid, "made-up"), null);
  assert.equal(scanPhotoZipTargetForTicket(target.guid, undefined), null);
});

test("more than 65,535 photos need and get ZIP64 records", async () => {
  const { body, entries } = buildZipPart(Array.from({ length: 65_536 }, (_, index) => file(`${index}.jpg`, "x")));
  const path = join(directory, "large.zip");
  await writeFile(path, Buffer.concat([body, buildZipDirectory(entries, body.length)]));
  assert.equal(Object.keys(readZipWithPython(path)).length, 65_536);
});

test("photos past 4 GB keep their exact position", () => {
  const offset = 5_000_000_000;
  const [entry] = buildZipPart([file("far.jpg", "x")]).entries;
  const zipDirectory = buildZipDirectory([{ ...entry, offset }], offset + 100);
  assert.equal(zipDirectory.readUInt32LE(42), 0xffffffff);
  assert.equal(zipDirectory.readBigUInt64LE(46 + "far.jpg".length + 4), BigInt(offset));
  const end = zipDirectory.indexOf(Buffer.from([0x50, 0x4b, 0x06, 0x06]));
  assert.equal(zipDirectory.readBigUInt64LE(end + 48), BigInt(offset + 100));
});

test("ZIPs are removed after a week", async () => {
  const eightDaysAgo = new Date(Date.now() - 8 * 86_400_000);
  const kept = (await storage.list("photo-zips/")).length;
  const oldPath = join(directory, "photo-zips/org-1/old/part-00000000.bin");
  await storage.write("photo-zips/org-1/old/part-00000000.bin", Buffer.from("old"));
  await utimes(oldPath, eightDaysAgo, eightDaysAgo);
  assert.equal(await removeExpiredScanPhotoZips(storage), 1);
  assert.equal((await storage.list("photo-zips/")).length, kept);
  await assert.rejects(readFile(oldPath));
});

test("file names say which card it is and are safe on every system", () => {
  const card = {
    position: 7,
    cardCount: 1200,
    cardName: "Fire // Ice: \"Test\"?",
    setCode: "mh2",
    collectorNumber: "290",
    isFoil: true,
    isBack: false,
  };
  assert.equal(scanPhotoFileName(card), "0007 Fire Ice Test (MH2 290) foil.jpg");
  assert.equal(
    scanPhotoFileName({ ...card, cardName: null, setCode: null, collectorNumber: null, isFoil: false, isBack: true }),
    "0007 card back.jpg",
  );
  assert.equal(scanPhotoZipFileName("Box: 1/2"), "Box 1 2 photos.zip");
  assert.equal(scanPhotoZipFileName(""), "photos.zip");
});

test("the free plan doesn't include photo ZIPs and every paid plan does", () => {
  const plans = defaultPlanConfig();
  assert.equal(plans.free.features.scanPhotoZips, false);
  for (const plan of ["enthusiast", "business", "legacyBusiness"] as const)
    assert.equal(plans[plan].features.scanPhotoZips, true);
  assert.equal(PLAN_KEY_RELEASE_FLAGS.scanPhotoZips, "scanPhotoZips");
});

test("photo ZIPs are offered with their flag and locked without the plan", () => {
  const featureFlags = { scanPhotoZips: true, queuedOperations: true, backgroundBulkActions: true };
  assert.deepEqual(scanPhotoZipAccess({ plan: "free", featureFlags, scanPhotoZips: false } as BillingStatus), {
    isOffered: true,
    isPlanLocked: true,
  });
  assert.equal(scanPhotoZipAccess({ featureFlags: { scanPhotoZips: true } } as BillingStatus).isOffered, false);
  assert.equal(scanPhotoZipAccess(undefined).isOffered, false);
});

test("a finished photo ZIP offers a download instead of a page to open", () => {
  const job = { kind: "scanPhotoZip" as const, action: null, subjectGuid: "s", targetGuid: null, hasFailed: false };
  assert.equal(bulkJobDestination(job), null);
  assert.equal(hasScanPhotoZipDownload(job), true);
  assert.equal(hasScanPhotoZipDownload({ ...job, hasFailed: true }), false);
});
