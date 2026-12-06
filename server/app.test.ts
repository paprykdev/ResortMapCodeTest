import request from "supertest";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.ts";

const map = ["#W.", "pWc", "W##"];
const guests = [
  { room: "101", guestName: "Alice Smith" },
  { room: "102", guestName: "Bob Jones" },
];

describe("GET /api/map", () => {
  it("B7: returns the full grid with every tile", async () => {
    const res = await request(createApp({ map, guests })).get("/api/map");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ width: 3, height: 3, rows: ["#W.", "pWc", "W##"] });
  });

  it("B8: lists every cabana with an id, coordinates and availability", async () => {
    const res = await request(createApp({ map, guests })).get("/api/map");
    expect(res.body.cabanas).toEqual([
      { id: "0-1", row: 0, col: 1, available: expect.any(Boolean) },
      { id: "1-1", row: 1, col: 1, available: expect.any(Boolean) },
      { id: "2-0", row: 2, col: 0, available: expect.any(Boolean) },
    ]);
  });

  it("B9: every cabana starts out available", async () => {
    const res = await request(createApp({ map, guests })).get("/api/map");
    expect(res.body.cabanas.map((c: { available: boolean }) => c.available)).toEqual([true, true, true]);
  });
});

describe("POST /api/bookings", () => {
  const book = (app: ReturnType<typeof createApp>, body: object) =>
    request(app).post("/api/bookings").send(body);

  it("B10: books an available cabana for a valid guest", async () => {
    const res = await book(createApp({ map, guests }), { cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
  });

  it("B11: a booked cabana shows as unavailable on the map", async () => {
    const app = createApp({ map, guests });
    await book(app, { cabanaId: "1-1", room: "101", guestName: "Alice Smith" });
    const res = await request(app).get("/api/map");
    expect(res.body.cabanas).toContainEqual({ id: "1-1", row: 1, col: 1, available: false });
    expect(res.body.cabanas).toContainEqual({ id: "0-1", row: 0, col: 1, available: true });
  });

  it("B12: rejects booking a cabana that is already booked", async () => {
    const app = createApp({ map, guests });
    await book(app, { cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    const res = await book(app, { cabanaId: "0-1", room: "102", guestName: "Bob Jones" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CABANA_UNAVAILABLE");
  });

  it("B13: rejects a room that isn't in the guest list", async () => {
    const res = await book(createApp({ map, guests }), { cabanaId: "0-1", room: "999", guestName: "Alice Smith" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("GUEST_NOT_FOUND");
  });

  it("B14: rejects a real room with a different guest's name", async () => {
    const res = await book(createApp({ map, guests }), { cabanaId: "0-1", room: "101", guestName: "Bob Jones" });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("GUEST_NOT_FOUND");
  });

  it.each([
    ["missing room", { cabanaId: "0-1", guestName: "Alice Smith" }],
    ["empty room", { cabanaId: "0-1", room: "", guestName: "Alice Smith" }],
    ["blank name", { cabanaId: "0-1", room: "101", guestName: "   " }],
    ["missing name", { cabanaId: "0-1", room: "101" }],
    ["missing cabanaId", { room: "101", guestName: "Alice Smith" }],
    ["non-string room", { cabanaId: "0-1", room: 101, guestName: "Alice Smith" }],
  ])("B15: returns a validation error for %s", async (_case, body) => {
    const res = await book(createApp({ map, guests }), body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("B15: returns a validation error for a body that isn't JSON", async () => {
    const res = await request(createApp({ map, guests }))
      .post("/api/bookings")
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it.each([
    ["a path tile", "0-0"],
    ["a pool tile", "1-0"],
    ["a cell outside the map", "9-9"],
    ["a malformed id", "abc"],
  ])("B16: rejects booking %s", async (_case, cabanaId) => {
    const res = await book(createApp({ map, guests }), { cabanaId, room: "101", guestName: "Alice Smith" });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("CABANA_NOT_FOUND");
  });

  it.each([
    ["VALIDATION_ERROR", { cabanaId: "0-1", room: "", guestName: "Alice Smith" }],
    ["CABANA_NOT_FOUND", { cabanaId: "0-0", room: "101", guestName: "Alice Smith" }],
    ["CABANA_UNAVAILABLE", { cabanaId: "1-1", room: "101", guestName: "Alice Smith" }],
    ["GUEST_NOT_FOUND", { cabanaId: "0-1", room: "999", guestName: "Alice Smith" }],
  ])("B17: %s carries a short, human-readable message", async (code, body) => {
    const app = createApp({ map, guests });
    await book(app, { cabanaId: "1-1", room: "102", guestName: "Bob Jones" });
    const res = await book(app, body);
    expect(res.body.error.code).toBe(code);
    expect(res.body.error.message).toMatch(/^[A-Z][^]{5,100}\.$/);
  });

  it("B18: bookings hold across requests and reset on restart", async () => {
    const first = createApp({ map, guests });
    await book(first, { cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    expect((await request(first).get("/api/map")).body.cabanas[0].available).toBe(false);

    const restarted = createApp({ map, guests });
    expect((await request(restarted).get("/api/map")).body.cabanas[0].available).toBe(true);
  });

  it("B19: needs no auth header or cookie, only room and name", async () => {
    const app = createApp({ map, guests });
    const res = await request(app)
      .post("/api/bookings")
      .unset("Authorization")
      .send({ cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    expect(res.status).toBe(201);
    expect((await request(app).get("/api/map")).status).toBe(200);
  });

  it.each(["alice smith", "ALICE SMITH", "aLiCe SmItH"])("B20: accepts the name typed as %j", async (guestName) => {
    const res = await book(createApp({ map, guests }), { cabanaId: "0-1", room: "101", guestName });
    expect(res.status).toBe(201);
    expect(res.body.guestName).toBe("Alice Smith");
  });

  it.each([
    ["name", { room: "101", guestName: "  Alice Smith " }],
    ["room", { room: " 101  ", guestName: "Alice Smith" }],
  ])("B21: ignores spaces around the %s", async (_case, body) => {
    const res = await book(createApp({ map, guests }), { cabanaId: "0-1", ...body });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
  });

  it("B22: a guest who already has a cabana can't book a second one", async () => {
    const app = createApp({ map, guests });
    await book(app, { cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    const res = await book(app, { cabanaId: "1-1", room: "101", guestName: "Alice Smith" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("GUEST_ALREADY_BOOKED");
    expect(res.body.error.message).toMatch(/^[A-Z][^]{5,100}\.$/);
  });

  it("B23: the one-booking limit applies to the guest, not the typed name", async () => {
    const app = createApp({ map, guests });
    await book(app, { cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    const res = await book(app, { cabanaId: "1-1", room: " 101", guestName: "alice smith " });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("GUEST_ALREADY_BOOKED");
  });

  it("B24: a rejected attempt doesn't count as a booking", async () => {
    const app = createApp({ map, guests });
    await book(app, { cabanaId: "0-1", room: "101", guestName: "Bob Jones" });
    await book(app, { cabanaId: "0-0", room: "101", guestName: "Alice Smith" });
    const res = await book(app, { cabanaId: "0-1", room: "101", guestName: "Alice Smith" });
    expect(res.status).toBe(201);
  });
});

describe("frontend", () => {
  const webDir = fileURLToPath(new URL("./fixtures/web", import.meta.url));

  it("B27: serves the built frontend at / next to the API", async () => {
    const app = createApp({ map, guests, webDir });

    const page = await request(app).get("/");
    expect(page.status).toBe(200);
    expect(page.type).toBe("text/html");
    expect(page.text).toContain("<title>Fixture UI</title>");

    const api = await request(app).get("/api/map");
    expect(api.body.rows).toEqual(map);
  });
});
