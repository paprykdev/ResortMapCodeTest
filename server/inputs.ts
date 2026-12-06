import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

export type Guest = { room: string; guestName: string };
export type CliOptions = { mapPath: string; bookingsPath: string; port: number };

export function parseCliArgs(argv: string[]): CliOptions {
  const { values } = parseArgs({
    args: argv,
    options: {
      map: { type: "string", default: "map.ascii" },
      bookings: { type: "string", default: "bookings.json" },
      port: { type: "string", default: "3000" },
    },
  });
  return { mapPath: values.map, bookingsPath: values.bookings, port: Number(values.port) };
}

export function loadInputs(paths: { mapPath: string; bookingsPath: string }) {
  const map = readFileSync(paths.mapPath, "utf8").split("\n").filter((row) => row !== "");
  const guests: Guest[] = JSON.parse(readFileSync(paths.bookingsPath, "utf8"));
  return { map, guests };
}
