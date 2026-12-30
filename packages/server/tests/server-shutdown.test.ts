import assert from "node:assert/strict";
import { createServer, get, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { createServerDrain } from "../src/lib/server-shutdown";

async function listen(respond: (path: string, response: ServerResponse) => void): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => respond(request.url ?? "", response));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

test("draining waits for an open request but not for a live stream", async () => {
  let finishSlowRequest = () => {};
  const { server, url } = await listen((path, response) => {
    if (path === "/stream") {
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.write(": open\n\n");
      return;
    }
    finishSlowRequest = () => response.end("saved");
  });
  const drain = createServerDrain(server, 5_000);
  await new Promise<void>((resolve) => get(`${url}/stream`, () => resolve()).on("error", () => {}));
  const slowAnswer = fetch(`${url}/slow`).then((response) => response.text());
  await new Promise((resolve) => setTimeout(resolve, 100));

  let isDrained = false;
  const draining = drain().then(() => (isDrained = true));
  await new Promise((resolve) => setTimeout(resolve, 250));
  assert.equal(isDrained, false);
  await assert.rejects(fetch(`${url}/new`));

  finishSlowRequest();
  assert.equal(await slowAnswer, "saved");
  await draining;
  server.closeAllConnections();
});

test("draining gives up after its deadline", async () => {
  const { server, url } = await listen(() => {});
  const drain = createServerDrain(server, 200);
  fetch(`${url}/stuck`).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 100));
  await drain();
  server.closeAllConnections();
});
