# AI-assisted workflow

## Tools and setup

- **Agent:** Claude Code, in the Claude desktop app (Code tab).
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`).
- **Project context:** [CLAUDE.md](../CLAUDE.md) is loaded into every session. It points to the test plan in [docs/TEST.md](TEST.md), records rules decided along the way, and asks the agent to update this file after every feature.
- **Browser check:** the Claude desktop app's built-in browser pane, started from `.claude/launch.json`, to try the running app.
- **Skills:** `/tdd`, Matt Pocock's Claude Code skill for test-first work, installed in my user skills: tests at agreed seams only, red before green, one behavior per cycle.
- **Approach:** plan first, code later. The agent first turns the task README (now `INSTRUCTIONS.md`) into a list of behaviors to test, I settle the open questions, and only then does implementation start.

## Log

Each entry covers one stage: the main prompts I typed (word for word; short steering messages such as "record it" are left out but counted), what the agent did, and how many prompts and agent steps (tool calls) it took.

### 1. Test plan from the README

**Main prompts:**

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

**Main prompts:**

1. > make .gitignore
2. > move README.md into INSTRUCIONS.md and create README according to INSTRUCTIONS

**What happened:**

- I'm setting up git myself; the agent created a `.gitignore` covering macOS, editors, Node/TypeScript, .NET, `.env` files and Claude Code local settings.
- The task README was renamed to `INSTRUCTIONS.md`, and links in CLAUDE.md, docs/TEST.md and this file now point to it.
- The agent wrote a new [README.md](../README.md) following the "Deliverables" section: how to run (with `--map` and `--bookings`), how to use, API, tests, design decisions, libraries, and a link here. Parts that depend on the unchosen stack are marked `TODO` instead of guessed.
- CLAUDE.md now tells every session to fill in the README's `TODO` parts after each feature.

**Steps:** 3 prompts, about 8 agent steps. No code written yet.

### 3. Tidy up the file layout

**Main prompts:**

1. > let's keep it organized what we can move goes to DOCS and rename references

**What happened:**

- `INSTRUCTIONS.md` and `AI.md` moved into `docs/`, next to `TEST.md`. The future screenshot path is now `docs/screenshot.png`.
- `README.md` and `CLAUDE.md` stayed at the root: reviewers look for the README there, and Claude Code only loads CLAUDE.md from the root. `map.ascii` and `bookings.json` stayed too, because the defaults read them from the working directory.
- All links in README.md, CLAUDE.md, docs/AI.md and docs/TEST.md were updated and checked. After my follow-up, the visible link text also shows the full `docs/...` path, not just the file name.
- CLAUDE.md got a "Layout" section: only required files at the root, all other docs in `docs/`.

**Steps:** 2 prompts, about 8 agent steps. No code written yet.

### 4. API contract

**Main prompts:**

1. > Propose API contract (endpoints, req/res, error codes). Don't implement anything yet.

**What happened:**

- The agent read `docs/INSTRUCTIONS.md`, `docs/TEST.md`, the README, `map.ascii`, `bookings.json` and the `assets/` list, then proposed two endpoints: `GET /api/map` and `POST /api/bookings`.
- Decisions: the map comes back as raw ASCII `rows` plus a `cabanas` list (IDs are `"<row>-<col>"`, each with an `available` flag); who booked a cabana stays private; the frontend works out how path tiles look; all errors share one `{ error: { code, message } }` shape.
- Error codes: 400 `VALIDATION_ERROR`, 404 `CABANA_NOT_FOUND`, 409 `CABANA_UNAVAILABLE`, 422 `GUEST_NOT_FOUND` (422 rather than 401/403, since there is no login), 409 `GUEST_ALREADY_BOOKED`. Cabana availability is checked before the guest, so a cabana someone else just booked always shows "not available".
- The contract went into [docs/API.md](API.md). The README's API section now summarizes it, and CLAUDE.md lists the new doc.

**Steps:** 2 prompts, about 9 agent steps. No code written yet.

### 5. Choosing the stack

**Main prompts:**

1. > Pick the stack and don't implement anything yet

**What happened:**

- The agent read `docs/INSTRUCTIONS.md`, `docs/API.md`, `docs/TEST.md`, the README, the input files and the `assets/` list, then recommended TypeScript on Node.js 24 LTS: Express 5 for the API, React 19 + Vite for the map, and Vitest (with Supertest and React Testing Library) for all tests.
- Decisions: one Express process serves both `/api/*` and the built frontend, so there is no CORS and only one URL; one `package.json` at the root, with `server/` and `web/`; CLI options parsed with Node's built-in `util.parseArgs`; the server's TypeScript runs directly on Node with no build step.
- The entrypoint will be `./run.sh --map <path> --bookings <path>`, a thin wrapper around `npm start -- …`, because reviewers easily forget npm's `--`.
- Rejected: a .NET backend (two toolchains for no gain), Next.js (hides the plain REST API), vanilla TypeScript (manual DOM updates after a booking, weaker UI tests).
- The stack went into a new "Stack" section in CLAUDE.md. The README's Requirements and Libraries sections are filled in; its run and test commands stay `TODO` until they exist.

**Steps:** 2 prompts, about 8 agent steps. No code written yet.

### 6. Backend, test first

**Main prompts:**

1. > /tdd Backend: for each behavior on the list, write the test first, run it, and show what fails (red). Only then write minimum amount of code needed to make it pass (green). One behavior at a time.
2. My answers to the agent's two questions: test seams "A + B + C", and a new branch `feat/backend`.

**What happened:**

- `/tdd` is Matt Pocock's Claude Code skill: red before green, one behavior per cycle, tests only at seams agreed up front.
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

### 7. Startup checks on the input files (B25, B26)

**Main prompts:**

1. > /tdd Read CLAUDE.md, docs/TEST.md and docs/API.md first. The backend is done (B1–B24, server/).
   >
   > Build B25 and B26 from docs/TEST.md: a bad map character or a malformed bookings.json stops the server at startup with a clear message. Test them at the existing parseCliArgs + loadInputs seam in server/inputs.test.ts.
   >
   > For each behavior: write the test first, run it, show what fails (red), then write the minimum code to make it pass (green). One behavior at a time. If a test passes on the first run, break the code briefly to show it can fail, then restore it.
   >
   > When done: remove "Not built yet" from B25/B26 in docs/TEST.md, update the README if needed, and add an AI.md entry as CLAUDE.md says. Don't commit; give me commit messages as "git add <files>" plus a message to copy.

**What happened:**

- The seam was set in the prompt (`parseCliArgs` + `loadInputs`), so no seam question this time. Each case got its own fixture in `server/fixtures/`.
- Four red → green cycles, each failing on the first run, so none needed the break-and-restore step:
  - **B25, unknown map character:** `loadInputs` accepted an `X`. Now it throws `<file>: unknown map character "X" at row 2, column 3`.
  - **B26, not valid JSON:** it already threw, but with the bare `JSON.parse` message and no file name. Now it throws `<file>: not valid JSON (<parser message>)`.
  - **B26, wrong entry shape:** a numeric `room` was accepted. Now it throws `<file>: entry 1 must be { "room": string, "guestName": string }`.
  - **B26, not a list:** a JSON object failed with `guests.forEach is not a function`. Now it throws `<file>: must be a list of bookings`.
- Decision: the `try` covers only `JSON.parse`, not the file read, so a missing file still shows Node's own "no such file" error instead of being called invalid JSON.
- Messages name the file and say what is wrong, but `server/main.ts` doesn't catch the error, so Node prints a stack trace around the message. The agent asked whether `main.ts` should print only the message and exit with code 1; I chose to leave it as is.
- Result: 43 passing tests and a clean `tsc`. B25 and B26 are marked as built in [docs/TEST.md](TEST.md), and the README's Run section says how bad input files are reported.

**Decided:** a bad input file stops the server with Node's default output (the message plus a stack trace). No extra error handling in `server/main.ts`.

**Steps:** 3 prompts, about 22 agent steps.

### 8. Frontend, test first (F1–F14)

**Main prompts:**

1. > /tdd Frontend: user-centric testing (Testing Library): click on the cabin, form, confirmation, error, map after booking. Test first (red), then component. One behavior at a time.
2. My answers to the agent's two questions: seam "`<App/>` + stubbed fetch", and fake the API with `vi.stubGlobal` on `fetch`.

**What happened:**

- Before any test, the agent proposed seams. I picked one: render the whole `<App/>` with only `fetch` faked, and act as a guest. A separate pure-function seam for path tiles and per-component tests were offered and not chosen, so F13 is also tested through the rendered map.
- Setup: React 19, Vite 8, `@vitejs/plugin-react`, React Testing Library, user-event, jest-dom and jsdom. One `vite.config.ts` at the root sets `root: "web"`, builds to `dist/`, and tells Vitest to collect tests from the whole project, so `npm test` still runs server and UI tests together.
- The fake API in `web/App.test.tsx` answers like docs/API.md: it keeps booked cabanas, can reject with a given error code, and has a `bookedElsewhere` option for a cabana someone else books while the form is open (F12).
- Red → green, one behavior at a time: F1+F3 (grid from the API, in order), F2 (tile images), F4 (booked style), F13 (path tiles), F5 (form opens), F6 (booked cabana says "not available"), F7 (other tiles do nothing), F8 (booking request), F9 (confirmation, form closes), F10 (map updates), F11 (wrong guest error in the form), F12 (cabana taken meanwhile), F14 (guest already has a cabana).
- F7 and F14 passed on the first run. For each, the agent broke the code briefly to show the test going red, then restored it: a click handler on non-cabana cells breaks F7, and treating every 409 as "cabana taken" breaks F14.
- Decisions:
  - **Accessible map:** a `table` of `row`s and `cell`s. Each cabana is a button named "Cabana <id>, available/booked", and booked ones get a `booked` class (greyed out with a red cross).
  - **Messages:** confirmations and "not available" go in a `status` region. API errors go in an `alert` inside the form, and the form stays open.
  - **Refetch the map** after a booking and after `CABANA_UNAVAILABLE`, as docs/API.md says.
  - **Path tiles:** from the assets, unrotated: end connects down, straight up+down, corner up+right, split up+down+right. Each tile tries every image at 0/90/180/270° until the connections match its neighboring `#` cells (`web/pathTile.ts`).
  - **Confirmation name:** it uses the name from the API's response, so it is spelled as in bookings.json.
- Not test-driven (wiring and looks only): `web/index.html`, `web/main.tsx`, `web/styles.css`. The form is keyed by cabana, so switching cabanas clears the fields.
- Result: 58 passing tests (43 server, 15 UI), a clean `tsc`, and `npx vite build` produces `dist/`.

**Open after this stage:**

- Express doesn't serve `dist/` yet, and there is no `npm start` or `./run.sh`, so the app can't be opened in a browser yet. B6 still starts `server/main.ts`. (Done in stage 9.)
- No screenshot yet.

**Steps:** 2 prompts, about 40 agent steps.

### 9. Single entrypoint: `./run.sh`

**Main prompts:**

None. The stage started from my yes to the agent's question at the end of stage 8: should Express serve the UI, and should `npm start` and `./run.sh` come next?

**What happened:**

- Serving the UI was a new behavior, so the agent added **B27** to [docs/TEST.md](TEST.md): the same process serves the built frontend at `/`, next to `/api/*`.
- Test first, at the agreed Supertest seam: B27 failed with a 404, then passed once `createApp` took an optional `webDir` and served it with `express.static`. The test uses a small fixture page in `server/fixtures/web/`.
- B6 now launches `./run.sh` instead of `server/main.ts`, and it also checks that `/` returns the real page. The first red run hung until the timeout when the script was missing. The agent made the test fail as soon as the spawn errors, saw a fast red, then added the script and went green. The test stops the whole process group, because `run.sh` starts npm, which starts node.
- Added: `run.sh` (installs dependencies if `node_modules/` is missing, then runs `npm start -- "$@"`), and the npm scripts `start` (`vite build && node server/main.ts`) and `build`. `server/main.ts` serves `dist/`.
- Decision: `run.sh` doesn't change directory, so relative `--map` and `--bookings` paths and the defaults resolve against the folder you run it from, as the task says. It is meant to run from the project root.
- Checked in the Claude desktop app's browser pane, through a new `.claude/launch.json`. The map draws with joined-up paths. Room 101 with "Bob Jones" shows "No guest with that room number and name." in the form. Room 101 with "alice smith" confirms "Cabana 11-3 is booked for Alice Smith.", and the cabana turns grey with a red cross. Clicking it again says it is not available.
- With the build done, the agent wrote the README's design-decisions paragraph, which had been left as a `TODO`. It covers the small API, drawing and path tiles in the UI, refetching the map after every booking attempt, one process for the API and the UI, and what was skipped on purpose: database, login, cancelling or listing bookings, live updates from other guests, router and state library.
- Result: 59 passing tests and a clean `tsc`. The README's Run section now has the real commands, and the only `TODO` left in it is the screenshot.
- After "record it", the agent added that prompt and the design paragraph to this entry.

**Open after this stage:**

- No `docs/screenshot.png` yet. It should be taken from a full-size browser window, because the desktop app's browser pane is too narrow to show the map and the booking panel side by side.
- Nothing committed yet: stages 8 and 9 are uncommitted on `feat/frontend`.

**Steps:** 2 prompts, about 30 agent steps.

### 10. Commits and pull request

**Main prompts:**

1. > give me commit messages as git add plus message
2. > open a PR to main

**What happened:**

- The agent proposed three commits, each as a `git add` and a `git commit -F-` block, in the same style as the backend commits: `feat(web)` for the UI and its setup (F1–F14), `feat(server)` for serving the UI and `./run.sh` (B6, B27), and `docs` for the README, CLAUDE.md and this log. `package.json` went in the first commit, together with the new `build` and `start` scripts, to avoid `git add -p`.
- I ran the commands myself. After each `git add`, the agent checked `git log` and `git status` to confirm the previous commit was in and only the right files were staged.
- The agent's push failed: the SSH key is a hardware security key, which needs a touch. The agent did not push over HTTPS with the GitHub CLI token instead, since that would get around the key. It asked me to push and drafted the PR description meanwhile.
- After my push, the agent checked that the branch on GitHub matched the local commit, then opened [PR #4](https://github.com/paprykdev/ResortMapCodeTest/pull/4) to `main` with `gh pr create`. The description has a summary, the booking flow, test counts per file, the browser check, and the merge risks.
- The repository has no CI checks, so the local `npm test` run (59 passing) is the only check on the PR.

**Open after this stage:**

- No `docs/screenshot.png` yet.

**Steps:** 4 prompts, about 15 agent steps.

### 11. Screenshot

**Main prompts:** none. The stage was short instructions only.

**What happened:**

- The agent checked the repository against the "Deliverables" section. The only one missing was the screenshot of the map view.
- The agent started the app in the Claude desktop app's browser pane with `.claude/launch.json`. Port 3000 was taken, so it ran on 3002.
- I took the screenshot and pasted it into the chat. The agent converted it from WebP to PNG with macOS `sips` and saved it as [docs/screenshot.png](screenshot.png). It also removed the screenshot `TODO` from the README, which already linked the image.

**Steps:** 3 prompts, about 8 agent steps.
