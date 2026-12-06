// Shapes from docs/API.md.
export type Cabana = { id: string; row: number; col: number; available: boolean };
export type ResortMap = { width: number; height: number; rows: string[]; cabanas: Cabana[] };

export async function getMap(): Promise<ResortMap> {
  const res = await fetch("/api/map");
  return res.json();
}

/** An error answer from the API: `code` says what went wrong, `message` is shown to the guest as is. */
export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export type Booking = { cabanaId: string; room: string; guestName: string };

/**
 * Books a cabana and returns the booking as the server stored it (guest name spelled as in bookings.json).
 * Throws ApiError when the API rejects it.
 */
export async function bookCabana(booking: Booking): Promise<Booking> {
  const res = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(booking),
  });
  const body = await res.json();
  if (!res.ok) throw new ApiError(body.error.code, body.error.message);
  return body;
}
