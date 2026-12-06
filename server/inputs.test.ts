import { describe, expect, it } from "vitest";
import { loadInputs, parseCliArgs } from "./inputs.ts";

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

describe("startup and input files", () => {
  it("B1: --map loads the layout from that file", () => {
    const { map } = loadInputs(parseCliArgs(["--map", fixture("small-map.ascii")]));
    expect(map).toEqual([".W#", "pWc"]);
  });

  it("B2: without --map, falls back to ./map.ascii", () => {
    const { map } = loadInputs(parseCliArgs([]));
    expect(map).toHaveLength(19);
    expect(map[11]).toBe(".#.WWWWWWWWWWWWWW...");
  });

  it("B3: --bookings loads guests from that file", () => {
    const { guests } = loadInputs(parseCliArgs(["--bookings", fixture("small-bookings.json")]));
    expect(guests).toEqual([{ room: "901", guestName: "Test Guest" }]);
  });

  it("B4: without --bookings, falls back to ./bookings.json", () => {
    const { guests } = loadInputs(parseCliArgs([]));
    expect(guests).toHaveLength(100);
    expect(guests[0]).toEqual({ room: "101", guestName: "Alice Smith" });
  });

  it("B5: parses the provided map.ascii and bookings.json", () => {
    const { map, guests } = loadInputs(parseCliArgs(["--map", "map.ascii", "--bookings", "bookings.json"]));
    expect(map).toHaveLength(19);
    expect(map.every((row) => row.length === 20)).toBe(true);
    expect(new Set(map.join(""))).toEqual(new Set(["W", "p", "#", "c", "."]));
    expect(guests).toHaveLength(100);
    expect(guests).toContainEqual({ room: "520", guestName: "Wade Marshall" });
  });

  it("B25: a map character other than W, p, #, c or . stops startup with a clear message", () => {
    const options = parseCliArgs(["--map", fixture("bad-char-map.ascii")]);
    expect(() => loadInputs(options)).toThrow(/bad-char-map\.ascii: unknown map character "X" at row 2, column 3/);
  });

  it("B26: a bookings file that isn't valid JSON stops startup with a clear message", () => {
    const options = parseCliArgs(["--bookings", fixture("broken-bookings.json")]);
    expect(() => loadInputs(options)).toThrow(/broken-bookings\.json: not valid JSON/);
  });

  it("B26: a bookings file that isn't a list of { room, guestName } strings stops startup with a clear message", () => {
    const options = parseCliArgs(["--bookings", fixture("wrong-shape-bookings.json")]);
    expect(() => loadInputs(options)).toThrow(
      /wrong-shape-bookings\.json: entry 1 must be \{ "room": string, "guestName": string \}/,
    );
  });

  it("B26: a bookings file that isn't a list stops startup with a clear message", () => {
    const options = parseCliArgs(["--bookings", fixture("not-a-list-bookings.json")]);
    expect(() => loadInputs(options)).toThrow(/not-a-list-bookings\.json: must be a list of bookings/);
  });
});
