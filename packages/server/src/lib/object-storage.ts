import {
  CopyObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  MISSING_OBJECT_ERROR_NAMES,
  OBJECT_STORAGE_ENABLED,
  S3_DELETE_BATCH_SIZE,
  SCAN_IMAGE_BUCKET,
  SCAN_IMAGE_URL_EXPIRY_SECONDS,
} from "./constants/object-storage";
import type { ListedObject, ParsedDataUrl } from "./interfaces/object-storage";

let client: S3Client | null = null;

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: process.env.AWS_REGION,
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
  }
  return client;
}

export function parseDataUrl(dataUrl: string): ParsedDataUrl | null {
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(dataUrl);
  if (!match) return null;
  return { contentType: match[1], body: Buffer.from(match[2], "base64") };
}

export function toDataUrl(body: Buffer, contentType: string): string {
  return `data:${contentType};base64,${body.toString("base64")}`;
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: SCAN_IMAGE_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function getObject(key: string): Promise<Buffer> {
  const { Body } = await getClient().send(
    new GetObjectCommand({ Bucket: SCAN_IMAGE_BUCKET, Key: key }),
  );
  if (!Body) throw new Error(`Object ${key} has no body`);
  return Buffer.from(await Body.transformToByteArray());
}

export async function openObject(key: string): Promise<AsyncIterable<Uint8Array>> {
  const { Body } = await getClient().send(
    new GetObjectCommand({ Bucket: SCAN_IMAGE_BUCKET, Key: key }),
  );
  if (!Body) throw new Error(`Object ${key} has no body`);
  return Body as unknown as AsyncIterable<Uint8Array>;
}

export function isObjectMissingError(error: unknown): boolean {
  return error instanceof Error && MISSING_OBJECT_ERROR_NAMES.includes(error.name);
}

export async function copyObject(sourceKey: string, targetKey: string): Promise<void> {
  try {
    await getClient().send(
      new CopyObjectCommand({
        Bucket: SCAN_IMAGE_BUCKET,
        CopySource: encodeURI(`${SCAN_IMAGE_BUCKET}/${sourceKey}`),
        Key: targetKey,
      }),
    );
  } catch (error) {
    if (!isObjectMissingError(error)) throw error;
  }
}

export function presignObjectUrl(key: string): Promise<string> {
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({ Bucket: SCAN_IMAGE_BUCKET, Key: key }),
    { expiresIn: SCAN_IMAGE_URL_EXPIRY_SECONDS },
  );
}

async function deleteKeys(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += S3_DELETE_BATCH_SIZE) {
    await getClient().send(
      new DeleteObjectsCommand({
        Bucket: SCAN_IMAGE_BUCKET,
        Delete: {
          Objects: keys
            .slice(i, i + S3_DELETE_BATCH_SIZE)
            .map((Key) => ({ Key })),
          Quiet: true,
        },
      }),
    );
  }
}

export async function deleteObjectsAndWait(keys: (string | null)[]): Promise<number> {
  const present = keys.filter((key): key is string => !!key);
  if (!OBJECT_STORAGE_ENABLED || present.length === 0) return 0;
  await deleteKeys(present);
  return present.length;
}

export function deleteObjects(keys: (string | null)[]): void {
  deleteObjectsAndWait(keys).catch((err) =>
    console.error("[object-storage] delete failed:", err),
  );
}

async function* objectPages(prefix: string): AsyncGenerator<ListedObject[]> {
  let continuationToken: string | undefined;
  do {
    const page = await getClient().send(
      new ListObjectsV2Command({
        Bucket: SCAN_IMAGE_BUCKET,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    );
    yield (page.Contents ?? []).flatMap(({ Key, LastModified }) =>
      Key ? [{ key: Key, modifiedAt: LastModified ?? new Date() }] : [],
    );
    continuationToken = page.IsTruncated
      ? page.NextContinuationToken
      : undefined;
  } while (continuationToken);
}

export async function listObjects(prefix: string): Promise<ListedObject[]> {
  const objects: ListedObject[] = [];
  for await (const page of objectPages(prefix)) objects.push(...page);
  return objects;
}

async function deletePrefix(prefix: string): Promise<void> {
  for await (const page of objectPages(prefix)) {
    if (page.length > 0) await deleteKeys(page.map((object) => object.key));
  }
}

export function deleteObjectPrefix(prefix: string): void {
  if (!OBJECT_STORAGE_ENABLED) return;
  deletePrefix(prefix).catch((err) =>
    console.error(`[object-storage] delete of ${prefix} failed:`, err),
  );
}

export function orgObjectPrefix(orgId: string): string {
  return `orgs/${orgId}/`;
}
