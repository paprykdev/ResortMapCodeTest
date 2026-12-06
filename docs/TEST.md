# Behaviors to test

Every behavior below traces to one sentence in [INSTRUCTIONS.md](INSTRUCTIONS.md), the original task README. IDs (B = backend, F = frontend) are stable: refer to them from test names, for example `it("B13: rejects unknown room")`.

## Decisions on what the instructions leave open

- **Name matching** ignores case and spaces around the name or room number.
- **One booking per guest** (room + name). A second attempt is rejected.
- **Path tiles** (`#`) pick their `arrow*` image and rotation from neighboring `#` cells. A lone path tile with no neighbors uses the straight tile.

## Backend

### Startup and input files

| # | Behavior | Instructions sentence |
|---|---|---|
| B1 | With `--map <path>`, the server loads the layout from that file. | "`--map <path-to-map>` (for the ASCII resort map; defaults to `map.ascii` in the working directory)" |
| B2 | Without `--map`, the server falls back to `./map.ascii`. | same as B1 |
| B3 | With `--bookings <path>`, the server loads guests from that file. | "`--bookings <path-to-bookings>` (for bookings and guest information; defaults to `bookings.json` in the working directory)" |
| B4 | Without `--bookings`, the server falls back to `./bookings.json`. | same as B3 |
| B5 | The parser reads the provided `map.ascii` and `bookings.json` correctly: grid size, each tile type, and `{ room, guestName }` entries. | "Be sure to use the provided example map (`map.ascii`) and bookings (`bookings.json`) files as the required format for your input files." |
| B6 | The single launch command passes `--map` and `--bookings` through to the backend. | "This starting command **must accept** the `--map <path>` and `--bookings <path>` arguments…" |
| B25 | A map file with a character other than `W`, `p`, `#`, `c` or `.` stops the server at startup with a clear message. | "Be sure to use the provided example map (`map.ascii`) and bookings (`bookings.json`) files as the required format for your input files." |
| B26 | A `bookings.json` that isn't valid JSON, or isn't a list of `{ room, guestName }` strings, stops the server at startup with a clear message. | same as B25 |
| B27 | The same process serves the built frontend at `/`, next to the API under `/api/*`. | "Provide a **single command** … that launches both backend and frontend together" |

B6 is tested by starting `./run.sh` as a real process.

### Map API

| # | Behavior | Instructions sentence |
|---|---|---|
| B7 | `GET` map returns the full grid with every tile typed as `W`, `p`, `#`, `c` or `.`. | "Provides a RESTful API that serves all information needed to display the interactive, bookable resort map…" |
| B8 | Each cabana in the response has an ID or coordinates and an availability flag. | "Map layout and cabana availability are rendered based on the API response." |
| B9 | All cabanas start out available (`bookings.json` has guests but no cabana bookings). | same as B8 |

### Booking logic

| # | Behavior | Instructions sentence |
|---|---|---|
| B10 | Booking an available cabana with a valid room and name succeeds. | "…and to handle cabana bookings." |
| B11 | After a successful booking, `GET` map shows that cabana as unavailable. | "Once a cabana is booked, update the map immediately to show that it is no longer available" |
| B12 | Booking an already-booked cabana is rejected. | "If the cabana is **unavailable**, display information that it's not available." |
| B13 | A room number that isn't in the guest list is rejected. | "Booking is only allowed if room number and name match a current guest (validated via API using the bookings file)." |
| B14 | A real room with a different guest's name is rejected (room 101 with "Bob Jones"). A name differing only in case or spacing is not rejected. | same as B13 |
| B15 | An empty or missing room or name returns a validation error. | same as B13 |
| B16 | Booking a cell that isn't a cabana, or doesn't exist, is rejected. | "When a guest clicks on a cabana (`W`)…" |
| B17 | Every error response carries a short, human-readable message, not just a status code. | "Errors (e.g. invalid room/name) should show a short, human-readable message." |
| B18 | Bookings are stored in memory: they hold across requests and reset on server restart. | "There is no need for persistent storage for cabana bookings—in-memory or session state on the backend is fine." |
| B19 | No auth token or header is needed. Room plus name is enough. | "No auth—assume that knowing room number and guest name is sufficient auth." |
| B20 | A name differing only in case is accepted ("alice smith", "ALICE SMITH" for room 101). | same as B13 |
| B21 | Spaces around the name or room number are ignored ("  Alice Smith " is accepted). | same as B13 |
| B22 | A guest who already has a cabana can't book a second one, and gets a short, readable error. | "Booking is only allowed if room number and name match a current guest…" (one booking per guest is a project decision) |
| B23 | The one-booking limit applies to the guest, not the typed name: after "Alice Smith" books, "alice smith" in room 101 is also rejected. | same as B22 |
| B24 | A rejected attempt doesn't count as a booking: after a failed try, the guest can still book. | "Errors (e.g. invalid room/name) should show a short, human-readable message." |

## Frontend

### Map rendering

| # | Behavior | Instructions sentence |
|---|---|---|
| F1 | The map is built from the API response, with nothing hardcoded (test with a mocked API). | "The frontend should rely entirely on a RESTful API for all data." |
| F2 | Each tile type uses the matching image from `assets/`: `cabana.png`, `pool.png`, `houseChimney.png`, the `arrow*` path tiles and the `parchmentBasic` background. | "Displays a visual map of the resort using tiles from `assets`." |
| F3 | The rendered grid matches the API's dimensions and tile order. | "Map layout and cabana availability are rendered based on the API response." |
| F4 | Available and booked cabanas look visibly different. | "…use a distinct visual style for booked cabanas" |
| F13 | Each path tile picks its image and rotation from neighboring path tiles: end (1 neighbor), straight or corner (2), split (3), crossing (4). | "Displays a visual map of the resort using tiles from `assets`." |

### Cabana interaction

| # | Behavior | Instructions sentence |
|---|---|---|
| F5 | Clicking an available cabana opens a booking form with room number and guest name fields. | "If the cabana is **available**, show a booking interface (1-step flow: prompt for room number and guest name)." |
| F6 | Clicking a booked cabana shows a "not available" message and no form. | "If the cabana is **unavailable**, display information that it's not available." |
| F7 | Clicking a tile that isn't a cabana does nothing. | "When a guest clicks on a cabana (`W`)…" |

### Booking flow

| # | Behavior | Instructions sentence |
|---|---|---|
| F8 | Submitting the form sends a booking request with the right cabana, room and name. | "Provides an interactive resort map and enables cabana booking." |
| F9 | A successful booking shows a confirmation, then returns to the map view. | "Show confirmation of booking and redirect back to map view." |
| F10 | After success, the booked cabana shows the booked style straight away, with no manual refresh. | "Once a cabana is booked, update the map immediately to show that it is no longer available" |
| F11 | If the API rejects a room or name, the error message appears and the cabana stays available. | "Errors (e.g. invalid room/name) should show a short, human-readable message." |
| F12 | If the cabana was booked by someone else in the meantime, the "not available" message appears and the map updates. | "The booking flow should end with a clear confirmation and the map visibly updated (booked cabana distinct)." |
| F14 | If a guest who already has a cabana tries to book another, the API's error appears in the form and the map doesn't change. | "Errors (e.g. invalid room/name) should show a short, human-readable message." |
