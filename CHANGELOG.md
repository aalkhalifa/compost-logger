# Changelog

All notable changes to Compost Logger are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project uses date-stamped `v3.XX` releases with letter sub-revisions
(e.g. `v3.77q`). Beta builds ship from `/beta/`; production is promoted by copying
`beta/index.html` to the repo-root `index.html`. `sw.js` is shared by both.

## [3.85a] - 2026-12-18 — BETA (built, not deployed; device check pending)

**Display fixes and a much smaller PDF.** Built on branch `claude/v3.85a` from `main`
(v3.84b). Production's app stays `v3.83` (root `index.html` untouched). The root `sw.js`
cache key changes, which is shared with production (installs a new worker; same policy).
No change to the biological model, stage logic, PFRP math or `complianceTemp()`.

### Fixed
- **PDF said "Thermophilic started: not yet thermophilic" under a PFRP PASS.** KEY METRICS
  read only the *current* cycle's live Stage-1 streak; on a pile that has since cooled there
  is none, while the PFRP box (all cycles) and the turn history said otherwise. When the
  current cycle has no streak, the field now shows the pile's **first** reading >=131F on the
  same basis as "Time to 131F", e.g. `4/2 08:15 (first; last reading <131F)` (just `(first)`
  when the active cycle has no temperature reading). A pile that never got
  hot still says "not yet thermophilic". The screen was not self-contradictory (its
  "THERMOPHILIC STARTED" line hides when there is no current streak) and is unchanged.
- **PDF was 8.4 MB for 4 pages.** The chart canvas followed the device pixel ratio (3x on
  iPhone: 2400x900) and went in as a transparent PNG, which jsPDF stored **uncompressed**
  as RGB plus a separate alpha mask: 6.48 MB + 2.16 MB = 8.6 MB for one image (embedded once;
  the banner is a 30 KB JPEG). The export chart now renders at a fixed `devicePixelRatio:2`
  (1600x600, ~225 dpi across the 180 mm print width), is flattened onto white and added as
  a JPEG (quality 0.9). Estimated from the real report's chart: **~0.15 MB image, ~0.3 MB
  PDF**. Not measured in a browser yet.
- **Long elapsed times read as raw hours** ("LAST TURN: 3755h 2m AGO"). New display-only
  `fmtElapsed()`: below 48h exactly as before (`47h 59m`); 2-14 days `6d 4h`; beyond that
  `156 days`. Used by home-card LAST TURN and STALE, status-card SINCE LAST TURN and SINCE
  THERMOPHILIC START, and the PDF turn history's "Since previous turn". Model quantities
  (stage hours, MESO/THERMO/READY cycle durations, band labels, time left) are unchanged.
- **Screen chart x-axis "Day 29Day 30".** In FIT mode the forced last-day label could sit one
  day after a stride label; a stride label less than a full stride before the last one is
  now dropped (so the last gap is 1-2 strides, e.g. Day 21 -> Day 30 instead of Day 26 -> 30).
- **`fmtHours` could print `Xh 60m`** (it rounded the minutes but not the hour, e.g.
  47h59m40s gave `47h 60m`). It now rounds total minutes and carries: `48h 0m`.

### Changed
- `sw.js` cache key and `beta/sw.js` `KEEP` → `compost-logger-v3.85a`.

### Guarded
- New `test/i-display.js` (19): `fmtHours` minute carry, formatter boundaries and the rendered home/status strings,
  the PDF thermophilic field on the app's own 30-day demo pile (PFRP days > 0), the PDF
  chart going to `addImage` as JPEG at ratio <= 2 and embedded once, and the last x-tick
  spacing. 9 of 13 fail on v3.84b; reverting each item alone fails its checks (the x-axis
  check fails on reverting item 4 only); targeted mutations (47h / <=48h threshold, 3x ratio,
  double embed, no fallback) each fail. Suite: **159 checks across 8 suites.**

## [3.84b] - 2026-12-18 — BETA (deployed to beta; privacy-button device check pending)

**Fixes v3.84a's hidden water label, and closes a class of XSS.** Built on branch
`claude/v3.84-safety`; **pushed to `main` (deployed to beta) Dec 18 2026** and smoke-tested
in a browser with M and L water labels visible. Still pending: the device check of the
privacy page's BACK TO APP from the installed PWA. Production's **app** stays `v3.83` (root `index.html` is untouched),
but **production users are not wholly unaffected**: `sw.js`, `manifest.json` and
`privacy.html` live at the repo root and are shared by both channels, so pushing this branch
changes them for production users at once — a new service worker installs and refreshes the
cache, the precache now actually runs, the manifest's `start_url`/`scope` become relative
(same resolved URL on GitHub Pages), and the privacy page's BACK TO APP behaves differently.
**Accepted as low risk:** the SW keeps the same network-first policy, and the back button
falls back to the old link. Nothing promotes before the iPad check: a pile with 2+ waterings
in portrait and landscape, FIT and EXPAND, **and a generated PDF**, plus the privacy page's
BACK TO APP from the installed PWA.

### Fixed
- **Water labels overlapped (v3.84a).** The label is now a single letter — **L / M / H**
  (Light / Medium / Heavy), or **W** when no amount was recorded — on both the screen chart
  and the PDF chart, built by identical code. Rotated 90°, one letter is ~13px tall instead of
  ~45-60px for `W Medium 5`. The stagger moved from `12%`/`26%` to **`10%`/`28%`**: ~32px
  apart on the tightest plot (the 800x300 PDF, ~180px), more than twice a label's extent, and
  the lower level sits clear of the plugin's clamp zone. A key under the screen chart and under
  the PDF chart image spells the letters out (and W = amount not recorded); both appear only
  when the pile has at least one watering. The water **quantity is no longer drawn on the
  chart**; the entries table now shows the amount letter and quantity beside the 💧
  droplet (e.g. `💧 M 20`, escaped), and the PDF tables show them as before.
- **XSS.** Pile, site, recipe, ingredient and entry fields — typed, imported from CSV / Excel /
  JSON, or synced from a vault — were concatenated into `innerHTML` unescaped, as were the AI
  photo-scan reply (notes, confidence, values) and its error message. All are now escaped.
  Ids inside inline handlers go through a new `escJs()` (HTML-escaping is not enough there: the
  browser decodes `&#39;` back to a quote before the JS runs). The calendar button passes the
  pile **id** instead of its name, which used to break out of the attribute on a `"`, and
  `addToCalendar` strips CR/LF from the name so it cannot inject ICS fields. Ingredient
  suggestions carry their value in `data-v`. `showToast` sets its message as text.
- **CSV export formula injection.** Text cells have CR/LF replaced by a space (a newline in a
  note used to start a new row, whose first cell could be a formula, and multi-line notes
  corrupted rows), get a leading `'` if they start with `=`, `+`, `-`, `@` or tab, and are
  quoted per RFC 4180 — so commas in notes are kept instead of being swapped for `;`.
  Numbers, including negative temperatures, stay bare.
- **`beta/sw.js`, the pre-v3.78a beta worker, is retired.** Devices that registered it still
  had it controlling `/beta/`, serving cross-origin responses — `api.compostlogger.com`
  included — cache-first. It is now a self-unregistering worker: it deletes every cache but
  the root worker's, unregisters, and reloads open `/beta/` pages under the root worker.
- **The service-worker precache never worked.** `sw.js` listed `/compost-logger/icon-192.png`,
  which does not exist, and `addAll()` is all-or-nothing — so every install cached nothing.
  `ASSETS` are now relative to `sw.js` and the missing icon is gone, which is also what lets
  the same file run at the root of compostlogger.com.
- **Privacy page BACK TO APP** uses `history.back()` when it came from the app (falls back to
  the link otherwise), so the standalone PWA can resume instead of reloading. Root and beta
  copies stay byte-identical. **Untested on device.**
- **Stale comments** said the freeze cap was 8h; `cappedNow()` caps at 24h. Comment-only.

### Changed
- `manifest.json`: `start_url` `"./"` and new `"scope": "./"` (were `/compost-logger/`).
- JSON export `exportVersion` records `BUILD_VER` instead of a hardcoded `"v3.77q"`. Nothing
  reads it on import.
- `sw.js` cache key → `compost-logger-v3.84b`.

### Guarded
- `test/g-chart-annotations.js` (now 12) runs the app's own label-building code for every
  watering shape and asserts the **gap between stagger levels is at least 1.5x the rotated
  label extent** on the tightest plot, and that the lower level clears the clamp zone. Fails
  on v3.84a, and on the old text with the new gap. This is the property v3.84a lacked.
- New `test/h-escaping.js` (19) loads the whole inline script into a Node `vm` with a
  recording fake DOM, gives every user/import/AI field a distinct payload plus a combined
  attribute-and-JS breakout payload, renders 15 views plus the photo-scan success and error
  paths, and parses every `innerHTML` write. 18 of 18 XSS checks fail on v3.84a; targeted
  mutations each fail. Plus one CSV check that parses the export per RFC 4180 (row count,
  width, quoting, newline and formula neutralisation, negatives bare).
- `test/sw-cache-policy.js` (now 22) checks every precache entry is relative and exists, and
  that the retired `beta/sw.js` only removes itself and keeps the root cache key in step.
- Suite: **140 checks across 7 suites.**

## [3.84a] - 2026-07-26 — BETA (defective, does not promote)

**Deployed to beta, checked on iPad, and the check FAILED.** One of the two water labels is
still not visible. Production is unaffected at `v3.83`. **No fix has been applied** — the
session was stopped at the diagnosis deliberately, so the defect is live in beta and this
entry is the record of what is known.

### Changed
- Water-marker labels on **both** the screen chart and the PDF chart position themselves as a
  **percent of plot height** (`12%` / `26%`, measured up from the bottom) instead of a pixel
  `yAdjust` (`-60`/`-115` screen, `-34`/`-66` PDF). Keeping the two paths on identical values
  so they cannot drift apart again.
- `sw.js` cache key → `compost-logger-v3.84a`.

### Fixed (genuinely, but it was not the whole defect)
- **Labels can no longer be ejected from the plot.** `calculateLabelPosition` clamps the label
  centre into the chart area and *then* adds `yAdjust`, so any pixel offset larger than the
  remaining plot height silently drew the label over the legend or off the canvas. With no
  `yAdjust` the clamp is the last word and that failure mode is structurally impossible.

### Known broken
- **One water label is invisible on a pile with 2+ waterings.** Diagnosed from the plugin
  source (`npm pack chartjs-plugin-annotation@3.0.1`) as **overlap, not ejection**: at
  `rotation:90` a label's vertical extent is its unrotated **text width** (~40-50px for
  `W Medium` at `font.size:8`), while the stagger gap is `26% - 12% = 14` points ≈ ~28px on a
  ~200px plot. The two labels overlap, and a **solid `backgroundColor`** means the later one
  paints over the earlier. The clamp compresses the gap further by pushing the `12%` level up.
- **The `74%`/`88%` contingency recorded in the plan is wrong** — same 14-point gap, so it
  would overlap in the top zone instead. Do not apply it.
- **Confirmed on device (July 26 2026): the missing label was underneath the other one.** The
  diagnosis was derived from the plugin source before this was known and the device matched
  it. Ejection is genuinely closed; the remaining defect is overlap alone.

### Guarded (and the guard is the lesson)
- New `test/g-chart-annotations.js` — 9 checks: no `yAdjust` on a water label, percentages in
  the bottom half, screen and PDF identical, plugin pinned at 3.0.1. Mutation-tested against
  the v3.83 markup, where 7 of 9 correctly fail. Suite: **108 checks across 6 suites**.
- **All 108 passed on the broken build, and would pass through a bad fix.** The suite asserts
  where each label is *placed*; the defect is whether a person can *see* it. Any fix here
  needs a guard on the *separation between* labels, not on each label's position.

## [3.83] - 2026-07-22 — PRODUCTION

**The privacy policy is published and reachable, which was a launch blocker.** Promotion of
beta v3.83b. Tag `v3.83`. Carries everything in v3.82; Drive still retained.

### Added
- **`PRIVACY.md`** at the repo root as the reviewed source, and **`privacy.html`** (root and
  `beta/`, byte-identical) as the page users actually read.
- Links to it from the **sign-in/sign-up overlay** and **Settings > ABOUT**. A standalone
  page rather than in-app text: the single-file app forbids backticks in JS strings, but the
  real objection is that embedding it creates two copies of a legal document and the one
  users read would be the one nobody reviewed. It also gives the App Store / Play backlog
  item a real URL, which a `github.com` blob link does not.

### Fixed
- **v3.83b — the overlay's privacy link existed in the file and rendered zero times.**
  v3.83a put the anchor inside `#auth-intro`; `authRenderMode()` sets that element's
  `.textContent`, which replaces every child node, and `openAuth()` calls `authRenderMode()`
  before un-hiding the overlay. The anchor was destroyed on the way in, every time. The
  anchor moved to a sibling `#auth-privacy` that no JS touches, and `#auth-intro` went back
  to being a pure `textContent` target with a comment saying why markup must not go back in.

### Changed
- Two factual corrections to the policy text before publishing, both from checking the claim
  against the code rather than trusting the draft: **"encrypted backups" → "encrypted at
  rest by our storage provider"** (`compost-backup.sh` uploads a plain snapshot zip;
  Cloudflare encrypts at rest, we do not encrypt anything), and the **Cloudflare R2 Western
  Europe** location was confirmed by Abdulla rather than assumed — nothing in the repo
  records the bucket's jurisdiction.
- `sw.js` cache key → `compost-logger-v3.83`; `privacy.html` precached so the link works
  offline.

> **All 94 checks passed on the broken v3.83a build.** The Settings link worked, because
> nothing rewrites the ABOUT card — which is exactly what made it look fine from the desk.
> The bug was found by tapping the link on iPad Safari in standalone PWA mode.
>
> **The first promotion was reset and re-done.** v3.83a was fully built, tested and tagged,
> then rolled back and only the beta line pushed — not because anything failed, but because
> the one risk flagged at plan time (iOS `target="_blank"` behaviour) had not been checked on
> a device. Rolling it back cost minutes; shipping it would have put the broken link in front
> of every user.

### Guarded
- **Five assertions in `test/f-account-ui.js`** covering the class, not the instance: the
  anchor lives in `#auth-privacy`, `#auth-intro` holds no markup, `authRenderMode` *still*
  overwrites it (so the guard cannot quietly become pointless), no JS references
  `#auth-privacy`, and both links exist. **Mutation-tested against the real broken v3.83a
  markup** — two correctly fail there, naming the cause. Suite: 99 checks across 5 suites.

### Known limitation
- In standalone PWA, tapping the privacy link and returning **reloads the app, losing a
  half-typed email and password.** Accepted as an annoyance rather than data loss — the link
  sits above the fields, so the natural order is read-then-type. `history.back()` in
  `privacy.html`'s BACK TO APP anchor is the cheapest thing to try but is untested; bfcache
  behaviour in a standalone PWA cannot be reasoned about from the desk.

## [Unversioned] - 2026-07-21 — INFRASTRUCTURE

No app code and no version bump — recorded here because the header promises *all notable
changes*, and this one is the difference between losing everyone's data and not.

**The vault had no backup at all until this date.** `pb_data` was 442 KB on a single
droplet: no PocketBase backup cron, no S3, no snapshots, no timer. As of v3.82 that file is
the authoritative store for every user's piles. Full detail and the restore runbook are in
`deploy/pocketbase/BACKUP-RESTORE.md`.

### Added
- **Nightly off-droplet backup**: snapshot at 02:10 UTC via `compost-backup.timer` →
  verify → `rclone` → **Cloudflare R2** → verify. Retention `daily/` 7 days, `weekly/` 28
  days by **R2 lifecycle rules** (not script deletions, so a bug in the script cannot
  destroy history). Two most recent snapshots kept locally for a fast restore.
- Monitoring via healthchecks.io (period 1d, grace 3h). **The success ping is gated on the
  object being verified present in R2** — size *and* md5 read back — not on the script
  having run. A green check next to an empty bucket is the failure mode the design targets.
- Mirrors of the script, systemd unit and timer in `deploy/pocketbase/backup/`. Secrets live
  only in `/etc/compost-backup.env` (0600) — **never in this repo, which is public**.

### Fixed
Three real bugs, all found by running it rather than reading it:
1. `SUMMARY="...$([ x ] && echo y)..."` — a false command substitution makes the *assignment*
   non-zero, so `set -e` killed the script **after** the backup had already succeeded. Would
   have sent a FAILURE alert on 6 nights in 7.
2. `exit 1` does not fire an `ERR` trap, so every `FATAL:` validation guard aborted **without
   pinging healthchecks at all** — the checks built to catch corruption could not report that
   they had fired. Now an `EXIT` trap covers any non-zero exit.
3. R2 returns **501 on the HEAD rclone issues after a successful PUT**; rclone's own retry
   masked it. `--s3-no-head` plus our own size+md5 read-back replaces rclone's check.

### Verified, not assumed
- **The restore was tested end-to-end**: restored from an R2-downloaded archive into a
  throwaway instance on port 8091 and diffed against live — 7 piles, 227 entries, every
  entry id identical.
- Corruption guards tested by constructing four bad archives and confirming each was
  rejected; alerting tested by inducing four distinct failures.
- The Sunday-only weekly path was **forced** (`FORCE_WEEKLY=1`, which can only turn the
  weekly copy on) rather than waited for — that run exercised the `daily/+weekly/` summary
  string, **the exact branch the `set -e` bug had made unreachable**.

### Declined / unresolved
- **PocketBase's built-in S3 backups**: enabling `backups.s3` does not *add* an offsite copy,
  it **relocates** the backup filesystem — local backups stop entirely. Also a second reason
  we could never upgrade off 0.22.21.
- **DigitalOcean droplet snapshots**: nothing else on the box is irreplaceable, so ~$2.80/mo
  would mostly have insured transient LivingSoil video.
- **One failure remains unexplained.** A run aborted with `FATAL: archive does not contain
  data.db` on an archive that demonstrably contained it. SIGPIPE/`pipefail`, a write race and
  memory pressure were each investigated and ruled out; it did not reproduce in ~58 attempts.
  The check was rewritten to remove the pipeline entirely, which is robust regardless of
  cause, but the trigger is unidentified. Recorded rather than papered over.
- **The R2 lifecycle rules cannot be verified from the droplet** — a bucket-scoped token gets
  403 on `GetBucketLifecycle`. They were set in the dashboard and are taken on trust; the
  script's object-count guard fails within ~10 days if the `daily/` rule stops working.

## [3.82] - 2026-07-20 — PRODUCTION

Promotion of beta v3.81a. Tag `v3.82`. The only change from v3.80 is the demo-pile purge
fix below — production and beta now agree.

Confirmed on the real account before promoting: the vault self-cleaned from 13 piles to 7,
with all six `Demo Pile` entries removed and all seven real piles intact — verified by
diffing pile ids and individual entry ids against a pre-fix snapshot, not just counts.
`sites`, `recipes`, `ingHist`, units, `deletedPileIds` and settings all unchanged. A second
sync a few minutes later stayed clean, which is the case that matters: the original bug
minted a new duplicate on *every* sign-in.

Google Drive remains retained — removal is still Group G, deferred to ~2026-07-27.

> **Version convention refined.** A line is now promoted as **its own number**, not the
> next one: line `v3.83` opens in beta at `v3.83a`, iterates `v3.83b…`, and ships as
> `v3.83`. Beta always carries a letter, production never does; no number is skipped or
> reused.
>
> **This is why there is no `v3.81` tag.** The `v3.81` line existed only as `v3.81a`, which
> shipped as `v3.82` under the earlier promote-as-next-number rule. Under the current rule
> it would have shipped as `v3.81`. Left as-is rather than retagging — `v3.82` is what is
> live and what users have. The gap is an artifact of a same-day convention change, not a
> missing release. The next line opens at `v3.83a` and ships as `v3.83`.

## [3.81] - 2026-07-20 [beta]

Beta line opened 2026-07-20, promoted the same day as v3.82.

### Fixed
- **v3.81a — the v3.79v demo-pile purge never actually ran.** Checking the real account
  showed the vault still holding `Demo Pile — 30 Days` plus five `— Local Copy`
  duplicates *after* syncing on the fixed build. Cause: `isSamplePile` treated any pile
  carrying `lastModified` as user-edited and therefore real — but `mergeCloudData` stamps
  `lastModified=Date.now()` on **every** pile present on both sides, so one sync marked
  all six as "real" and the filter became a no-op. The guard added to prevent data loss
  defeated the fix it was guarding.
  `isSamplePile` now keys on merge-stable signals: a pile is onboarding data only if it
  is not explicitly marked adopted (`isSample:false`), still carries the demo name, **and**
  still has the pristine sample entry count (counted from `SAMPLE_CSV`, not hardcoded).
  Any one of those failing means the user made it theirs. `save()` and `renamePile` now
  set `isSample:false` explicitly, which survives merges where `lastModified` does not.
  Verified against the real vault blob: 13 piles → 7, all six demo entries gone, all seven
  real piles intact with unchanged entry counts.

## [3.80] - 2026-07-20 — PRODUCTION

**The PocketBase migration is live for all users.** Production went v3.78b → v3.80,
promoting the whole of Groups A–F in one release (`cp beta/index.html index.html`, a plain
copy — `APP_VERSION` derives the " BETA" suffix from the path at runtime). Tag `v3.80`.

Unblocked by device verification on **iPad Safari** of v3.79v and v3.79w: signup, import,
save reaching `ACCOUNT SYNCED`, `OFFLINE (local only)` when disconnected, reconnect
syncing, and the same again after the backend moved to `api.compostlogger.com`.

- Accounts (email/password), cloud sync, first-login data migration, analytics consent.
- Backend: `https://api.compostlogger.com` (Caddy + Let's Encrypt, CORS locked).
- **Google Drive is retained and still works** — removal is Group G, deferred ~2026-07-27.
  PocketBase takes precedence when signed in; unmigrated users keep syncing to Drive.
- `sw.js` cache key → `compost-logger-v3.80`.

> **Version convention changed here.** **Beta builds always carry a letter; production
> builds never do.** That is why this shipped as v3.80 rather than v3.79w, and why
> promoting a lettered build — as `v3.77q` and `v3.78b` were — is retired.
> *(Refined again on the same day: a line is promoted as **its own** number, not the next
> one. See the v3.82 entry.)*

> **Rollback note:** production is no longer the untouched Drive-only build. The pure-Drive
> fallback is now the `v3.78b` **tag** only. See ROLLBACK in PROJECT.md, including what
> falling back would cost a user whose piles already live in an account.

## [3.79b–3.79q] - 2026-07-15 [beta] — reconstructed

Sixteen beta builds made on 2026-07-15 in a session that left no notes. **Reconstructed
2026-07-20 from commit messages and diffs**; see PROJECT.md's July 15 entry for the
per-build table and what remains uncertain. All of it shipped to production with v3.80.

### Changed — biological model (live in production)

> Affects the **Compost Academy stage model** (Stage 1-4 satisfaction, READY times, cycle
> bars, TURN NOW). Verified July 20 that the **PFRP figures are unaffected**: `pfrpStatus()`
> uses `strictMinTemp` and gives no credit after the last reading. Flagged for review before
> any compliance claim — see TODO.md.
- **v3.79b** — segmented stage bars derive their band from `displayTemp` (honouring the
  AVG/MIN display basis) instead of raw `core1`, which could contradict the headline status.
- **v3.79c** + **v3.79e** — a logged turn closes its cycle regardless of the turn reading's
  own temperature; `calcSmartTimer` gains a `betweenCycles` state so a just-turned pile
  stops showing TURN NOW.
- **v3.79d** — active-cycle extrapolation cap **8h → 24h**. A pile logged once and left hot
  now credits up to a full day as thermophilic/READY.

### Added
- **v3.79f** AVG column in the on-screen log table · **v3.79g** turn/water/moisture-only
  entries (no temperature required) and stepped moisture rises · **v3.79h** watering in the
  PDF log table and turn history · **v3.79j** FIT/EXPAND chart mode (`ca_chartExpand`) ·
  **v3.79k** collapsible probe-spread and heating-rate mini charts · **v3.79l** Saved
  Recipes in Settings with a LOAD action.

### Fixed
- **v3.79i**, **v3.79n**–**v3.79q** — water-label overprinting and chart presentation,
  iterated across five builds · **v3.79m** — Excel import explicitly skips avg/average
  headers so they cannot bind to a temperature column.

> **Not recorded anywhere:** whether any of this was device-tested, what "Task 2" was (the
> bodies cite Tasks 1 and 3–12), or why there is no `v3.79a`. These builds touched only
> `beta/index.html` — never `sw.js`, which is why its cache key drifted at `v3.78b` until
> v3.79r.

## [3.79] - 2026-07-11 [beta]

PocketBase migration line (replacing Google Drive sync). Ships from `/beta/`; additive
during the transition (Drive/GSI keeps working until Group G's import-then-remove).

**Groups A–F landed 2026-07-20**, followed the same day by two fixes from the first
real-device test and the move to a real domain. Beta went v3.79q → **v3.79w**, tagged at
each step (`v3.79r` … `v3.79w`) — see the ROLLBACK section of PROJECT.md for the revert
procedure. Backend is live at `https://api.compostlogger.com`. (Production was v3.78b at
the time; it has since been promoted to v3.80 and then v3.82 — see above.)

**Status:** v3.79v and v3.79w were verified on iPad Safari, and the line was **promoted to
production as v3.80** — see above. Group G (Drive/GSI removal) is **deferred one week
(~2026-07-27)**; Drive remains the fallback until it has run in production for a while.

### Added
- **v3.79t — Group F (account UI).** The PocketBase migration is now reachable by a user.
  `updatePbUI()` — the renderer every `pb*` function has been calling behind a `typeof`
  guard since Group B — maps all eight `pbStatus` values to the header dot and label. New
  sign-in/sign-up overlay (`openAuth` / `authSubmit` / `authToggleMode`) with email and
  password, Enter-to-submit, `autocomplete` hints for iOS Keychain, client-side length
  validation on signup only, and a submit button that disables while a request is in
  flight. New Settings ACCOUNT card with status, email and sign-out.
- **v3.79t — Group E (analytics consent).** `pbSetAnalyticsOptIn()` writes consent via a
  dedicated single-field PATCH (never folded into `pbSaveNow`, which could push a stale
  local default over a cloud opt-in), `pbLoad` restores it from the vault, and a Settings
  row lets a user change their mind. Opt-in checkbox on signup, unchecked by default.
  Wiring only — no analytics pipeline exists, and the copy says so.
- **v3.79s — Group D (first-login migration).** A decision now sits in front of the first
  vault write. `pbFirstRunDecision()` classifies what the device holds via
  `pbLocalDataState()` (`empty` / `sample-only` / `real`) and only prompts when real data
  is at stake; `pbAdoptCloudOnly()` handles the destructive "use the cloud version"
  answer, and the choice is remembered per (device, account) in `pb_import_<userId>` so
  it asks once. On import, the merged result is pushed immediately rather than waiting
  for the next edit, and a toast confirms the pile count.
- **v3.79s — the onboarding demo pile no longer reaches real accounts.** New sample piles
  carry `isSample:true`; `isSamplePile()` also falls back to a name match so devices from
  earlier builds are covered. A device holding nothing but demo data signs in silently
  and seeds an empty vault.
- **v3.79r — Group C (storage/sync).** PocketBase read/write path: `pbLoad()` fetches (or
  creates) this user's vault and merges it in; `pbSaveNow()` does PULL-merge-PUSH with the
  record's `updated` stamp as an optimistic-concurrency baseline. `pbBuildPayload()` writes
  the full `ca_v5` shape plus the four separate-key settings (`displayBasis`, `showPFRP`,
  `pilesSortMode`, `entriesSortMode`), `pbApplySettings()` restores them, and
  `setPbStatus()` drives PocketBase status without touching Drive's. `pbLoad` is invoked
  from `pbSetAuth`, covering both login and session restore.
- **v3.79r — Group A execution (server).** Ran the runbook on the DigitalOcean box:
  PocketBase 0.22.21 version-pinned under systemd, `vaults` collection imported and
  verified, HTTPS via a Cloudflare Tunnel (also under systemd). Caddy/TLS skipped pending
  a domain. `PB_BASE_URL` now points at the tunnel.
- **Group A (infra, no app code).** `deploy/pocketbase/` — deployment runbook, importable
  blob-per-user `vaults` collection schema, systemd unit, and Caddy TLS template.

### Changed
- **v3.79t — Drive connect moves to Settings.** The header keeps one status line;
  PocketBase takes precedence over Drive whenever a session exists (`updateDriveUI` and
  `updatePbUI` yield to each other on complementary guards, so exactly one renders). A
  Drive-only user's header is unchanged — which matters, since every existing user is
  one. `CONNECT DRIVE` stays in the DOM but renders only from the Settings Drive card.
- **v3.79r — shared cloud merge.** The two near-duplicate Drive merge blocks (~115 lines in
  `initDriveStorage` and `driveSaveNow`) collapse into one `mergeCloudData(remote, opts)`
  used by both Drive and PocketBase. The two blocks were *not* identical — only the connect
  path merged recipes, adopted remote `ingHist`/`tempUnit`, renamed same-name piles to
  "— Local Copy", and guarded against a remote file with no `sites` array — so those four
  differences became `opts` flags and each Drive call site passes the flags reproducing its
  previous behavior exactly. Verified byte-identical against the pre-extraction code across
  6 remote fixtures on both paths (12/12).
- **v3.79r — `save()` prefers PocketBase.** When signed into PocketBase, `save()` pushes
  there instead of Drive, so a migrated user does not write to two competing merge
  authorities. Unmigrated users are unaffected and keep syncing to Drive. Still
  localStorage-first and fire-and-forget, so offline behavior is unchanged. `forceSyncNow`
  and the `online`/`offline`/`beforeunload` handlers follow the same preference; the unload
  warning is now backend-neutral (a migrated user has no "SYNC NOW" button).
- **Group B (auth layer).** PocketBase email/password auth in `beta/index.html`: a single
  configurable `PB_BASE_URL` constant and `pbApi` / `pbSignup` / `pbLogin` / `pbLogout` /
  `pbRestoreAuth` (raw `fetch`, no PB JS SDK). Session persists in the `pb_auth`
  localStorage key; `pbRestoreAuth()` validates it on load via `auth-refresh` and makes
  zero network calls when no session is stored. No Google popup. Storage/sync (Group C)
  and login UI (Group F) not yet wired, so the auth functions are callable but not yet
  surfaced. Drive/GSI untouched (removed in Group G).

### Changed
- **v3.79w — planned app-domain cutover is additive, not a redirect.** When the *app*
  moves to compostlogger.com it must ship a migration banner on the `github.io` build
  first (localStorage does not follow a user across origins, so anyone who has not signed
  in would arrive at an empty app), keep both URLs live rather than redirecting (installed
  PWAs and home-screen shortcuts point at the old origin, and a redirect can leave a stale
  service worker serving the old build), and add the new origin to PocketBase `--origins`
  *before* the app is served from it. Checklist in TODO.md.
- **v3.79w — backend moved to `https://api.compostlogger.com`.** Real domain, real TLS.
  Caddy fronts PocketBase with a Let's Encrypt cert (`tls-alpn-01`, auto-renewing);
  PocketBase stays bound to `127.0.0.1:8090` so Caddy is the only public path. `PB_BASE_URL`
  is now a **stable** hostname, replacing the Cloudflare quick tunnel that minted a new
  name on every restart. The tunnel keeps running as a break-glass fallback.
- **v3.79w — CORS locked to `https://aalkhalifa.github.io`.** Enforced by PocketBase's
  `--origins` flag rather than at the Caddy layer: PocketBase already emits CORS headers,
  so adding them in Caddy too would send two `Access-Control-Allow-Origin` headers, which
  browsers reject outright. Note this means a `file://` or `localhost` build can no longer
  call the API — local testing needs that origin added to `--origins` temporarily.

### Fixed

- **v3.79v — the onboarding demo pile no longer reaches accounts, and its duplicates
  clear themselves.** A real vault had accumulated `Demo Pile — 30 Days` plus five
  `— Local Copy` duplicates. Two causes: Group D only dropped the sample pile when it was
  the *only* thing on the device, so a device with real piles uploaded it too; and
  rename-on-conflict fired on every load, because a reinstall regenerates the demo pile
  with a **new id** while the vault still holds the old one — same name, different id, so
  each sign-in minted another copy instead of converging. `pbBuildPayload` now filters
  sample piles out of the vault payload, and since every write replaces `data` wholesale,
  the next successful save purges junk an earlier build already uploaded. `mergeCloudData`
  gains a `dropSamplePiles` opt (PocketBase only — Drive is untouched and still verified
  byte-identical) so the junk is not pulled back down in the meantime.
- **v3.79v — an edited demo pile is never treated as sample data.** `isSamplePile` now
  returns false for any pile carrying `lastModified`, so a demo pile someone adopted as a
  real one is uploaded and kept normally rather than silently discarded.
- **v3.79v — `renamePile` did not stamp `lastModified`.** Renaming happens outside the
  active-pile path, so `save()` never stamped it — meaning a merge could revert a rename
  to an older remote copy. Latent since well before the migration.
- **v3.79u — the service worker was caching API responses, permanently breaking sync.**
  Found on a real iPhone: signup and import worked, then the header stuck on SYNC ERROR
  and saves never reached SAVED. `sw.js`'s fetch handler intercepted **every** GET,
  including cross-origin ones, and cached successful responses. `pbLoad`'s "does this
  user have a vault?" list GET was cached while the answer was still *no*; any later
  network hiccup served that stale empty list, so `pbLoad` took its create-a-vault
  branch, which the unique index rejected with 400 — permanently, because `pbVaultId`
  never got set and every subsequent save retried the same doomed create. The handler now
  only touches same-origin requests and a small allowlist of static asset CDNs; all API
  traffic (PocketBase, Google Drive, Open-Meteo, Anthropic) bypasses the worker entirely.
  The same bug would have served stale Drive and weather data.
- **v3.79u — `pbLoad` now self-heals a phantom "no vault".** The list rule returns
  `200` with an empty `items` array for anything it filters out, so "you have no vault"
  and "I could not see your vault" are indistinguishable. When the follow-on create is
  rejected by the unique index, `pbLoad` re-queries — with a cache-busting URL, so a
  stale cache entry cannot defeat the recovery — and adopts the existing vault.

The rest of these were latent bugs found by building the next layer on top, not by review.

- **v3.79s — first login uploaded the local vault silently.** `pbLoad`'s create branch
  POSTed the entire local vault the moment a user authenticated — no consent, and the
  onboarding demo pile included, which then synced to every device on that account. Both
  branches now route through the Group D decision.
- **v3.79t — consent leaked between accounts.** `pbLogout` cleared token and vault state
  but not `pbAnalyticsOptIn`, so an account created after signing out of another in the
  same session had its vault built with the previous user's opt-in.
- **v3.79t — `showToast` rendered a dead UNDO button on every call.** It was hardcoded
  into the markup, so any informational toast showed an UNDO that did nothing —
  including Group D's import confirmation, which had already shipped. Now rendered only
  when there is something to undo.
- **v3.79t — expired sessions failed silently.** `pbRestoreAuth` called `pbLogout()` on a
  failed refresh with no user-facing signal: the header read NOT SIGNED IN and edits
  quietly stopped syncing. It now says so, and an offline boot keeps the session rather
  than signing the user out for what is only a network problem.
- **v3.79t — a failed signup could strand a user.** If the account was created but the
  follow-on login failed (email verification, or a dropped connection), retrying reported
  the email as already registered — a dead end. The failing leg is now tagged and the
  form switches to sign-in with "Account created. Sign in to continue."
- **v3.79s — "1 entries" grammar** in Group D's destructive confirm, caught by its
  decision-matrix harness.
- **v3.79r — `sw.js` cache key had drifted** at `compost-logger-v3.78b` while beta
  advanced through v3.79b–q, so the service worker could serve stale assets offline.

## [3.78] - 2026-07-11

Promoted to production on 2026-07-11 (git tag `v3.78b`; production went v3.77q to
v3.78b) — `cp beta/index.html` to root `index.html`, a plain copy. Sub-revisions below
are newest first: v3.78b, v3.78a, v3.78.

### Added
- **LICENSE** — Proprietary / All Rights Reserved (c) 2026 Abdulla Al-Khalifa /
  Roots of Arabia. Viewing browser-served source grants no reuse rights.
- Opened the **v3.78** beta line (fresh beta after the v3.77q promotion).

### Changed
- **v3.78b** — Renamed the "EXPORT ALL PILES" label in the DATA settings card to
  **"Download My Data"** (the export itself was completed in v3.77q).

### Fixed
- **v3.78a — Service worker never registered on the beta.** The page registered a
  relative `sw.js`, which resolved to `/beta/sw.js` from the beta folder and 404'd
  (caught silently). Registration now derives the repo root from `location.pathname`
  (strip the page filename, then a trailing `beta/`) and registers the root `sw.js`,
  so it works from both `/` and `/beta/` with no hardcoded repo path. The root
  service worker's default scope covers `/beta/`. Because the path is computed at
  runtime, promotion (`cp beta/index.html` to root) stays a plain copy with no edits.
  Network-first caching strategy unchanged.

## [3.77q] - 2026-07-11

Promoted to production on 2026-07-11 (git tag `v3.77q`; production went v3.75 to
v3.77q). Fixes the three priority bugs plus a broken service worker.

### Fixed
- **siteId lost on Google Drive sync.** Site assignments reverted to "Uncategorized"
  after a sync. The Drive upload payload now matches the full `ca_v5` shape
  (`{piles, sites, recipes, ingHist, tempUnit, volumeUnit, containerUnit,
  deletedPileIds}`). Both merge paths — connect (`initDriveStorage`) and sync
  (`driveSaveNow`) — now merge `sites` by id (local wins on conflict), preserve a
  pile's `siteId` when an older Drive copy lacks it, skip the site merge when the
  Drive file has no `sites` array (so local sites are never wiped), and run
  `migrateSites()` after merging.
- **Runaway active-cycle times (500-900h READY).** The last entry's interval
  extended to `now`, so an overdue pile accumulated hundreds of "ready" hours. Added
  a `cappedNow(lastTs)` helper that caps active-cycle extrapolation at 8h past the
  last entry, applied in all four affected functions: `computeIndependentStages`,
  `classifyCycleTime`, `buildChronologicalSegments`, and `computeSatisfiedStages`.
  `calcSmartTimer` inherits the cap. Corrected the misleading "Option B" comments.
- **Incomplete data export.** `exportAllJSON` now emits the full `ca_v5` shape
  (piles with `siteId`, `sites`, `recipes`, `ingHist`, `tempUnit`, `volumeUnit`,
  `containerUnit`, `deletedPileIds`) plus the separate-key settings (`displayBasis`,
  `showPFRP`, `pilesSortMode`, `entriesSortMode`) and `exportVersion` / `exportedAt`.
- **Service worker was never running.** `sw.js` had been corrupted with smart/curly
  quotes (`compost-v4` in curly quotes throughout), so the file did not parse and the
  service worker never registered on production or beta. Repaired to straight ASCII
  quotes, cache key set to `compost-logger-v3.77q`, network-first strategy retained.

## [3.77p] - 2026-07-05

Baseline beta prior to this changelog (last pre-session commit). Feature-complete
field logger: multi-probe cores, sites with GPS, ambient temperature (manual +
Open-Meteo + backfill), photo scanning, watered tracking, PFRP toggle, chart
overlays, display-basis toggle, volume units, Excel/CSV import, Google Drive sync
(merge on connect, rename-on-conflict), multicolor stage bars, smart heat labels,
PDF report, and a sample pile on first run.

Known bugs present at this baseline (all fixed in 3.77q): siteId dropped on Drive
sync, inflated active-cycle READY times, and an incomplete JSON export.

## Earlier releases (v3.0 - v3.75) - reconstructed

Production `index.html` shipped versions v3.0 through v3.75 before this changelog
was started; v3.76 and v3.77p lived in the `beta/` file. These commits were all
bare "Update index.html" / "Update sw.js" web edits with **empty commit messages**,
so per-version change details are not recoverable from git history. The list below
is a reconstructed **version -> first-appearance-date** ledger only (dates are when
each version string first appears in a commit; some same-day versions may be listed
by first-seen rather than strict release order). Newest first.

- **v3.75** - 2026-06-17
- **v3.73** - 2026-06-16
- **v3.72** - 2026-06-16
- **v3.70** - 2026-06-16
- **v3.69** - 2026-06-16
- **v3.68** - 2026-06-16
- **v3.67** - 2026-06-14
- **v3.66** - 2026-06-13
- **v3.65** - 2026-06-13
- **v3.64** - 2026-06-13
- **v3.61** - 2026-06-13
- **v3.60** - 2026-06-13
- **v3.58** - 2026-06-13
- **v3.57** - 2026-06-13
- **v3.56** - 2026-06-12
- **v3.55** - 2026-06-12
- **v3.54** - 2026-06-12
- **v3.53** - 2026-06-06
- **v3.52** - 2026-06-06
- **v3.51** - 2026-06-05
- **v3.50** - 2026-06-05
- **v3.49** - 2026-06-05
- **v3.48** - 2026-06-05
- **v3.47** - 2026-06-05
- **v3.46** - 2026-05-31
- **v3.45** - 2026-05-29
- **v3.44** - 2026-05-29
- **v3.43** - 2026-05-24
- **v3.42** - 2026-05-24
- **v3.41** - 2026-05-24
- **v3.40** - 2026-05-24
- **v3.39** - 2026-05-24
- **v3.38** - 2026-05-24
- **v3.37** - 2026-05-23
- **v3.36** - 2026-05-22
- **v3.35** - 2026-05-20
- **v3.33** - 2026-05-19
- **v3.32** - 2026-05-19
- **v3.31** - 2026-05-18
- **v3.30** - 2026-05-18
- **v3.29** - 2026-05-18
- **v3.28** - 2026-05-18
- **v3.25** - 2026-05-18
- **v3.24** - 2026-05-17
- **v3.23** - 2026-05-17
- **v3.22** - 2026-05-17
- **v3.21** - 2026-05-17
- **v3.20** - 2026-05-17
- **v3.19** - 2026-05-17
- **v3.18** - 2026-05-17
- **v3.17** - 2026-05-17
- **v3.16** - 2026-05-17
- **v3.15** - 2026-05-17
- **v3.14** - 2026-05-17
- **v3.13** - 2026-05-17
- **v3.12** - 2026-05-17
- **v3.11** - 2026-05-17
- **v3.10** - 2026-05-17
- **v3.9** - 2026-05-17
- **v3.8** - 2026-05-17
- **v3.7** - 2026-05-17
- **v3.6** - 2026-05-17
- **v3.5** - 2026-05-16
- **v3.4** - 2026-05-16
- **v3.3** - 2026-05-15
- **v3.2** - 2026-05-15
- **v3.1** - 2026-05-15
- **v3.0** - 2026-05-15 (earliest commit in repo)
