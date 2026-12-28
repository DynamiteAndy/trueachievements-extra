---
name: repo-review
description: Reviews for TrueAchievements Extra (bugs, refactors, performance, tests, security, accessibility, build, docs) in three modes, run as parallel read-only review sessions whose findings are checked by a second agent before they're raised. A change review runs on its own whenever a piece of work finishes; a full review covers the whole repo; a targeted review covers one lane, concern, folder or feature. Use when work finishes (before asking about committing), and for "review the repo in its entirety", "full review", "audit and refactor", "security review", "review the staff lane", "perf of the sticky header", "look for refactors, cleanups, moves to Preact, dead code, packages, build changes", or /repo-review.
---

# Reviews

The maintainer's standing request: every change gets reviewed, and the whole repo now and then, for bugs, refactors, restructures, cleanups, moves to Preact, skill cleanup (rewording, splitting), comments to remove, packages, files, methods, complexity, performance, test value, security and accessibility. Build changes and better libraries are welcome. There may be little to find, but always double-check.

**First load the project skill `trueachievements-extra`** and follow it. Its rules bind every lane.

## The three modes

All three use the same lanes ([lanes.md](lanes.md)); they differ in what each lane reads and which lanes run.

| Mode | When | Scope | Lanes |
|---|---|---|---|
| **Change** | On its own, whenever a piece of work finishes: after the full check (and live checks, where the work needs them) pass, before asking about committing. No need to ask first | The files the work changed (the session that did it lists them), new files included | The ones the change touches (below) |
| **Full** | When the maintainer asks | The whole repo, deepest on what changed since the last full review ([last-full-review.md](last-full-review.md)) | All of them |
| **Targeted** | When the maintainer asks for one thing: "security review", "review the staff lane", "perf of the sticky header" | What they named: a lane's area, a folder, a feature, or the whole repo for a concern | The one they named, or the lanes whose areas it falls in |

**Which lanes a change review runs:**

| The change touches | Lanes |
|---|---|
| `src/lib`, `src/site`, `src/storage`, `src/fetch` | core |
| `src/page`, `src/ui`, `src/scss`, `src/dev`, `src/resources`, the files at `src/` and `src/features/` top level | page-ui |
| A feature folder | that feature's lane: games, other-features or staff |
| A `*Settings.tsx` panel in any group | other-features too, for the `settingRowClasses` check only (lanes.md, the other-features row), as the panels are compared with each other |
| Anything in the build lane's area (lanes.md) | build |
| The skills or the docs (the skills lane's area) | skills |
| Any code or spec in `src/`, `build/`, `test/` or `.storybook/` | perf, tests and security, every time |
| `.github/workflows/`, `.github/actions/`, `package.json`, `pnpm-lock.yaml`, `.claude/settings.json` or `.storybook/main.ts` | security too |
| A component (`.tsx`), a stylesheet (`.scss`, `styles.ts`) or code that adds to the page's markup | accessibility |

The ponytail lane runs in full reviews only (bloat builds up across the repo, and a diff doesn't show it). A change to the skills or docs alone runs the skills lane only (with security too when it touches `.claude/settings.json`).

**A review's own edits aren't a piece of work:** its folder's files (step 1), the package updates (step 2), the fixes it applies (step 6) and its close-out edits (step 7). Each, apart from the folder's scratch files, is checked by a verification session, but none starts a new change review, which would review the fixes again and never end.

## Ground rules

- **Settled is settled.** [decisions.md](decisions.md) lists what earlier reviews closed. Lanes read the sections lanes.md names for them, verifiers the whole file, and drop a matching finding unless the code has changed in a way that undoes the reason, so no run re-finds the last run's items. Every mode reads and adds to the same file.
- **Raise only what earns the churn:** bugs, real risks (data loss, a page broken, a leak, a security hole), dead code and files, rule breaks, duplicated logic, and changes with a clear payoff (smaller, faster, simpler for the next person). Not raised: rewording code that reads fine, renames by taste, "could also be done as…", or moving code between equally good places. **"Nothing worth raising" is a good result** for a lane.
- **Rules are questions, not walls.** When something conflicts with a skill rule, or a rule looks wrong, raise it as a question; don't ignore it or quietly work round it. The maintainer may have got the rule wrong.
- **Never raise the emoji list or compress-json.** They stay.
- **Nothing is raised unchecked.** Every finding goes through a second agent before the maintainer sees it (step 4).
- **Visible changes need the maintainer's yes** before they're applied (the project skill's rule). Changes with no visible effect don't.
- **Keep sessions and processes down.** Each session is a Claude Code process with its own helper servers until it's deleted, and they pile up on the maintainer's machine. So:
  - **Count before starting.** A review should need at most about ten sessions in all: the lane sessions (step 3), one verifier per group (step 4), one fix verifier per batch (step 6) and one close-out verifier (step 7). Needing more means sessions are being started where an existing one would do.
  - **Reuse before starting.** A follow-up, a re-check or a second round goes to the session that already holds the context (`SendMessage`), never to a new one. Applying fixes is the coordinating session's job, not a new session's.
  - **Delete as you go, not at the end.** Once a session's result is in the tracking file and nothing will go back to it (a lane once its group's verifier has finished; a verifier once its loop has closed), delete it (`delete_session`, which the maintainer approves on its card). Step 7 then has nothing left to clean up.
  - **Stop what you start.** A dev or Storybook server started for a check is stopped (`preview_stop`) once the check is done, and browser tabs opened for it are closed.
- **Lanes are read-only.** Only the coordinating session (the one running this skill) edits code: the package updates in step 2, otherwise only after findings are raised and agreed.

## 1. Set up the review's folder

Every review gets its own git-ignored folder, `dist/refactoring-lanes/<review>/`, named for its mode and what it covers: `full`, `change-<work>` (`change-sticky-header`) or `targeted-<what>` (`targeted-security`). Keep `<work>` and `<what>` to a few words: session titles must stay under 60 characters. Everything the review writes goes in it, so reviews can run at once and closing one deletes just its folder.

If the folder already exists, its `tracking.md` names the session that ran it. Carry on from it only when that's this session (`get_session` with `"self"`), or that session is gone (`get_session` on its id fails, or shows `isArchived: true`). Otherwise it's another open review, even when idle (`isRunning` only says whether it's mid-turn): pick another name. If such a folder looks abandoned (stopped part-way), ask the maintainer before taking it over.

- **`tracking.md`:** at the top, the coordinating session's id (`get_session` with `"self"`); then a lanes table (lane, area, findings file, state), "Raised by the maintainer" (anything they raise alongside the review gets its own entry), "Verified findings (to raise)", "Merged / conflicts", "Rejected after verification" (each with the reason), "Agreed, to do", and "Done".
- **`<lane>.md`:** each lane's findings, with its verifier's verdicts beside them.
- **`verify-updates.md`, `verify-fixes-<n>.md`, `verify-closeout.md`:** the other verification sessions' reports (steps 2, 6 and 7; one `verify-fixes` file per batch).

**Session titles start with the review's name:** `<review>: <group> lanes` (or `<review>: lanes` for a small change review, `<review>: <lane>` for a lane on its own; step 3), `<review>: verify <group>`, `<review>: verify updates`, `<review>: verify fixes <n>`, `<review>: verify closeout` (as in "change-sticky-header: verify features"). Leave `name` out: the app makes it from the title.

## 2. Update the packages (full reviews only)

Before any lane starts, the coordinating session brings every package up to date and fixes what the updates break.

- **Find what's newer.** `pnpm outdated` misses a package whose line moved to a new name (Rsdoctor 2.0 put the rspack plugin in `@rsdoctor/core`, so the old package stops at 1.6.5 and reads as current): for each direct package, also check its newer majors, its deprecation notice and its release notes for a rename or merge. pnpm also skips releases less than a day old (its built-in `minimumReleaseAge`) and `pnpm outdated` hides them: list any held back under "Agreed, to do", for the next update pass.
- **Check Node's pin too:** compare `.nvmrc` with the newest patch of its Node line (a security release is often only a patch); `pnpm outdated` doesn't look at `.nvmrc` (an old pnpm pin it does list, as `pnpm (dev)`). Moving Node is the user's to do in their own terminal (the project skill's setup.md); then `.nvmrc`, `engines` and the versions written in the skill move with it.
- **Update everything, majors included,** unless decisions.md holds a package back with a reason. Read a major's migration guide first. Installs follow setup.md.
- **Fix what breaks, then run the project skill's full check** (specs, lint, dev build), plus `pnpm run build:prod-all`, and compare the prod builds' size with before.
  - An update that changes something visible needs the maintainer's yes.
  - An update that can't be made to work is rolled back and raised, with what failed.
- **Have it checked:** a verification session ("full: verify updates", read-only) with step 4's brief, given the versions and the fixes, writing to `verify-updates.md`. It can run alongside the lanes.
- **Record each update under "Done"** in `tracking.md`, one line each: the package, from and to, and what was fixed for it.

## 3. Start the lanes

**Without `start_session` (a cloud session, a plain terminal):** run each lane session and verifier as a subagent (the `Agent` tool) in this checkout, never as a new cloud session, whose fresh clone has neither the uncommitted work nor the review's folder. The briefs, groups and findings files stay the same; pass the model lanes.md gives where the tool takes one. A follow-up goes to the same agent (`SendMessage`). There's nothing to delete afterwards, and `tracking.md` needs no session id.

Start the lane sessions (`start_session`, `initiation: "user_asked"`, `context: "fresh"`, `use_worktree: false`), all at once, without asking: one for a small change, one per verification group otherwise (the bullets below). Use the model and effort [lanes.md](lanes.md) gives each lane ("Models") unless the maintainer asks otherwise; a session covering several lanes takes the highest of theirs. A session can't start one above its own model or effort (`start_session` ignores a higher model and caps effort at its own). If a lane's is higher, start it with a holding prompt, raise it with `set_session_model` and/or `set_session_effort` (the app may ask the maintainer), then send the brief. Give each lane its findings file, `dist/refactoring-lanes/<review>/<lane>.md`. The brief, each mode's scope and the lanes are in [lanes.md](lanes.md). Split or merge lanes if the repo has changed shape: every source folder must be in exactly one area lane's area, apart from `test/` (the tests lane's).

- **Full review:** give each lane the last full review's commit ([last-full-review.md](last-full-review.md)).
- **Change review:** give each lane the changed files in its area (lanes.md, brief part 2, says who gets what).
- **Targeted review:** give the lane what the maintainer named.
- **A small change review is one session.** When the change touches about 10 files or fewer, start one session (`<review>: lanes`) instead of one per lane: its prompt gives every lane the table above names, each with its own scope and list from lanes.md, and it works through them in turn, writing one findings file per lane (ids still name their lane). Every session starts cold and reads the same skill files, so one session pays that once; the checks are the same. One verifier follows it (`verify all`, step 4).
- **A larger change or a full review runs a session per verification group, not per lane** (lanes.md, "Verification groups": at most four), titled `<review>: <group> lanes`. Each works through its group's lanes in turn, one findings file per lane, the same way. Its group's verifier then follows (step 4). A lane gets a session of its own only when its area alone is too big for one session to read with care (a full review's games or staff lane, say).
- **Build figures, when the perf or build lane runs:** lanes don't build, so before starting them, build both sides and put the two prod builds' file sizes and compile times (rspack's "compiled successfully in" lines) in the lanes' `background` (lanes.md, "The shared brief").
  - "Before" is `HEAD` for a change review (the work isn't committed yet), and the last full review's commit for a full or targeted review (`HEAD` when none has closed). Build it with the project skill's build-and-ci.md → "Building an older commit", its build step `pnpm run build:prod-all && ls -l dist/local`.
  - "After" is `pnpm run build:prod-all && ls -l dist/local` in this checkout (`dist/local` is untracked).
  - When `git status --short` lists changed files this work didn't touch (compare with its changed-file list), they're earlier uncommitted work: say so beside the figures, as "before" leaves that work out and the difference isn't this change's alone.
- **The story check, in a full review:** before starting the lanes, run `pnpm test:stories` once (the project skill's storybook.md → "Checking every story"), and put what it lists in the `background` of the sessions that run the page-ui and accessibility lanes.
- **knip's report, in a full review:** before starting the lanes, run knip once for unused files, exports and packages, and put what it lists in the `background` of the session that runs the ponytail lane. It isn't a dependency of this repo (decisions.md), so install it in a scratchpad folder and run it from the repo root:
  - `npm install --prefix <scratchpad>/knip --ignore-scripts knip`, not `pnpm dlx` (it can fail in the desktop app's private `AppData`).
  - `node <scratchpad>/knip/node_modules/knip/bin/knip.js -c .claude/skills/repo-review/knip.json --no-progress`. It only reads (never pass `--fix`), and exits 1 when it finds something.
  - Its list is leads, not findings: an export used only in its own file just loses its `export`. It doesn't look for unused SCSS classes.

While the lanes run, carry on with independent work (the maintainer's own items, the tracking file, dry runs). Don't poll: the app wakes this session when they finish.

## 4. Verifying

When a lane finishes, read its findings file. A lane that found nothing worth raising needs no verifier. The others are verified a group at a time ([lanes.md](lanes.md), "Verification groups"): once every lane in a group that ran has finished, start one verification session for the group's findings files (`<review>: verify <group>`; read-only). One verifier per group pays the cold start once for lanes that touch the same code.
- A group with more than about 25 findings gets two verifiers, split by lane (`verify <group> 1` and `verify <group> 2`), so the last findings get the same care as the first.
- A change or targeted review whose lanes found few findings uses one verifier for them all (`verify all`), up to the same limit.

Start it, and every verification session in steps 2, 6 and 7, with a lane's `start_session` settings (step 3), the brief below as its `prompt`, and a `background` of at least 80 characters naming the review, its mode and what it's checking.

**The verifier's brief:**
- Load the project skill but skip its start steps 1 and 2, and do only step 3's heading list (lanes.md, brief part 1); the close-out verifier reads local.md too, to spot account details. Read-only apart from your verdicts and report file, under the lanes' background rules (no builds, no `git stash`, no live checks).
- Read decisions.md first, whole. Don't read the project skill's history.md whole (long, mostly stories): search it for each finding's subject (its file, feature or rule), to see whether it's settled there. Search open-items.md too: a finding already open there is REJECTED (already open), unless it brings new evidence.
- For each finding, open the code and the rule it cites, and mark it **CONFIRMED**, **REJECTED** (with the reason: wrong, already handled, already in decisions.md or history.md, below the bar ("Raise only what earns the churn", pasted in), or not worth the churn) or **NEEDS-MAINTAINER** (a rule question or a visible change).
- Check every file, line, symbol and claimed usage yourself (grep for callers before agreeing something is unused).
- Run the specs or lint where that settles a claim.
- Write the verdicts beside each finding in its findings file, under a `Verdict:` line.

Then copy into the tracking file: confirmed and needs-maintainer items under "Verified findings (to raise)" with their ids, rejected ones under "Rejected after verification" with the reason. Rejected items are never raised; if the maintainer asks, give the count and reasons.

## 5. Merging (when more than one lane raised something)

The coordinating session does this itself as it copies each group's verified findings into the tracking file: it's the same reading, so no session of its own. Once every verifier has finished, it goes over the verified findings, without re-checking them (the verifiers did), and:
- merges findings that are the same problem seen by two lanes, keeping every id (`perf-2 = page-ui-4`);
- flags conflicts: one lane saying delete X while another says refactor X, or two fixes touching the same lines;
- orders the list for raising: bugs and security first.

The result goes under "Merged / conflicts". Each conflict is raised with the maintainer as one item, with both sides.

## 6. Raising and applying

- Group by kind: bugs, security, rule questions, visible changes (with before and after), accessibility, performance, tests, build and packages, refactors and cleanups, skill and docs.
- Each item in plain words: what's wrong, why it matters, the fix, and whether it changes anything visible. File links, not code dumps.
- Ask only what needs an answer (visible changes, rule questions, larger restructures).
- Record each answer in the tracking file beside its item. A ruling also goes into the project skill where the rule applies, with its story in history.md.
- Work through "Agreed, to do", moving each item to "Done" as one line when it lands. Put what was learned into the project skill.
- After each batch: the project skill's full check (specs, lint, dev build), and proof each fix's spec fails without the fix with `pnpm test:mutate` (one experiments file for the batch). Live checks for anything visible, in both themes, with screenshots for the maintainer. Then a verification session (`<review>: verify fixes <n>`, writing to `verify-fixes-<n>.md`) checks the applied fixes (step 4's brief, given the findings and the diff).
- **A follow-up goes back to the verifier that raised it.** When a verifier confirms a problem with an applied fix, fix it and send the fix to that same session (`SendMessage` to its id) instead of starting a new one: it still holds the finding and its reasoning, so it looks only at the change, and the agent that found the problem judges the fix. Go back and forth until it confirms nothing, recording each round in its report file. Only when its session is gone, or the follow-up is trivial (a comment, a test name), does it go into the next batch's check instead; the last batch's loop always closes in its own verifier before step 7. Steps 2 and 7's verifiers work the same way.
- **After each verification pass of applied work, ask about committing,** and commit only on the maintainer's answer. After the last batch (nothing left under "Agreed, to do" or waiting on the maintainer), the question waits for step 7, so the fixes and decisions.md are asked about once. On a branch other than `main`: a new commit, or amend its latest. On `main`: a new branch (never a commit to `main`). Say what would go in (`git status --short`) and, before amending, what the latest commit is and whether it's been pushed (amending a pushed commit means a force push, which needs its own yes).
- **Every change review ends with step 7, whatever it found:** the reviewed work still needs the commit question. Pick the row from the tracking file:

| The review ended with | Step 7 |
|---|---|
| Nothing raised, and no rejected finding a later run could raise again | Say so in a line (which lanes ran), ask about committing, delete the folder (its sessions are already deleted as they finished); no close-out check |
| Nothing raised, but such a rejected finding | As usual: the maintainer sees it, decisions.md, the close-out check, then committing |
| Every raised finding declined by the maintainer | Nothing applied, so no fix verification; then as usual (the declined items into decisions.md, the close-out check, committing) |
| Some applied | As usual, after the last batch's verification |

## 7. Closing

When every item is done, rejected or answered:
- **Update decisions.md first,** in the section of the area each entry is about, so the next run doesn't find it all again:
  - add each item the maintainer declined or kept, one line each with the reason;
  - a finding verification rejected that a later run could plausibly raise again (not plain mistakes) goes in only after the maintainer has seen it: put each to them (re-checked against the code) and record their answer, never the verifier's verdict alone;
  - remove entries whose code is gone;
  - **a full review only:** add one to the count in [last-full-review.md](last-full-review.md), so the next full review starts from this one's commit. Change and targeted reviews leave that file alone.
- Move anything still open (a check that needs a release, staff access or the user's click) into the project skill's `open-items.md`.
- **Have the close-out edits checked** before committing or deleting anything: a verification session (`<review>: verify closeout`, writing to `verify-closeout.md`; step 4's brief) over the diff of decisions.md, the skill and history.md lines, open-items.md and (full review) last-full-review.md, against the tracking file. It checks each entry says what was decided and why, sits in the right file and section, and breaks no rule of the project skill (no dates outside history.md, no account details in the shared files). Fix what it confirms and send just those fixes back to it (step 6) until nothing is confirmed.
- **Then ask about committing** (step 6's rule): decisions.md (and, for a full review, last-full-review.md) goes in the same commit as the review's fixes (or an amend of it), so that commit is the one the next full review starts from.
- Delete this review's folder, `dist/refactoring-lanes/<review>/`, and nothing else. Never delete `dist/refactoring-lanes/` as a whole: another review may still be open, and its git-ignored files couldn't be brought back. This review's decisions are kept in decisions.md.
- Delete the close-out verifier once its loop has closed, and any session still left from the review (there should be none: "Keep sessions and processes down"). The maintainer prefers deleting to archiving.
