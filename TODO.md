# Compost Logger — Task List

> One source of truth for what's next.
> Updated: December 18 2026
> **Production: v3.83** (July 22 2026) — privacy policy published and linked from sign-in
> and Settings; carries v3.82's PocketBase accounts + demo-pile fix, Drive retained
> **Beta: `v3.85a`** — BUILT on branch `claude/v3.85a`, **not yet pushed**: PDF "Thermophilic
> started" no longer contradicts PFRP, PDF chart as JPEG at 2x (8.4 MB → est. ~0.3 MB), long
> elapsed times in days, last x-axis label overlap. **Device check pending** (generate a PDF on
> iPhone and iPad: size, chart sharpness on print, white background; home card / status card
> durations; FIT chart last label). Ships with or after `v3.84b`.
> **Previous beta: `v3.84b`** — **deployed to beta** (pushed to `main` Dec 18 2026; smoke-tested in a
> browser, M and L water labels visible): single-letter
> water labels (fixes v3.84a's overlap), XSS escaping, CSV formula guard, SW/manifest relative
> paths, privacy back button, retired `beta/sw.js`. **Device check of the privacy BACK TO APP
> button (installed PWA) still pending.** The push also changed the shared root `sw.js`,
> `manifest.json` and `privacy.html` for production users (accepted, low risk; see CHANGELOG).
> Ships as `v3.84` once the device check passes
> Backend: https://api.compostlogger.com (stable, TLS, CORS locked)
> Versioning: **beta always has a letter, production never does**. A line opens at `v3.84a` and ships as `v3.84` — no gaps.

---

## 🔴 NOW — v3.83 is in production

The PocketBase migration is **live for all users**. Groups A–F shipped; v3.79v and v3.79w
were verified on **iPad Safari** (signup, import, `ACCOUNT SYNCED`, `OFFLINE (local only)`,
reconnect sync — and again after the domain move), which unblocked Group H. Production went
v3.78b → v3.80 → v3.82 (demo-pile purge fix) → **v3.83** (privacy policy published and
linked, July 22 — also verified on iPad Safari before promotion). **Drive is retained and
still works.**

- [ ] **Watch production for a few days.** Every existing user is a Drive user who now sees
  an account UI for the first time. Things worth checking early: nobody is stuck on SYNC
  ERROR, Drive-only users see an unchanged header, and no unexpected `— Local Copy`
  duplicates appear in vaults.
- [x] **Vault self-clean — CONFIRMED July 20 2026.** Failed on v3.80 (the v3.79v filter was
  defeated by its own data-loss guard: `mergeCloudData` stamps `lastModified` on every
  merged pile, which the guard read as "user edited this"). Fixed in v3.81a and verified on
  the real account: **13 piles → 7**, all six `Demo Pile` entries gone, all seven real piles
  intact — checked by diffing pile ids *and individual entry ids* against a pre-fix
  snapshot, plus `sites`/`recipes`/`ingHist`/units/settings all unchanged. A later sync
  stayed clean, which is the case that matters since the original bug minted a duplicate on
  every sign-in. **Promoted to production as v3.82.**
- [ ] **🟡 v3.84a water labels — ADDRESSED in `v3.84b`, deployed to beta Dec 18 2026 (browser smoke test: M and L labels visible); iPad check pending.**
  Labels are now one letter (**L / M / H**, `W` when no amount), so a rotated label is ~13px
  tall instead of ~45-60px; the stagger is **10% / 28%** on both charts (~32px apart on the
  ~180px PDF plot, more than twice a label's extent, and the 10% level clears the clamp
  zone). A key sits under the screen chart and under the PDF chart image. The water
  **quantity is no longer on the chart**; the entries table shows the amount letter and
  quantity beside the droplet (`💧 M 20`), and the PDF tables show them as before.
  `test/g-chart-annotations.js` now runs the app's own label code for every entry shape and
  asserts **separation vs. rotated extent** on the tightest plot; it fails on v3.84a and on
  the old text with the new gap. **Still only the device settles it:** iPad Safari, pile
  with 2+ waterings, portrait + landscape, FIT + EXPAND, and a generated PDF.
  The original July 26 record follows.

  **🔴 v3.84a — water labels: DEVICE CHECK FAILED July 26 2026. Diagnosed, NOT fixed.**
  Deployed to beta and checked on iPad: **one of the two water labels is still not visible.**
  Production is unaffected (`v3.83`); the defect is live in beta only. **Nothing was changed
  in response — the session was stopped at the diagnosis on purpose.**

  **Diagnosis (from reading `chartjs-plugin-annotation@3.0.1` via `npm pack`, not from the
  symptom).** The percent fix worked as designed and the label is *not* ejected —
  `calculateLabelPosition` feeds the clamp `rotatedSize(...).h`, so with no `yAdjust` a label
  cannot leave the plot. The label is **hidden, not missing**:
  - At `rotation:90` a label's vertical extent is its unrotated **text width** — `W Medium` at
    `font.size:8` is **~40-50px tall**, not the ~12px the font size suggests.
  - The stagger gap is `26% - 12% = 14` points ≈ **~28px on a ~200px plot** — smaller than the
    labels are tall, so they overlap, and a **solid `backgroundColor`** means the later
    annotation paints over the earlier one.
  - The clamp then **compresses the gap further**: the `12%` level is inside its own
    `padding + halfSize` zone and gets pushed up toward the `26%` one.

  **⚠️ The `74%`/`88%` contingency in the plan is WRONG — do not apply it.** It carries the
  same 14-point gap and would overlap in the top zone instead of the bottom. Scratch it.

  **✅ CONFIRMED on device July 26 2026: the missing label was underneath the other one.**
  The gate is answered and the overlap diagnosis holds — the clamp behaves as the plugin
  source says, ejection is genuinely closed, and the only remaining defect is two labels drawn
  on top of each other. The falsifying alternative (label outside the plot) did not occur.

  **What a fix has to satisfy — nothing here is decided, no code was written:** separation
  between the two stagger levels must exceed one label's **text width** (~40-50px on screen),
  not its font size — roughly **25+ percentage points apart on a ~200px plot**, scaling with
  plot height, so the PDF's 800x300 canvas is the binding case exactly as it was for the
  original bug. Whether two levels even fit in the bottom zone is an open question; a single
  level, shorter label content, and a collision-aware offset are all live options.

  **`test/g-chart-annotations.js` is green on the broken build and will stay green through a
  bad fix.** It asserts no `yAdjust`, percentages in the bottom half, screen/PDF parity, and
  the 3.0.1 pin — all true right now. Whatever the fix is, the guard needs to test *separation
  between labels*, not just where each one is placed. See the note in Standing notes.

- [x] ~~**v3.84a — water-label placement, BUILT, AWAITING iPAD CHECK (July 26 2026).**~~ Water
  markers on the chart placed their rotated `W Light/Medium/Heavy` label with a pixel
  `yAdjust`. In chartjs-plugin-annotation 3.0.1 the clamp that keeps a label inside the plot
  (`adjustLabelCoordinate`) runs **before** `yAdjust` is added and never sees it, so any
  offset larger than the remaining plot height silently draws the label outside the plot —
  over the legend or off the canvas. Needs 2+ watered entries to show, which is why it
  survived v3.79n–q. Both charts now position the label as a **percent of plot height**
  (`12%` / `26%`, up from the bottom) with no `yAdjust` at all, so the clamp is the last word
  and ejection is structurally impossible. New `test/g-chart-annotations.js` guards the class
  (no `yAdjust` on a water label, percentages in the bottom half, screen and PDF identical,
  plugin pinned at 3.0.1) and was mutation-tested against the v3.83 markup — 7 of 9 fail
  there, each naming the cause. Suite is now **108 checks across 6 suites**.
  **Check on iPad Safari on a pile with 2+ waterings:** both stagger levels fully inside the
  plot, portrait and landscape, FIT and EXPAND, **and in a generated PDF** (the 800x300 PDF
  canvas is the tightest for vertical room). ~~**If the labels appear at the *top* instead,
  swap the two percentages to `74%`/`88%`**~~ — **that contingency was wrong, see the open
  item above.** The plugin behaviour this rests on is recorded in PROJECT.md > Architecture
  Notes > *Chart annotations*; the approved change list, including the alternatives rejected
  on sequencing, is in `docs/plans/2026-07-26-v3.84a-water-labels.md`.

  **Outcome: the check was done July 26 and FAILED.** Kept here because the reasoning that
  led to this build is still the best account of *why* the pixel `yAdjust` had to go — that
  part was right, and the fix genuinely closed the ejection failure mode. It just was not the
  whole defect. Superseded by the open item above.
- [ ] **Group G — Drive/GSI removal, deferred to ~July 27 2026.** Now that production runs
  on PocketBase, Drive is the fallback for anyone who has not migrated. Let it sit a week
  before deleting it.

  **The `v3.84a` line is already open** — it was opened July 26 by the water-label placement
  fix (see NOW, below), not by Group G. Group G and the riders below land as `v3.84b`
  onward, so the water fix gets an iPad check with exactly one visual change to judge.

  **The line carries these riders** — each is too small to justify its own release, and all
  need the same beta soak and device check, so they ship together:
  - [x] **`history.back()` in `privacy.html`'s BACK TO APP anchor** — DONE in `v3.84b`
    (root and beta copies, byte-identical; falls back to the href with no history or a
    cross-origin referrer). **Still needs the iPad standalone-PWA check**; if bfcache does
    not restore the form, drop it and leave the limitation accepted. See Operational.
    **If BACK TO APP still reloads, try removing `target="_blank"` on the two in-app privacy
    links** (sign-in overlay and Settings > ABOUT): a new tab has `history.length` 1, so
    `history.back()` never runs and the fallback link reloads the app.
  - [x] **The stale 8h/24h freeze-cap comment** — DONE in `v3.84b` for `beta/index.html`
    (four comments said 8h). Production `index.html` picks it up on promotion.

  Note the riders touch `privacy.html` and comments only, while Group G heavily edits
  `mergeCloudData`. If Group G slips again, the riders are trivially separable — do not
  let them wait indefinitely on it.

### ⚠️ Before making any compliance claim

- [ ] **Review the three July-15 biological-model changes against the intended model.**
  They are live in production (v3.82), were made in a session that left no notes, and have
  not been reviewed by anyone outside it. **The 24h cap is deliberately left as-is for now
  — this is a review gate, not a bug report.** Reconstructed in PROJECT.md's July 15 entry.

  | Build | Change | Judgement needed |
  |---|---|---|
  | `v3.79b` | Segmented stage bars derive their band from `displayTemp` (honours AVG/MIN basis) instead of raw `core1` | Should the *visual stage bars* follow the user's chosen display basis, or should they always be strict like PFRP? |
  | `v3.79c` / `v3.79e` | A logged turn closes its cycle regardless of the turn reading's own temperature — closure depends on whether a stage was satisfied *earlier* in the cycle | Is "turn closes the cycle it belongs to" right, or should a turn logged below the band floor leave the cycle open? |
  | `v3.79d` | `cappedNow()` extrapolation cap **8h → 24h** — one reading on a hot pile credits up to a full day of thermophilic/READY time | Is 24h of unlogged time a defensible inference about a real pile? 8h was the original judgement. |

  **Scope, verified in code July 20 — narrower than first assumed.** These affect the
  **Compost Academy stage model** (Stage 1-4 satisfaction, READY/thermophilic times, cycle
  bars, TURN NOW). They do **not** affect the PFRP figures: `pfrpStatus()` uses
  `strictMinTemp` (coldest probe, ignores display basis) and gives **zero** credit after
  the last reading — it never calls `cappedNow`. "Avg PFRP days" and "Windrow-PFRP pass
  rate" are unaffected by all three.

- [ ] **Rename or re-scope `complianceTemp()`.** It is a **legacy alias that now returns
  `displayTemp`** — it follows the AVG/MIN display basis despite the name. It feeds stage
  satisfaction, degree-hours-above-threshold, and the "first entry ≥131°F" figure shown in
  the Operation Summary and PDF. Only `pfrpStatus` uses the strict minimum. The name
  invites exactly the wrong assumption in exactly the place it matters; either rename it
  (e.g. `bandingTemp`) or make it strict, but decide deliberately.

  Note the app already disclaims correctly in code — *"On-pile temperature record, NOT a
  certified test"* — and that wording should survive any change here.

### Security (review of Dec 18 2026)

- [x] **XSS: user, imported, synced and AI-scan values were concatenated into `innerHTML`
  unescaped** — DONE in `v3.84b` (beta). Every field escaped; ids in inline handlers go
  through the new `escJs()`; the calendar button passes a pile id instead of the name.
  Guarded at runtime by `test/h-escaping.js`. **Production `index.html` is still
  vulnerable until promotion.**
- [x] **CSV formula injection** — DONE in `v3.84b`: text cells starting with `= + - @`
  tab/CR are quote-prefixed; numbers untouched.
- [x] **JSON export `exportVersion` hardcoded `v3.77q`** — now `BUILD_VER` (`v3.84b`).
- [x] **Stale `beta/sw.js` (v3.77p) served `api.compostlogger.com` responses cache-first** on
  devices that registered it before v3.78a — retired in `v3.84b` as a self-unregistering
  worker. **Its `KEEP` key must be bumped with the root `CACHE` key on every deploy**
  (`test/sw-cache-policy.js` fails if they drift).
- [ ] **Anthropic API key lives in `localStorage` and is sent from the browser**
  (`anthropic-dangerous-direct-browser-access`). Any XSS reads it; the escaping above
  closes the known paths. Longer term, proxy the photo scan through the backend so the key
  never reaches the device.
- [ ] **No Content-Security-Policy.** Inline handlers and inline script make a strict CSP
  impossible without a refactor; a CSP restricting `connect-src`/`img-src` to known hosts
  is still worth evaluating before compostlogger.com.

### Before pointing compostlogger.com at the app

- [x] **`sw.js` precache paths are relative and `manifest.json` has `start_url`/`scope`
  `./`** — DONE in `v3.84b`. The old list hardcoded `/compost-logger/` and named a
  non-existent `icon-192.png`, so `addAll()` failed on **every** install and nothing was
  ever precached (offline relied on runtime caching alone).
- [ ] **`beta/index.html` links `manifest.json` relatively, which resolves to
  `/beta/manifest.json` — a 404.** Beta has no manifest at all. Decide whether beta should
  point at `../manifest.json` (it cannot, without breaking the plain-copy promotion rule)
  or carry its own.

- [ ] **Migration banner + dual-URL cutover.** When the app itself moves to
  compostlogger.com, do it additively rather than as a hard switch:
  - **Add a migration banner to the `github.io` build** prompting users to sign in, so
    their data reaches an account before they follow the new URL. A user who moves domains
    with only localStorage data would land on a fresh origin with an empty app — different
    origin means different localStorage.
  - **Keep both URLs live; do not redirect.** Installed PWAs, home-screen shortcuts and
    bookmarks all point at the old origin, and a redirect can leave a stale service worker
    serving the old app from cache. Retire the old URL only once traffic has actually moved.
  - **Update PocketBase `--origins` to include the new domain** *before* the app is served
    from it — the allowlist is currently pinned to `https://aalkhalifa.github.io` alone, so
    the new origin would be blocked on arrival. Keep **both** origins listed for as long as
    both URLs are live, comma-separated in `pocketbase.service`, then `daemon-reload` and
    restart PocketBase.

### Operational

- [ ] **Rotate the PocketBase admin password.** It was auto-generated during setup on
  July 20 2026 and **appeared in a chat transcript**. Stored at
  `/root/.pb_admin_password` (0600). Change it in the Admin UI
  (`https://api.compostlogger.com/_/`), then update that file — several runbook commands
  read it. Not urgent (admin API is not exposed publicly beyond the login form) but it
  should not stay indefinitely.
  **Now has a second consumer:** the nightly backup script authenticates with this file.
  Both read the same path so rotation stays a one-file change, but run
  `/usr/local/bin/compost-backup.sh` by hand afterwards to confirm — a mistake here
  breaks backups as well as the runbook snippets.
- [x] **Watch the first unattended backup runs — DONE July 26 2026.** Five clean unattended
  runs, **Jul 22-26**, no gaps and no alerts. Today's 02:10 run was the **first real Sunday
  weekly write** (as opposed to July 21's `FORCE_WEEKLY=1` rehearsal): it uploaded to
  `daily/` *and* `weekly/`, both verified by size and md5 against the local snapshot. The
  timer trigger and the Sunday branch are now both exercised in production, which closes the
  last untested link in the backup chain.
- [ ] **Confirm the R2 lifecycle rules are actually expiring objects.** They were set in
  the Cloudflare dashboard (`daily/` 7d, `weekly/` 28d) but **cannot be verified from the
  droplet** — a bucket-scoped token gets 403 on `GetBucketLifecycle`.
  **The check is now a single object rather than a count.** `compost-20260721-075122.zip` was
  deliberately kept in `daily/` on July 26 as a canary; it becomes lifecycle-eligible at
  **~06:29 UTC on July 28**. An identical copy sits in `weekly/` under the 28-day rule, so
  losing it costs nothing.
  - **Gone from `daily/` but still in `weekly/` after July 28** → both rules work and are
    correctly scoped per-prefix. Close this item.
  - **Still in `daily/` on July 29** → the `daily/` rule is not running. Investigate in the
    Cloudflare dashboard before the count climbs back into the guard.
  This is a cleaner signal than the original "has `daily/` stabilised at 7" test, which was
  unreadable while the prefix was still full of setup-day objects.
- [x] **R2 `daily/` pruned July 26 2026 — three setup-day objects deleted.** The prefix held
  **9** objects, four of them manual runs from July 21 (`062951`, `063716`, `065102`,
  `075122`). The script's guard aborts above 10, so the count was headed for **11 on the
  night of July 28** — about four hours *before* the earliest object became lifecycle-eligible.
  Because the guard sits **after** the upload and R2 verification, that would have fired a
  FAILURE alert on a backup that had already succeeded: the same false-alarm shape as the
  `set -e` bug from July 21, and the kind that teaches you to ignore the alert.
  Deleted the three that existed **only** in `daily/`; kept `075122` because `weekly/` holds
  an identical copy. Verified afterwards with the script's own counting command:
  `daily=6 weekly=2`, both guards PASS. Projection: Jul 27 → 7, Jul 28 → 8, then expiries
  start. **R2 has no versioning on this bucket, so those three are permanently gone** — they
  were byte-equivalent snapshots of the same 442 KB vault taken minutes apart, superseded by
  five newer verified backups and by the `weekly/` copy of the same day.
- [x] **Stale code comment: the freeze cap says 8h, the code does 24h. — DONE in `v3.84b`
  (beta; production on promotion).** `cappedNow()`
  caps at 24h (raised in v3.79d) but the comment above `computeIndependentStages` still
  says "capped at 8h past that entry", in **both** `index.html` and `beta/index.html`.
  Comment-only, zero behavior risk — fold into the next beta line rather than cutting a
  release for it. **That line is now `v3.84a`, as a Group G rider** (see NOW).
- [ ] **Find out what "Task 2" was.** Commit bodies from July 15 cite Tasks 1 and 3–12; no
  commit mentions Task 2, and the task list is not in this repo. May have been dropped,
  done elsewhere, or renumbered.
- [ ] **Self-serve account deletion.** `PRIVACY.md` tells users to email a request to have
  their account deleted. That should become a button in Settings that deletes the account
  and cascades to the vault record. Not urgent, but it is a stated commitment in a
  published policy, so it should not stay manual indefinitely.
- [ ] **Repoint healthchecks.io alerts** from `aalkhalifa@gmail.com` to
  `compostlogger.com@gmail.com`, the new project inbox. **Abdulla's task, recorded here
  only** — not for Claude to do.
- [ ] **Privacy link in standalone PWA reloads the app, losing half-typed signup
  credentials.** Accepted as minor (verified on iPad Safari, v3.83b). Fix options if it
  ever matters: preserve email (not password) in `sessionStorage`, or render the policy
  in-app - the latter costs a second copy of a legal doc. The link sits above the fields,
  so the natural order is read-then-type.
  **Try this first, it is cheaper than both:** the reload may be caused by our own
  `BACK TO APP` anchor in `privacy.html`, which navigates to `index.html` rather than
  going back. `history.back()` could let the app resume from bfcache with the form
  intact. Untested - it needs a device check, since bfcache behaviour in a standalone
  PWA is exactly the thing that cannot be reasoned about from the desk.
  **Scheduled: folded into the `v3.84a` line as a Group G rider** (see NOW). Not worth a
  release of its own — the current behaviour is already accepted.
  **Deployed to beta in `v3.84b` (Dec 18 2026); iPad standalone-PWA check pending.**
- [ ] **PocketBase 0.22.21 is version-pinned.** Upgrading to 0.23+ renames the admin API
  from `/api/admins/` to `/api/_superusers/`, which breaks every server-side snippet in
  PROJECT.md's *Operating this project* section and in `deploy/pocketbase/README.md`.
  Update both if the binary is ever upgraded — **and `/usr/local/bin/compost-backup.sh`,
  which authenticates the same way.** The backup would start failing nightly with
  `admin auth was REJECTED (HTTP 404)`; the alert says so explicitly.

- [ ] **Decide when to retire the Cloudflare tunnel.** It still fronts the same backend as
  a fallback. Once the domain has proven itself, `systemctl disable --now
  cloudflared-pocketbase` closes a second public path in. Its hostname still rotates on
  restart, so it is break-glass only, not a second endpoint.
- [x] **Pending kernel upgrade on the box — DONE, confirmed July 26 2026.** Box is running
  **6.8.0-136-generic**, up 3d 18h (so the reboot landed ~July 22). Verified after the fact:
  `pocketbase`, `caddy` and `cloudflared-pocketbase` are all active, and
  `api.compostlogger.com` returns health 200 over TLS — the `enabled` units did their job.
  Note the tunnel's fallback hostname **will have rotated**, as expected; it is break-glass
  only, so nothing depends on it until someone needs it.

- [x] **Nightly off-droplet backups — DONE July 21 2026.** The vault had **no backup of
  any kind** until this date. Now: PocketBase snapshot API at 02:10 UTC -> verified
  (size, `unzip -t`, contains `data.db`, md5 vs PB's own checksum) -> Cloudflare R2
  (`daily/` 7d, `weekly/` 28d via lifecycle rules) -> verified again by reading size and
  md5 back out of R2 -> healthchecks.io ping, which is gated on that verification rather
  than on the script having run. **Restore tested end-to-end**, not just documented:
  restored from an R2-downloaded archive into a throwaway instance and diffed against
  live by entry id — 7 piles, 227 entries, all identical. The Sunday-only weekly path
  was forced with `FORCE_WEEKLY=1` and restored from too, rather than left untested until
  July 26. Alerting was tested by inducing four distinct failures. Runbook:
  `deploy/pocketbase/BACKUP-RESTORE.md`. DO droplet snapshots deliberately declined.
  **Admin password rotation is deliberately NOT part of this work** — Abdulla is doing it
  in a separate focused session; see the Operational item above.

### Standing notes

- **Run `./test/run-all.sh` before and after any change to sync/merge logic.** Six suites,
  **108 checks**, no network or browser needed. `test/README.md` says what each one protects —
  and, importantly, documents how they have given false confidence before.
- **A green suite has now given false confidence three times, in the same shape each time.**
  The demo-pile fixtures were only ever local-only, so they never exercised the branch that
  stamped `lastModified`; the `file://` harnesses could not register a service worker, so the
  caching bug was invisible to all of them; and `g-chart-annotations.js` asserts where a label
  is *placed* while the defect is what a person can *see*. All three were green, all three
  were mutation-tested, all three were testing the property the author already believed.
  **The generalisation: a harness checks that the code says what you meant. It cannot check
  that what you meant was right.** For anything whose failure mode is visual or
  platform-dependent, the device is not a formality on top of the suite — it is the only
  instrument that measures the thing you actually care about.
- **Group G will heavily edit `mergeCloudData`.** `test/c-merge-equivalence.js` is the
  guard: it proves the shared merge still matches the pre-extraction Drive code. Once Drive
  is deleted that suite becomes meaningless and should be **removed in the same commit**,
  not left passing against code nobody calls.
- **Test the PWA over http(s), not `file://`.** Service workers do not register on
  `file://`, which is exactly why the API-caching bug survived every headless test.
- **Any manual `rclone` command against the backup bucket needs `--s3-no-head`.** R2
  returns 501 on the HEAD rclone issues after a successful PUT; without the flag the
  upload looks like it failed when the object actually landed.
- **Local testing needs a CORS exception now.** The backend only accepts
  `https://aalkhalifa.github.io`, so a `file://` or `localhost` build is blocked by the
  browser. Add that origin to `--origins` temporarily, or test the deployed build.
- **Rollback is ready.** Builds are tagged `v3.79r` … `v3.79w`, `v3.80`, `v3.81a`, `v3.82`;
  exact commands are in the **ROLLBACK** section of PROJECT.md, including the service-worker
  trap (a rollback needs a *new* `sw.js` cache key, never the old one). Note: **do not roll
  production back to `v3.80`** — it carries the broken demo-pile filter, and that fix is the
  only difference from v3.82.
- **The ephemeral-hostname caveat is retired.** If sign-in fails with "Can't reach the
  server", check `systemctl status caddy pocketbase` and the cert rather than hunting for
  a rotated tunnel name.

---

## 🟡 NEXT

- [x] **PocketBase migration (major) — SHIPPED July 20 2026, live in production as v3.82.**
  **Only Group G (Drive/GSI removal) is outstanding**, deferred to ~July 27 — see NOW.
  Scoped July 11; built July 20. The group-by-group record below is kept as reference for
  *why* things are shaped the way they are; it is not a task list any more.
  Decisions locked at scoping time: **blob-per-user** data model, **import-then-remove**
  Drive cutover, **existing DigitalOcean box + subdomain** hosting.
  - **A. Server/infra (outside repo):** PocketBase binary on the existing DO box behind
    a TLS subdomain; `users` (built-in) + one `vaults` collection (`user` relation,
    `data` JSON = full ca_v5 shape, `updated` autodate, `analyticsOptIn` bool); CORS
    allows the GitHub Pages origin.
    - **[DONE and LIVE, July 20 2026]** Executed on the DO box: PocketBase 0.22.21 pinned,
      under systemd, `vaults` imported and verified (fields, unique index, all 5 rules),
      superuser created, `PB_BASE_URL` set. Initially fronted by a Cloudflare quick tunnel.
    - **[COMPLETE, July 20 2026 — v3.79w]** Domain + TLS done: `api.compostlogger.com`
      behind Caddy with an auto-renewing Let's Encrypt cert, PocketBase still bound to
      localhost. CORS locked to `https://aalkhalifa.github.io` via PocketBase `--origins`
      (**not** at the Caddy layer — doing both sends duplicate ACAO headers and browsers
      reject that). Tunnel kept as a break-glass fallback. **Group A is fully done.**
  - **B. Auth:** add a single configurable `PB_BASE_URL` constant (all PB calls read from
    it); add `pbLogin/pbSignup/pbLogout/pbRestoreAuth` (+ `pbApi` helper) via raw `fetch`
    (no PB JS SDK — respects single-file + Safari/no-optional-chaining rules); store
    `pb_auth` in localStorage.
    - **[DONE in beta, July 11 2026 — v3.79 line]** Additive: functions added, callable,
      `pbRestoreAuth()` wired into load (no-op with no stored session). GSI/`CLIENT_ID`
      removal was moved to **Group G** (import-then-remove needs Drive alive during beta).
      Not yet surfaced in UI (Group F) or wired to sync (Group C). Untested end-to-end
      until PB is reachable (`PB_BASE_URL` still the `localhost:8090` placeholder).
  - **C. Storage/sync:** extract the duplicated merge into `mergeCloudData(remote)`;
    add `pbLoad()` + `pbSaveNow()` (PULL-merge-PUSH, same shape as driveSaveNow, with
    `updated`-based optimistic concurrency); repoint `save()` from driveSaveNow.
    - **[DONE in beta, July 20 2026 — v3.79r]** `mergeCloudData(remote, opts)` shared by
      both backends. The two Drive blocks were **not** duplicates (recipes, remote
      settings, rename-on-conflict, sites guard were connect-path only), so those became
      `opts` flags and each Drive site passes the flags preserving its old behavior —
      verified byte-identical over 6 fixtures x 2 paths (12/12), harness mutation-tested.
      `save()` prefers PB when signed in, else Drive. Concurrency is read-merge-write, not
      atomic (PB has no If-Match): a write landing between GET and PATCH can still be
      missed, but the union-by-id merge bounds the loss to an edit, never a whole pile.
  - **D. Migration path:** on first PB login detect local `ca_v5` (and optionally an
    existing Drive file) → one-tap import that pushes to the vault.
    - **[DONE in beta, July 20 2026 — v3.79s]** `pbFirstRunDecision` gates the first vault
      write; `pbLocalDataState` classifies empty / sample-only / real so the prompt only
      appears when real data is at stake. Declining is destructive (option (a)), so it
      takes a second confirm naming the exact pile + entry count and pointing at
      "Download My Data"; cancelling that second confirm falls back to import. Decision
      remembered per (device, account) in `pb_import_<userId>`. The demo pile is now
      flagged `isSample` (with a name fallback for older devices) and is never uploaded.
      **Drive-file import deferred** — local `ca_v5` already covers every Drive user, and
      it would add a third merge authority. Verified by an 18-case decision-matrix harness.
  - **E. Analytics consent:** opt-in checkbox on signup → `analyticsOptIn` (wiring
    only; analytics pipeline stays backlog).
    - **[DONE in beta, July 20 2026 — v3.79t]** `pbSetAnalyticsOptIn` writes via a
      dedicated single-field PATCH (deliberately not folded into `pbSaveNow`, which fires
      from `save()` and could push a stale local default over a cloud opt-in);
      `pbLoad` restores it from the vault; Settings row lets the user change their mind.
      Also fixed a consent leak: `pbLogout` did not clear `pbAnalyticsOptIn`, so a second
      account signed up in the same session inherited the first one's opt-in. Copy is
      honest that nothing is collected yet — there is still no pipeline and no privacy
      policy.
  - **F. UI:** swap DATA-card CONNECT/DISCONNECT/SYNC for login/signup/logout + email +
    status; `updateDriveUI` -> `updatePbUI`.
    - **[DONE in beta, July 20 2026 — v3.79t]** `updatePbUI` created (all 8 `pbStatus`
      values); sign-in/sign-up overlay with Enter-to-submit, iOS Keychain `autocomplete`
      hints, signup-only length validation, and an in-flight submit lock; Settings ACCOUNT
      card. `pbAuthErrorMessage` maps PocketBase failures to human text without leaking
      server strings, and keeps bad credentials opaque so accounts cannot be enumerated.
      Drive keeps its Settings card but loses its header button — one status line, PB
      takes precedence, Drive-only users see no change. Verified in a real (headless
      Chrome) browser end-to-end against the live backend, including both Group D
      migration prompts and the destructive decline path.
  - **G. Drive removal:** keep a one-time "import from Drive" during beta, then delete
    all Drive/GSI code once migrated.
    - **DEFERRED one week (~July 27 2026).** A–F are now verified on iPad Safari and live
      in production as v3.80, so the original reason (unproven on a device) is satisfied.
      It stays deferred because Drive is still the working backend for every user who has
      not signed up yet, and because production has only just started running on
      PocketBase — worth a week before deleting the fallback. Also note
      `mergeCloudData`'s Drive-only flags (`mergeRecipes`, `adoptRemoteSettings`,
      `renameOnConflict`, `strictSitesGuard`) and the two `updateDriveUI`/`updatePbUI`
      yield guards all become dead weight once Drive goes — G is the cleanup that
      simplifies them.
  - **H. Release — DONE July 20 2026.** Promoted as **v3.80** under the new convention
    (production = clean numbers, letters = beta only), tag `v3.80`. Plain
    `cp beta/index.html index.html`; `sw.js` key → `compost-logger-v3.80`. Unblocked by
    iPad Safari verification of v3.79v/w. Drive deliberately retained. Next beta line
    opened at v3.81.
  - **Deploy prerequisite — SATISFIED July 20 2026.** compostlogger.com registered on
    Cloudflare; `PB_BASE_URL` is the stable `https://api.compostlogger.com`.
  - **Out of scope (stays backlog):** relational per-pile records, instructor/share
    tokens, actual analytics pipeline. Capacitor and pointing the app at
    compostlogger.com are now near-term — see the cutover checklist in NOW.

- [x] **Custom domain — DONE July 20 2026.** **compostlogger.com**, registered on
  Cloudflare. `api.compostlogger.com` serves the backend (Caddy + Let's Encrypt); the apex
  is unused so far. Pointing the *app* at it is a separate job with its own checklist —
  see "Before pointing compostlogger.com at the app" in NOW.

---

## 💼 Business planning — nothing scheduled

> Direction set July 22 2026, recorded July 24. **None of this is scheduled**, and the
> ordering below is dependency order, not a queue. The principles behind these decisions —
> including what was rejected and why — are in **`DESIGN-PRINCIPLES.md`** at the repo root;
> read it before writing any onboarding, pricing or marketing copy.

- [ ] **Onboarding wizard — its own release line, AFTER Group G.** It touches settings,
  forms and PFRP display, so it does not ride along with anything.
  - First-run question: **"What are you composting with?"** — *Home gardener (piles)* /
    *Small producer (piles, sells compost)* / *Facility (windrows, multiple probes)*.
  - Sets defaults from the answer: **PFRP display off for home gardeners, on for producers
    and facilities** — toggleable in Settings either way, so the answer is a default and
    never a lock-in.
  - **Probe count (1/2/3) shapes the reading form.** Default 3, with the note "Compost
    Academy method: 3-point average"; a one-probe user gets a one-field form rather than
    three fields they must ignore.
  - Progress bar starts at **~20% after the first answer** (goal gradient); **Excel import
    is step 2**, so users land with their own history already charted instead of an empty
    app.
- [ ] **Export in Compost Academy Excel format.** Smaller than the wizard and could ride a
  release sooner. We already import that format, so we should emit it: *"leave anytime with
  everything, in the format you came from."* The open door is the trust move — it is worth
  building precisely because it makes leaving easy.
- [ ] **Founding member offer — draft, refine before posting.**

  > "First 10 Compost Academy members: Pro free for 6 months (unlimited piles + AI
  > consultant when it launches), then $9/month if you stay. Founding members keep
  > **[permanent perk TBD: locked-in price or probe discount]** and get a direct line on the
  > roadmap — you propose, we discuss, founding requests get priority when they fit the
  > app's direction. Reply to claim a spot."

  Rationale, recorded so it is not lost in a rewrite: **6 months spans a full pile cycle**
  and forms the habit before the conversion question is ever asked; **the stated
  after-price IS the pricing validation** — agreeing to the offer is agreeing to $9;
  and the roadmap perk is framed as **influence, not command**, which is a promise that can
  actually be kept.
- [ ] **Referral — manual for now.** "Tell me their email, you both get a month of Pro when
  they join." Build automated referral tracking only once doing it by hand becomes annoying;
  at 10-20 users the tracking would cost more than the referrals are worth.
- [ ] **Payments — when demand exists, and not before.** Use a **merchant of record**
  (Paddle or Lemon Squeezy): they are legally the seller, and they handle global VAT/sales
  tax, refunds, card compliance and monthly payouts for roughly **5% + fees**. Setup is a
  weekend's work once somebody has actually agreed to pay, which is why it waits.
  **Before charging anyone:** Terms of Service (the sibling of the privacy policy), a refund
  policy, and one consultation with a local accountant on Bahrain requirements for online
  income.
- [ ] **Validation gate — the order is the point.** Post to Compost Academy **free** first →
  get **10+ real users** → ask the concrete price question → **then** build billing.
  Success for the next 3-6 months is **10-20 paying users**. Zero after a real attempt is
  also an answer, and a cheap one — the gate exists so that answer arrives before the
  billing code does, not after.

---

## 🟢 BACKLOG — Confirmed, not urgent

- [ ] **Instructor/share view**
  - Share pile read-only via link (generic — not CA-specific)
  - Enables teaching platform use case
  - Depends on PocketBase (needs server-side share tokens)

- [ ] **App Store / Google Play**
  - Via Capacitor wrapper (wraps existing HTML app)
  - After PocketBase migration (need clean auth story)
  - Google Play: $25 one-time, 1-3 day review
  - Apple App Store: $99/year, stricter review

---

## 🔵 PARKED — Good ideas, revisit later

- [ ] **Sync concurrency — non-atomic read-merge-write** (known limitation, accepted
  July 20 2026). `pbSaveNow` does PULL-merge-PUSH using the vault's `updated` stamp as
  its baseline, but PocketBase has no `If-Match`, so a write landing between our GET and
  PATCH is missed. Union-by-id merging bounds the damage: a **lost edit** to an existing
  pile when two devices edit the *same* pile simultaneously — never a lost pile.
  - **Trigger to fix:** the first multi-user facility (two people writing one account),
    which turns a rare race into a routine one.
  - **Fix:** relational per-pile records instead of one blob, so concurrent edits to
    different piles cannot collide at all.

- [ ] **Vault size — 5MB `data` field cap** (known limitation, accepted July 20 2026).
  The `vaults.data` JSON field is capped at 5,242,880 bytes (`vaults.collection.json`),
  which is roughly **20k entries** before writes start failing. Nothing currently warns
  the user as they approach it, and the failure would surface as a sync error.
  - **Trigger to fix:** any user's vault passing ~3MB (60% of cap).
  - **Fix:** raise the PocketBase field limit, or split the blob across multiple records.

- [x] ~~Degree-hours above 131°F~~ — **SHIPPED** (`degreeHoursAbove`, trapezoidal). Shown
  in the status card, Operation Summary ("Avg degree-hours >131°F") and the PDF. **Uses
  `complianceTemp()`, so it follows the AVG/MIN display basis** — folded into the
  `complianceTemp` review item above.
- [x] ~~Core spread / probe uniformity~~ — **SHIPPED in v3.79k** as a PROBE SPREAD mini
  chart. Note it computes **hottest − coldest (range)**, not the std dev this item
  originally asked for. If std dev is actually wanted, that is still open.
- [x] ~~Heating rate (dT/dt)~~ — **SHIPPED in v3.79k** as a HEATING RATE mini chart, plus
  PEAK HEATING RATE in the status card.
- [ ] **PFRP compliance auto-flag (EPA 503 pass/fail)** — *partially built, deliberately
  not claimed.* `pfrpStatus()` already returns `windrowMet` (≥3 days ≥131°F by coldest
  probe, ≥5 hot turns) and `staticMet`, surfaced as a ✓/✗ column and a "Windrow-PFRP pass
  rate" in the Operation Summary. What is **not** done — and should not be done casually —
  is presenting that as an EPA 503 determination. The code currently describes itself as
  *"On-pile temperature record, NOT a certified test"*, which is the honest framing.
  Promoting it to a pass/fail claim is gated on the compliance review in NOW.
- [ ] Compliance profiles (CA vs PFRP vs Bahrain)
- [ ] RAG-based AI consultant (rule-based live, API version parked)
- [ ] LoRaWAN probe API endpoint (hardware build ongoing)
- [ ] Community benchmarks (depends on PocketBase + user base)
- [ ] Personal pile benchmarks (compare to your own history)
- [ ] Label rename: "C:N ratio" → "Input Ratio"
- [ ] LivingSoil.ai — second app, same product family

---

## ✅ DONE — Reference

- **PocketBase migration Groups A–F** (July 20 2026) — backend live on the DO box under
  systemd behind a Cloudflare tunnel; shared `mergeCloudData`; `pbLoad`/`pbSaveNow`;
  first-login migration gate; analytics consent; account UI. Beta v3.79t is the first
  build a user can sign into. Tagged `v3.79r`/`v3.79s`/`v3.79t`. **G and H remain.**
- **"Download My Data" button** — shipped: full JSON export via `exportAllJSON` (complete
  `ca_v5` shape + separate-key settings, fixed v3.77q), surfaced in Settings > DATA with
  that label since v3.78b. Group D's destructive confirm points users at it.

- **v3.78b promoted to production** (July 11 2026, tag v3.78b); prod went v3.77q -> v3.78b
- **v3.78b — rename** "EXPORT ALL PILES" label to "Download My Data" (July 11 2026)
- **v3.78a — fix beta service worker path** — registration derives the repo root from
  `location.pathname` and registers the root `sw.js`; works from `/` and `/beta/`, no
  hardcoded path, promotion stays a plain copy (July 11 2026)
- **v3.77q promoted to production** (July 11 2026, tag v3.77q); v3.78 beta opened
- **LICENSE added** — proprietary / all rights reserved (c) 2026 Abdulla Al-Khalifa / Roots of Arabia
- **v3.77q — siteId Drive sync fix:** Drive payload = full ca_v5 shape; connect + sync
  merge sites by id (local wins), preserve pile.siteId, no wipe when Drive lacks sites,
  migrateSites() after merge
- **v3.77q — 8h extrapolation cap:** cappedNow() applied in computeIndependentStages,
  classifyCycleTime, buildChronologicalSegments, computeSatisfiedStages
- **v3.77q — complete JSON export:** full ca_v5 shape + separate-key settings + exportVersion
- **v3.77q — sw.js repaired:** was corrupted with curly quotes (would not parse); fixed to
  ASCII, cache key bumped to compost-logger-v3.77q
- Multi-probe (CORE 1-4)
- Sites system with GPS
- Ambient temperature (manual + Open-Meteo API + backfill)
- Photo scanning (Anthropic API)
- Watered tracking (light/medium/heavy)
- PFRP compliance toggle
- Operation Summary screen
- Chart overlays (RATE, DELTA, SHADE, AMB)
- Display basis toggle (AVG / MIN)
- Volume units + custom container
- Excel import + CSV import/export with append mode
- Drive sync: merge on connect, rename-on-conflict
- Multicolor segmented progress bars (BLUE/ORANGE/GREEN/RED)
- Smart heat state labels
- Chart: horizontal scroll, date labels, landscape resize
- Home screen pile sort + entries sort toggle
- Recipe collapsed by default
- Turn Cycles + ALL ENTRIES scrollable
- Calendar reminder in status card
- NEXT TURN DUE in duration format
- SINCE THERMOPHILIC START as duration
- Sample pile on first run
- PDF: Core at turn label + peak temp per cycle
- Removed CA branding (Brian Vagg email exchange)
- PROJECT.md + TODO.md system established
