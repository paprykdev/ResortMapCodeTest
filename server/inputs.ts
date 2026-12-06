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
  map.forEach((row, r) => {
    [...row].forEach((char, c) => {
      if (!"Wp#c.".includes(char)) {
        throw new Error(`${paths.mapPath}: unknown map character "${char}" at row ${r + 1}, column ${c + 1}`);
      }
    });
  });
  const bookingsText = readFileSync(paths.bookingsPath, "utf8");
  let guests: Guest[];
  try {
    guests = JSON.parse(bookingsText);
  } catch (error) {
    throw new Error(`${paths.bookingsPath}: not valid JSON (${(error as Error).message})`);
  }
  if (!Array.isArray(guests)) {
    throw new Error(`${paths.bookingsPath}: must be a list of bookings`);
  }
  guests.forEach((guest, i) => {
    if (typeof guest?.room !== "string" || typeof guest?.guestName !== "string") {
      throw new Error(`${paths.bookingsPath}: entry ${i + 1} must be { "room": string, "guestName": string }`);
    }
  });
  return { map, guests };
}
