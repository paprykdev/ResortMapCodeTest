# API contract

The REST API the frontend uses for all its data. There are two endpoints, no auth (knowing the room number and guest name is enough, B19), and JSON in and out. IDs like B12 refer to [TEST.md](TEST.md).

Status: implemented in [server/app.ts](../server/app.ts) and tested by B7–B24 in `server/app.test.ts`.

## `GET /api/map`

Returns the map grid and whether each cabana is free (B7–B9, B11).

```json
200 OK
{
  "width": 20,
  "height": 19,
  "rows": [
    "....................",
    ".c....c....c......c.",
    "..."
  ],
  "cabanas": [
    { "id": "11-3", "row": 11, "col": 3, "available": true },
    { "id": "11-4", "row": 11, "col": 4, "available": false }
  ]
}
```

- `rows` holds the ASCII map as it is, one string per row, using `W` (cabana), `p` (pool), `#` (path), `c` (chalet) and `.` (empty). The tile at a cell is `rows[row][col]`, with `row` and `col` counted from 0.
- `cabanas` lists every `W`. Each cabana's `id` is `"<row>-<col>"`, which stays the same for a given map file.
- The response doesn't say who booked a cabana. Guest names stay private, so the map only shows whether each cabana is booked.
- The frontend picks each path tile's `arrow*` image and rotation from the neighboring `#` cells (F13). The API only sends the raw map.

## `POST /api/bookings`

Books one cabana (B10).

Request:

```json
{ "cabanaId": "11-3", "room": "101", "guestName": "Alice Smith" }
```

Response:

```json
201 Created
{ "cabanaId": "11-3", "room": "101", "guestName": "Alice Smith" }
```

- `room` and `guestName` are trimmed, and the name is compared ignoring case (B20, B21).
- The response gives the guest name as `bookings.json` spells it, so the confirmation shows "Alice Smith" even if the guest typed "alice smith".
- Bookings are kept in memory and reset when the server restarts (B18).

## Errors

Every error has the same shape. `message` is a short sentence the UI can show unchanged (B17):

```json
{ "error": { "code": "CABANA_UNAVAILABLE", "message": "This cabana is already booked." } }
```

| Status | `code` | When | Tests |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | The body isn't valid JSON, or `cabanaId`, `room` or `guestName` is missing or blank after trimming | B15 |
| 404 | `CABANA_NOT_FOUND` | No cell has that ID, or the cell isn't a `W` | B16 |
| 409 | `CABANA_UNAVAILABLE` | The cabana is already booked | B12, F12 |
| 422 | `GUEST_NOT_FOUND` | The room and name don't match a guest: the room doesn't exist, or the name belongs to someone else | B13, B14, F11 |
| 409 | `GUEST_ALREADY_BOOKED` | This guest already has a cabana | B22, B23, F14 |

Checks run in this order: `VALIDATION_ERROR`, `CABANA_NOT_FOUND`, `CABANA_UNAVAILABLE`, `GUEST_NOT_FOUND`, `GUEST_ALREADY_BOOKED`. The availability check comes before the guest check, so someone who clicks a cabana that was just booked always sees "not available" (F12). The map already shows which cabanas are free, so answering this first reveals nothing new. A rejected request changes nothing (B24).

## Why it's shaped this way

- **422, not 401 or 403, for a wrong room or name.** 401 and 403 suggest a login, and there is none. 422 means the request was understood but its values don't match a guest.
- **Two 409s with different codes.** The status says "conflict", and `code` tells the frontend what to do next: refresh the map for `CABANA_UNAVAILABLE`, or keep the form open for `GUEST_ALREADY_BOOKED`.
- **Refetch after a conflict.** After `CABANA_UNAVAILABLE` the frontend calls `GET /api/map` again, so the map response stays the one source of truth.
- **Bad input files fail at startup.** An unknown map character or a malformed `bookings.json` stops the server with a clear message, so the API never needs an error code for it.
- **Left out:** looking up one cabana, listing bookings and cancelling a booking. The map response has everything the UI needs.
