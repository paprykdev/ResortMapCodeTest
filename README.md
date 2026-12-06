# Resort Map — Cabana Booking

An interactive resort map where guests see which poolside cabanas are free and book one with their room number and name. A REST API serves the map and handles bookings; the frontend draws the map from the API's data.

The original task description is in [docs/INSTRUCTIONS.md](docs/INSTRUCTIONS.md).

![Map view](docs/screenshot.png)

<!-- TODO: add docs/screenshot.png of the running map view. -->

## Requirements

- Node.js 24 (LTS) with npm. Nothing else: the frontend and backend share one install.

## Run

One command starts both the backend and the frontend:

```bash
# TODO: single command, e.g. ./run.sh
```

Use other map or bookings files:

```bash
# TODO: e.g. ./run.sh --map ./map.ascii --bookings ./bookings.json
```

| Option | Default | Meaning |
|---|---|---|
| `--map <path>` | `map.ascii` in the working directory | ASCII resort map |
| `--bookings <path>` | `bookings.json` in the working directory | Guests (room number and name) |
| `--port <number>` | `3000` | Port to listen on (`0` picks a free one) |

Both files are checked at startup. A map character other than `W p # c .`, or a `bookings.json` that isn't a list of `{ "room": string, "guestName": string }`, stops the server with a message naming the file and the problem, for example `map.ascii: unknown map character "X" at row 2, column 3`.

Until the frontend and `./run.sh` exist, the backend alone starts with:

```bash
node server/main.ts --map ./map.ascii --bookings ./bookings.json
```

Then open <!-- TODO: frontend URL --> in a browser.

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

This runs every test with Vitest. So far that is the backend: `server/inputs.test.ts` (CLI options and input files), `server/app.test.ts` (the API through Supertest) and `server/main.test.ts` (starts the real server with `--map` and `--bookings`). Frontend tests will join the same command.

Every test traces to a behavior in [docs/TEST.md](docs/TEST.md), and each behavior traces to one sentence in the task description.

## Design decisions and trade-offs

<!-- TODO: one short paragraph once the build is done: why the API and UI are shaped as they are, and what was kept simple or skipped. Decided so far: -->

- **Plain in-memory state.** No database: bookings live in server memory, as the task allows.
- **No auth.** Room number plus guest name is the only check, as the task allows.
- **One booking per guest.** Keeps the rules simple and stops one guest from taking every cabana.
- **Forgiving name matching.** Case and surrounding spaces are ignored, so "alice smith" books for Alice Smith.

## Libraries

<!-- TODO: React, Vite and React Testing Library are chosen but not installed yet. -->

- **TypeScript.** One language for the server and the UI, which share the API types.
- **Express 5** (5.3). Small and widely known; two endpoints need nothing more. It also serves the built frontend, so one process and one port run the whole app.
- **React 19 + Vite.** The map is re-drawn from the API response after each booking; React keeps that simple, and Vite builds it with almost no config.
- **Vitest** (5.1). One test runner for backend and frontend.
- **Supertest** (7.3). Calls the Express app in tests without opening a real port.
- **React Testing Library + jsdom.** Tests the UI the way a guest uses it: click a cabana, fill in the form, read the message.

CLI options are parsed with Node's built-in `util.parseArgs`, so no extra library is needed.

## AI-assisted workflow

How AI tools were used, with the key prompts, is in [docs/AI.md](docs/AI.md).
