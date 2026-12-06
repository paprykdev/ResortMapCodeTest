import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
let server: ReturnType<typeof spawn> | undefined;

afterEach(() => {
  server?.kill();
});

async function start(args: string[]): Promise<string> {
  server = spawn(process.execPath, [here("./main.ts"), ...args]);
  let output = "";
  for await (const chunk of server.stdout!) {
    output += chunk;
    const url = output.match(/http:\/\/localhost:\d+/)?.[0];
    if (url) return url;
  }
  const [code] = await once(server, "exit");
  throw new Error(`server exited with ${code}: ${output}`);
}

describe("launch command", () => {
  it("B6: passes --map and --bookings through to the backend", async () => {
    const url = await start([
      "--map", here("./fixtures/small-map.ascii"),
      "--bookings", here("./fixtures/small-bookings.json"),
      "--port", "0",
    ]);
    const map = await (await fetch(`${url}/api/map`)).json();
    expect(map.rows).toEqual([".W#", "pWc"]);

    const booking = await fetch(`${url}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cabanaId: "0-1", room: "901", guestName: "Test Guest" }),
    });
    expect(booking.status).toBe(201);
  });
});
