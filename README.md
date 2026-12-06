# Resort Map — Cabana Booking

An interactive resort map where guests see which poolside cabanas are free and book one with their room number and name. A REST API serves the map and handles bookings; the frontend draws the map from the API's data.

The original task description is in [docs/INSTRUCTIONS.md](docs/INSTRUCTIONS.md).

![Map view](docs/screenshot.png)

<!-- TODO: add docs/screenshot.png of the running map view. -->

## Requirements

- Node.js 24 (LTS) with npm. Nothing else: the frontend and backend share one install.

## Run

From the project root, one command starts the backend and the frontend together:

```bash
./run.sh
```

It installs dependencies on the first run, builds the frontend into `dist/`, then starts one server for the UI and the API. Open <http://localhost:3000>.

Use other map or bookings files:

```bash
./run.sh --map ./map.ascii --bookings ./bookings.json
```

| Option | Default | Meaning |
|---|---|---|
| `--map <path>` | `map.ascii` in the working directory | ASCII resort map |
| `--bookings <path>` | `bookings.json` in the working directory | Guests (room number and name) |
| `--port <number>` | `3000` | Port to listen on (`0` picks a free one) |

Both files are checked at startup. A map character other than `W p # c .`, or a `bookings.json` that isn't a list of `{ "room": string, "guestName": string }`, stops the server with a message naming the file and the problem, for example `map.ascii: unknown map character "X" at row 2, column 3`.

`./run.sh` is a thin wrapper around `npm start`, which needs `--` before the options: `npm start -- --map ./map.ascii`.

## Use

1. The map shows the resort: cabanas, pool, paths, chalets and empty space.
2. Click a cabana:
   - **Available:** enter your room number and name, then book. You get a confirmation and the map shows the cabana as booked.
   - **Booked:** you see that it isn't available.
3. If the room number and name don't match a current guest, a short error message explains why.

Booking rules:
- Name matching ignores case and spaces around the name or room number.
- Each guest can book one cabana.
- Bookings are kept in memory and reset when the server restarts.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/map` | Map grid (`rows` of `W p # c .`) and the list of cabanas, each with an `available` flag |
| POST | `/api/bookings` | Book a cabana with `{ cabanaId, room, guestName }`. Returns 201 |

Errors come back as `{ "error": { "code", "message" } }`, where `message` is short enough to show to the guest:

| Status | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing or blank field, or the body isn't valid JSON |
| 404 | `CABANA_NOT_FOUND` | No cabana with that ID |
| 409 | `CABANA_UNAVAILABLE` | The cabana is already booked |
| 422 | `GUEST_NOT_FOUND` | The room and name don't match a guest |
| 409 | `GUEST_ALREADY_BOOKED` | This guest already has a cabana |

Full contract with examples: [docs/API.md](docs/API.md).

## Tests

```bash
npm test
```

This runs every test with Vitest:

- **Backend:** `server/inputs.test.ts` (CLI options and input files), `server/app.test.ts` (the API and the served UI through Supertest) and `server/main.test.ts` (starts `./run.sh` with `--map` and `--bookings`, then calls the API and loads the page).
- **Frontend:** `web/App.test.tsx` renders the whole app in jsdom with only `fetch` faked, then acts like a guest: clicks a cabana, types a room and name, submits, and reads the confirmation, the error or the updated map. The fake answers like [docs/API.md](docs/API.md), including a cabana someone else books while the form is open.

Every test traces to a behavior in [docs/TEST.md](docs/TEST.md), and each behavior traces to one sentence in the task description.

## Design decisions and trade-offs

The API stays small: one call returns the raw ASCII map plus each cabana's availability, and one call books a cabana. The UI does all the drawing, including how path tiles join up, and fetches the map again after every booking attempt, so the server stays the one source of truth. Every error carries a code the UI can act on and a message it shows as is. One Node process serves both the API and the built UI, so there is one command, one port and no CORS. Kept simple or skipped on purpose: no database, no login, no cancelling or listing bookings, no live updates from other guests (a cabana someone else just booked shows up when you try it), and no router or state library.

- **Plain in-memory state.** No database: bookings live in server memory, as the task allows.
- **No auth.** Room number plus guest name is the only check, as the task allows.
- **One booking per guest.** Keeps the rules simple and stops one guest from taking every cabana.
- **Forgiving name matching.** Case and surrounding spaces are ignored, so "alice smith" books for Alice Smith.
- **The map response is the one source of truth.** After a booking, or after "already booked", the UI fetches `GET /api/map` again instead of patching its own copy.
- **Path tiles are worked out in the UI.** The API sends the raw map; the UI picks each path tile's image and rotation from its neighboring paths.
- **An accessible map.** The map is a grid of cells and each cabana is a button named like "Cabana 11-3, available", so it works with a keyboard and a screen reader, and the tests find things the way a guest does.

## Libraries

- **TypeScript.** One language for the server and the UI, which share the API types.
- **Express 5** (5.3). Small and widely known; two endpoints need nothing more. It also serves the built frontend, so one process and one port run the whole app.
- **React 19 + Vite** (React 19.3, Vite 8.4). The map is re-drawn from the API response after each booking; React keeps that simple, and Vite builds it with almost no config.
- **Vitest** (5.1). One test runner for backend and frontend.
- **Supertest** (7.3). Calls the Express app in tests without opening a real port.
- **React Testing Library + user-event + jest-dom, on jsdom.** Tests the UI the way a guest uses it: click a cabana, fill in the form, read the message.

CLI options are parsed with Node's built-in `util.parseArgs`, so no extra library is needed.

## AI-assisted workflow

How AI tools were used, with the key prompts, is in [docs/AI.md](docs/AI.md).
