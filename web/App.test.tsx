// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.tsx";

type ApiError = { status: number; code: string; message: string };

/**
 * Fakes the API in docs/API.md for the given rows. Cabanas listed in `booked` start out booked.
 * POST /api/bookings books the cabana, unless `rejectWith` gives an error to answer with instead.
 * Cabanas in `bookedElsewhere` look free at first, but someone else books them just before our request.
 */
function stubApi(
  rows: string[],
  { booked = [] as string[], bookedElsewhere = [] as string[], rejectWith = undefined as ApiError | undefined } = {},
) {
  const bookedIds = new Set(booked);
  const cabanas = () =>
    rows.flatMap((line, row) =>
      [...line].flatMap((tile, col) => {
        const id = `${row}-${col}`;
        return tile === "W" ? [{ id, row, col, available: !bookedIds.has(id) }] : [];
      }),
    );
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/map" && !init?.method) {
      return Response.json({ width: rows[0].length, height: rows.length, rows, cabanas: cabanas() });
    }
    if (url === "/api/bookings" && init?.method === "POST") {
      if (rejectWith) {
        const { status, code, message } = rejectWith;
        return Response.json({ error: { code, message } }, { status });
      }
      const body = JSON.parse(String(init.body));
      if (bookedElsewhere.includes(body.cabanaId)) {
        bookedIds.add(body.cabanaId);
        return Response.json(
          { error: { code: "CABANA_UNAVAILABLE", message: "This cabana is already booked." } },
          { status: 409 },
        );
      }
      bookedIds.add(body.cabanaId);
      return Response.json(body, { status: 201 });
    }
    throw new Error(`Unexpected request: ${init?.method ?? "GET"} ${url}`);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

/** What each cell in a row is called: its label, or the label of the cabana button inside it. */
const cellNames = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.getAttribute("aria-label") ?? within(cell).getByRole("button").getAttribute("aria-label"));

/** File name of the image drawn in a map cell. */
const tileImage = (cell: HTMLElement) => cell.querySelector("img")?.getAttribute("src")?.split("/").pop();

/** Path image and clockwise rotation in degrees, e.g. "arrowEnd 90". */
const pathTile = (cell: HTMLElement) => {
  const img = cell.querySelector("img")!;
  const degrees = Number(img.style.transform.match(/rotate\((-?\d+)deg\)/)?.[1] ?? 0);
  return `${tileImage(cell)!.replace(".png", "")} ${degrees}`;
};

/** Renders the map and returns pathTile() for every cell, row by row ("" for non-path cells). */
async function renderPathTiles(rows: string[]) {
  stubApi(rows);
  render(<App />);
  const map = await screen.findByRole("table", { name: "Resort map" });
  return within(map)
    .getAllByRole("row")
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => (cell.getAttribute("aria-label") === "Path" ? pathTile(cell) : "")),
    );
}

describe("map rendering", () => {
  it("F1, F3: draws the grid the API returns, tile by tile in order", async () => {
    stubApi(["W.#", "pcW"]);
    render(<App />);

    const map = await screen.findByRole("table", { name: "Resort map" });
    const rows = within(map).getAllByRole("row");
    expect(rows.map(cellNames)).toEqual([
      ["Cabana 0-0, available", "Empty", "Path"],
      ["Pool", "Chalet", "Cabana 1-2, available"],
    ]);
  });

  it("F2: each tile type shows its image from assets/", async () => {
    stubApi(["Wpc#."]);
    render(<App />);

    const cells = within(await screen.findByRole("row")).getAllByRole("cell");
    expect(cells.map(tileImage)).toEqual([
      "cabana.png",
      "pool.png",
      "houseChimney.png",
      "arrowStraight.png",
      "parchmentBasic.png",
    ]);
  });

  it("F4: booked cabanas look different from available ones", async () => {
    stubApi(["WW"], { booked: ["0-1"] });
    render(<App />);

    const available = await screen.findByRole("button", { name: "Cabana 0-0, available" });
    const booked = screen.getByRole("button", { name: "Cabana 0-1, booked" });
    expect(booked).toHaveClass("booked");
    expect(available).not.toHaveClass("booked");
  });

  describe("F13: path tiles follow their neighboring paths", () => {
    // Unrotated, the assets connect: end = down, straight = up+down,
    // corner = up+right, split = up+down+right, crossing = all four.
    it("F13: a plus shape has a crossing in the middle and an end on each arm", async () => {
      expect(await renderPathTiles([".#.", "###", ".#."])).toEqual([
        ["", "arrowEnd 0", ""],
        ["arrowEnd 270", "arrowCrossing 0", "arrowEnd 90"],
        ["", "arrowEnd 180", ""],
      ]);
    });

    it("F13: a ring has a corner in each corner and straights between them", async () => {
      expect(await renderPathTiles(["###", "#.#", "###"])).toEqual([
        ["arrowCornerSquare 90", "arrowStraight 90", "arrowCornerSquare 180"],
        ["arrowStraight 0", "", "arrowStraight 0"],
        ["arrowCornerSquare 0", "arrowStraight 90", "arrowCornerSquare 270"],
      ]);
    });

    it("F13: a tile with three neighbors is a split facing the odd one out", async () => {
      expect(await renderPathTiles(["#.", "##", "#."])).toEqual([
        ["arrowEnd 0", ""],
        ["arrowSplit 0", "arrowEnd 90"],
        ["arrowEnd 180", ""],
      ]);
      cleanup();
      expect(await renderPathTiles([".#.", "###"])).toEqual([
        ["", "arrowEnd 0", ""],
        ["arrowEnd 270", "arrowSplit 270", "arrowEnd 90"],
      ]);
    });
  });
});

describe("cabana interaction", () => {
  it("F5: clicking an available cabana opens a booking form for room number and guest name", async () => {
    stubApi(["W."]);
    render(<App />);

    await userEvent.click(await screen.findByRole("button", { name: "Cabana 0-0, available" }));

    const form = screen.getByRole("form", { name: "Book cabana 0-0" });
    expect(within(form).getByLabelText("Room number")).toHaveValue("");
    expect(within(form).getByLabelText("Guest name")).toHaveValue("");
    expect(within(form).getByRole("button", { name: "Book" })).toBeInTheDocument();
  });

  it("F6: clicking a booked cabana says it's not available and shows no form", async () => {
    stubApi(["W."], { booked: ["0-0"] });
    render(<App />);

    await userEvent.click(await screen.findByRole("button", { name: "Cabana 0-0, booked" }));

    expect(screen.getByRole("status")).toHaveTextContent("Cabana 0-0 is not available.");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("F7: clicking a tile that isn't a cabana changes nothing", async () => {
    stubApi(["Wp#c."]);
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Cabana 0-0, available" }));

    for (const name of ["Pool", "Path", "Chalet", "Empty"]) {
      await userEvent.click(screen.getByRole("cell", { name }));
    }

    expect(screen.getByRole("form", { name: "Book cabana 0-0" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

describe("booking flow", () => {
  async function fillAndSubmit(cabanaId: string, room: string, guestName: string) {
    await userEvent.click(await screen.findByRole("button", { name: `Cabana ${cabanaId}, available` }));
    const form = screen.getByRole("form", { name: `Book cabana ${cabanaId}` });
    await userEvent.type(within(form).getByLabelText("Room number"), room);
    await userEvent.type(within(form).getByLabelText("Guest name"), guestName);
    await userEvent.click(within(form).getByRole("button", { name: "Book" }));
  }

  it("F8: submitting the form books that cabana for the typed room and name", async () => {
    const fetch = stubApi(["WW"]);
    render(<App />);

    await fillAndSubmit("0-1", "101", "Alice Smith");

    const post = fetch.mock.calls.find(([url, init]) => url === "/api/bookings" && init?.method === "POST");
    expect(post?.[1]?.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
  });

  it("F9: a successful booking shows a confirmation and returns to the map", async () => {
    stubApi(["WW"]);
    render(<App />);

    await fillAndSubmit("0-1", "101", "Alice Smith");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Cabana 0-1 is booked for Alice Smith."),
    );
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Resort map" })).toBeInTheDocument();
  });

  it("F10: the booked cabana switches to the booked style without a reload", async () => {
    stubApi(["WW"]);
    render(<App />);

    await fillAndSubmit("0-1", "101", "Alice Smith");

    expect(await screen.findByRole("button", { name: "Cabana 0-1, booked" })).toHaveClass("booked");
    expect(screen.getByRole("button", { name: "Cabana 0-0, available" })).not.toHaveClass("booked");
  });

  it("F11: a wrong room or name shows the API's message and the cabana stays available", async () => {
    stubApi(["WW"], {
      rejectWith: { status: 422, code: "GUEST_NOT_FOUND", message: "No guest with that room number and name." },
    });
    render(<App />);

    await fillAndSubmit("0-1", "101", "Bob Jones");

    const form = screen.getByRole("form", { name: "Book cabana 0-1" });
    expect(await within(form).findByRole("alert")).toHaveTextContent("No guest with that room number and name.");
    expect(screen.getByRole("button", { name: "Cabana 0-1, available" })).not.toHaveClass("booked");
  });

  it("F12: a cabana someone else just booked says it's not available and the map updates", async () => {
    stubApi(["WW"], { bookedElsewhere: ["0-1"] });
    render(<App />);

    await fillAndSubmit("0-1", "101", "Alice Smith");

    expect(await screen.findByRole("button", { name: "Cabana 0-1, booked" })).toHaveClass("booked");
    expect(screen.getByRole("status")).toHaveTextContent("Cabana 0-1 is not available.");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("F14: a guest who already has a cabana sees the API's message in the form and the map stays the same", async () => {
    stubApi(["WW"], {
      booked: ["0-0"],
      rejectWith: { status: 409, code: "GUEST_ALREADY_BOOKED", message: "You already have a cabana booked." },
    });
    render(<App />);

    await fillAndSubmit("0-1", "101", "Alice Smith");

    const form = screen.getByRole("form", { name: "Book cabana 0-1" });
    expect(await within(form).findByRole("alert")).toHaveTextContent("You already have a cabana booked.");
    expect(screen.getByRole("button", { name: "Cabana 0-0, booked" })).toHaveClass("booked");
    expect(screen.getByRole("button", { name: "Cabana 0-1, available" })).not.toHaveClass("booked");
  });
});
