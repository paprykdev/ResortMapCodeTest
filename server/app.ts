import express from "express";
import type { ErrorRequestHandler, Response } from "express";
import type { Guest } from "./inputs.ts";

const errors = {
  VALIDATION_ERROR: [400, "Please enter a cabana, room number and guest name."],
  CABANA_NOT_FOUND: [404, "That cabana doesn't exist."],
  CABANA_UNAVAILABLE: [409, "This cabana is already booked."],
  GUEST_NOT_FOUND: [422, "No guest with that room number and name."],
  GUEST_ALREADY_BOOKED: [409, "You already have a cabana booked."],
} as const;

function sendError(res: Response, code: keyof typeof errors) {
  const [status, message] = errors[code];
  res.status(status).json({ error: { code, message } });
}

const isFilled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

/** `webDir`, when given, is the built frontend (dist/), served at / next to the API. */
export function createApp({ map, guests, webDir }: { map: string[]; guests: Guest[]; webDir?: string }) {
  const app = express();
  if (webDir) app.use(express.static(webDir));
  const bookedCabanas = new Set<string>();
  const guestsWithCabana = new Set<Guest>();
  const cabanaCells = map.flatMap((line, row) =>
    [...line].flatMap((tile, col) => (tile === "W" ? [{ id: `${row}-${col}`, row, col }] : [])),
  );
  const cabanaIds = new Set(cabanaCells.map((c) => c.id));

  app.get("/api/map", (_req, res) => {
    const cabanas = cabanaCells.map((c) => ({ ...c, available: !bookedCabanas.has(c.id) }));
    res.json({ width: map[0].length, height: map.length, rows: map, cabanas });
  });

  app.post("/api/bookings", express.json(), (req, res) => {
    const { cabanaId, room, guestName } = req.body ?? {};
    if (![cabanaId, room, guestName].every(isFilled)) {
      sendError(res, "VALIDATION_ERROR");
      return;
    }
    if (!cabanaIds.has(cabanaId)) {
      sendError(res, "CABANA_NOT_FOUND");
      return;
    }
    if (bookedCabanas.has(cabanaId)) {
      sendError(res, "CABANA_UNAVAILABLE");
      return;
    }
    const guest = guests.find(
      (g) => g.room === room.trim() && g.guestName.toLowerCase() === guestName.trim().toLowerCase(),
    );
    if (!guest) {
      sendError(res, "GUEST_NOT_FOUND");
      return;
    }
    if (guestsWithCabana.has(guest)) {
      sendError(res, "GUEST_ALREADY_BOOKED");
      return;
    }
    bookedCabanas.add(cabanaId);
    guestsWithCabana.add(guest);
    res.status(201).json({ cabanaId, room: guest.room, guestName: guest.guestName });
  });

  const onBadJson: ErrorRequestHandler = (_err, _req, res, _next) => {
    sendError(res, "VALIDATION_ERROR");
  };
  app.use(onBadJson);

  return app;
}
