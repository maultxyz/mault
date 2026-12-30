import { describe, expect, it } from "vitest";
import { latestSessionInit, recordSessionInits } from "./session-init-registry";

describe("session init registry", () => {
  const sendInit = (stream: EventTarget, guid: string, data: string) =>
    stream.dispatchEvent(new MessageEvent(`session:${guid}:session_init`, { data }));

  it("records collections added to an open stream and keeps the ones still watched", () => {
    const stream = new EventTarget() as EventSource;
    recordSessionInits(stream, ["a"]);
    sendInit(stream, "a", "first");
    recordSessionInits(stream, ["a", "b"]);
    sendInit(stream, "b", "second");
    expect(latestSessionInit(stream, "a")).toBe("first");
    expect(latestSessionInit(stream, "b")).toBe("second");
  });

  it("forgets a collection that is no longer watched, so watching it again never shows old cards", () => {
    const stream = new EventTarget() as EventSource;
    recordSessionInits(stream, ["a"]);
    sendInit(stream, "a", "old");
    recordSessionInits(stream, []);
    recordSessionInits(stream, ["a"]);
    expect(latestSessionInit(stream, "a")).toBeUndefined();
    sendInit(stream, "a", "new");
    expect(latestSessionInit(stream, "a")).toBe("new");
  });
});
