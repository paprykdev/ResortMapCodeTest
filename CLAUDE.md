# Resort Map — Code Test

The task spec is [docs/INSTRUCTIONS.md](docs/INSTRUCTIONS.md) (the original task README). Stack: .NET and/or JavaScript/TypeScript only. Keep it simple.

## Layout

- Root holds only what must be there: `README.md`, `CLAUDE.md`, `.gitignore`, the default inputs `map.ascii` and `bookings.json` (read from the working directory), `assets/`, and the source code and entrypoint once they exist.
- Every other document goes in `docs/`: `INSTRUCTIONS.md` (task), `TEST.md` (test plan), `API.md` (API contract: endpoints, request and response shapes, error codes; the code follows it), `AI.md` (AI workflow log), `screenshot.png`. Put new docs there too, and update links when moving a file.

## Testing

- [docs/TEST.md](docs/TEST.md) lists every behavior to test, by ID: B1–B24 for the backend, F1–F14 for the frontend. Each ID traces to one sentence in docs/INSTRUCTIONS.md.
- Read it before writing or changing tests, and put the ID in each test name (for example `B13: rejects unknown room`).
- When a new behavior is agreed, add it there with the next free ID. Don't renumber existing IDs.

## README

[README.md](README.md) is the deliverable README for reviewers, written to the "Deliverables" section of docs/INSTRUCTIONS.md. After every feature, fill in or update its `TODO` sections (run command, API, tests, libraries, design decisions) so it matches the code. Never invent commands that don't exist yet.

## AI workflow log (required by docs/INSTRUCTIONS.md)

After every feature, before calling it done, add an entry to [docs/AI.md](docs/AI.md) in the same shape as the ones already there:
- the user's prompts for that feature, word for word;
- what the agent did and any decisions made;
- the number of prompts and roughly how many agent steps (tool calls) it took.

Never include personal details such as emails. Add new tools or setup changes to the "Tools and setup" section.

## Decided rules (docs/INSTRUCTIONS.md leaves these open)

- Guest name matching ignores case and spaces around the name or room number.
- One cabana booking per guest.
- Path (`#`) tiles pick their `arrow*` image and rotation from neighboring `#` cells.
