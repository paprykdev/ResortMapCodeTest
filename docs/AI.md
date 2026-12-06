# AI-assisted workflow

## Tools and setup

- **Agent:** Claude Code, in the Claude desktop app (Code tab).
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`).
- **Project context:** [CLAUDE.md](../CLAUDE.md) is loaded into every session. It points to the test plan in [docs/TEST.md](TEST.md), records rules decided along the way, and asks the agent to update this file after every feature.
- **Skills:** `/tdd`, a personal Claude Code skill for test-first work: tests at agreed seams only, red before green, one behavior per cycle.
- **Approach:** plan first, code later. The agent first turns the task README (now `INSTRUCTIONS.md`) into a list of behaviors to test, I settle the open questions, and only then does implementation start.

## Log

Each entry covers one stage: the prompts I typed (word for word), what the agent did, and how many prompts and agent steps (tool calls) it took.

### 1. Test plan from the README

**Prompts (4):**

1. > Based on README.md list the behaviors to be tested (backend and frontend), with each one referencing to one sentence from README. Don't write any code yet.
2. > yes ignore cases, this supposed to be simple app, so one booking per guest, yes
3. > save this tests into docs/TEST.md and save reference to CLAUDE for other sessions
4. > based on README document my prompts in AI.md and save to CLAUDE that it should be done after every feat

**What happened:**

- The agent read `README.md`, `map.ascii`, `bookings.json` and the `assets/` list, then proposed 31 behaviors, each tied to one README sentence. It ended with three open questions: should name matching ignore case, may a guest book more than one cabana, and should path tiles be oriented by their neighbors.
- My answers became project rules: names match ignoring case and spaces, one booking per guest, path tiles oriented by neighbors. That added seven behaviors (38 in total).
- The agent wrote [docs/TEST.md](TEST.md) with stable IDs (B1–B24 backend, F1–F14 frontend) and created [CLAUDE.md](../CLAUDE.md) so later sessions pick up the plan and the rules.
- The agent wrote this file and added the "update AI.md after every feature" rule to CLAUDE.md.

**Steps:** 4 prompts, about 10 agent steps. No code written yet.

### 2. Repository setup and README

**Prompts (3):**

1. > i'll init it on my own
2. > make .gitignore
3. > move README.md into INSTRUCIONS.md and create README according to INSTRUCTIONS

**What happened:**

- I'm setting up git myself; the agent created a `.gitignore` covering macOS, editors, Node/TypeScript, .NET, `.env` files and Claude Code local settings.
- The task README was renamed to `INSTRUCTIONS.md`, and links in CLAUDE.md, docs/TEST.md and this file now point to it.
- The agent wrote a new [README.md](../README.md) following the "Deliverables" section: how to run (with `--map` and `--bookings`), how to use, API, tests, design decisions, libraries, and a link here. Parts that depend on the unchosen stack are marked `TODO` instead of guessed.
- CLAUDE.md now tells every session to fill in the README's `TODO` parts after each feature.

**Steps:** 3 prompts, about 8 agent steps. No code written yet.

### 3. Tidy up the file layout

**Prompts (2):**

1. > let's keep it organized what we can move goes to DOCS and rename references
2. > in readme u didn't changed path

**What happened:**

- `INSTRUCTIONS.md` and `AI.md` moved into `docs/`, next to `TEST.md`. The future screenshot path is now `docs/screenshot.png`.
- `README.md` and `CLAUDE.md` stayed at the root: reviewers look for the README there, and Claude Code only loads CLAUDE.md from the root. `map.ascii` and `bookings.json` stayed too, because the defaults read them from the working directory.
- All links in README.md, CLAUDE.md, docs/AI.md and docs/TEST.md were updated and checked. After my follow-up, the visible link text also shows the full `docs/...` path, not just the file name.
- CLAUDE.md got a "Layout" section: only required files at the root, all other docs in `docs/`.

**Steps:** 2 prompts, about 8 agent steps. No code written yet.

### 4. API contract

**Prompts (2):**

1. > Propose API contract (endpoints, req/res, error codes). Don't implement anything yet.
2. > Yes, record it

**What happened:**

- The agent read `docs/INSTRUCTIONS.md`, `docs/TEST.md`, the README, `map.ascii`, `bookings.json` and the `assets/` list, then proposed two endpoints: `GET /api/map` and `POST /api/bookings`.
- Decisions: the map comes back as raw ASCII `rows` plus a `cabanas` list (IDs are `"<row>-<col>"`, each with an `available` flag); who booked a cabana stays private; the frontend works out how path tiles look; all errors share one `{ error: { code, message } }` shape.
- Error codes: 400 `VALIDATION_ERROR`, 404 `CABANA_NOT_FOUND`, 409 `CABANA_UNAVAILABLE`, 422 `GUEST_NOT_FOUND` (422 rather than 401/403, since there is no login), 409 `GUEST_ALREADY_BOOKED`. Cabana availability is checked before the guest, so a cabana someone else just booked always shows "not available".
- The contract went into [docs/API.md](API.md). The README's API section now summarizes it, and CLAUDE.md lists the new doc.

**Steps:** 2 prompts, about 9 agent steps. No code written yet.

### 5. Choosing the stack

**Prompts (2):**

1. > Pick the stack and don't implement anything yet
2. > Yes, record it

**What happened:**

- The agent read `docs/INSTRUCTIONS.md`, `docs/API.md`, `docs/TEST.md`, the README, the input files and the `assets/` list, then recommended TypeScript on Node.js 24 LTS: Express 5 for the API, React 19 + Vite for the map, and Vitest (with Supertest and React Testing Library) for all tests.
- Decisions: one Express process serves both `/api/*` and the built frontend, so there is no CORS and only one URL; one `package.json` at the root, with `server/` and `web/`; CLI options parsed with Node's built-in `util.parseArgs`; the server's TypeScript runs directly on Node with no build step.
- The entrypoint will be `./run.sh --map <path> --bookings <path>`, a thin wrapper around `npm start -- …`, because reviewers easily forget npm's `--`.
- Rejected: a .NET backend (two toolchains for no gain), Next.js (hides the plain REST API), vanilla TypeScript (manual DOM updates after a booking, weaker UI tests).
- The stack went into a new "Stack" section in CLAUDE.md. The README's Requirements and Libraries sections are filled in; its run and test commands stay `TODO` until they exist.

**Steps:** 2 prompts, about 8 agent steps. No code written yet.

### 6. Backend, test first

**Prompts (3):**

1. > /tdd Backend: for each behavior on the list, write the test first, run it, and show what fails (red). Only then write minimum amount of code needed to make it pass (green). One behavior at a time.
2. My answers to the agent's two questions: test seams "A + B + C", and a new branch `feat/backend`.
3. > record everything

**What happened:**

- `/tdd` is a personal Claude Code skill: red before green, one behavior per cycle, tests only at seams agreed up front.
- Before writing any test, the agent proposed three seams and I accepted all three: (A) the HTTP API through Supertest on `createApp({ map, guests })` for B7–B24, (B) `parseCliArgs` + `loadInputs` for B1–B5, (C) one test that starts `node server/main.ts --map … --bookings … --port 0` as a real process for B6.
- Setup: root `package.json` (`"type": "module"`, `npm test` runs `vitest run`), Express 5, Vitest, Supertest, TypeScript, and a `tsconfig.json` with `erasableSyntaxOnly` so the `.ts` files run directly on Node 24.
- Each behavior went red, then green with the least code. Some behaviors were already met by earlier code and passed on the first run (B5, B9, B18, B19, B23, B24). For each of those the agent briefly broke the code, showed the test going red, and restored it. Example: moving the bookings set to module scope makes B18 fail.
- Decisions made along the way: the one-booking limit is keyed on the matched guest record, not the typed text (B23); errors share one `sendError` helper with a fixed message per code; `--port` was added for the B6 test (default 3000).
- Result: `server/inputs.ts`, `server/app.ts`, `server/main.ts`, 39 passing tests, and a clean `tsc`. The README's Tests and API sections are filled in.

- After the loop, I asked the agent to record what was left open. It added B25 and B26 to [docs/TEST.md](TEST.md): bad input files stop the server at startup, as docs/API.md already says, but nothing enforced that yet. It also noted that B6 starts `server/main.ts` until `./run.sh` exists, and updated the B-range in CLAUDE.md.

**Open after this stage:**

- B25 and B26 (startup checks on the input files) are planned, not built.
- The handler for a body that isn't valid JSON turns any request error into a 400 `VALIDATION_ERROR`; a too-large body, for example, should get its own error. To tidy in review.
- B6 should run `./run.sh` once the frontend and the wrapper exist.

**Steps:** 3 prompts, about 55 agent steps.
