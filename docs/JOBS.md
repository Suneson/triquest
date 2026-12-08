# Builders' jobs

Every upgrade on the base is a builder's job, as in a castle-builder game. Delivering a new item is never a job.

- **Rules:** `js/core/jobs.js`. `TARGETS` lists what can be upgraded, keyed by its item id on the base, with each level's coins and hours. The server mirrors them in `builder_rules()` (`supabase/migrations/0039_builder_jobs.sql`), and `tests/jobs-sql.test.js` checks the two match.
- **How a job works:**
  - The coins are paid when the job starts, and as many carbs (`CARBS_PER_COIN`, 0067). Jobs from before 8 Dec 2026 cost no carbs.
  - The builder works for the level's hours. The building keeps working at its old level meanwhile.
  - A builder does one job at a time, and a building takes one job at a time.
  - Blue is everyone's; red, green and gold must be hired first (0038).
- **Levels:** a building's level is 1 plus its finished jobs. It isn't stored anywhere else, so there's nothing to settle when a timer runs out.
- **UI:**
  - `js/app/upgrade-sheet.js` is the one upgrade sheet: next level, price, time, builder picker, and a progress bar while a job runs.
  - It opens from the Upgrade button in the base's item menu, the gel stand's upgrade row, and the coffee shop's top bar.
  - On the base, a building with a job shows the builder's face and the time left over it.
  - `builds-changed` tells every screen when a job starts or finishes.
- **Faces:** `icons/Builders/face-<who>.webp`, rendered from `models/chars/mechanic-<who>.glb`.

## Adding a building

1. Add its item id and its level prices to `TARGETS`.
2. Write a migration that replaces `builder_rules()` with the new JSON (`JOB_RULES`).
3. Draw its picture from `levels.<key>` in `placement.js`, and add that key to `artOpts.levels` in `diorama-view.js`.

## Still to come

- Builder powers (Rush, Power Push, Share the Load, Mentor) and speed-ups from workouts.
- Finishing a job early.
- The locker room as the Town Hall: its level caps everything else.
- Upgrades for the huts, the pool, the stadium and the club house.

## The locker room is the hall (0040)

The locker room is a builder's job like the others (levels 2–6), and its level caps every other
building's: `HALL_CAPS` in js/core/jobs.js (hall level → the others' top level: 1→2, 2→3, 3→4, 4→5,
5→6). The server refuses a level past the cap with `gear:hall_low`; the upgrade sheet says which
locker level is needed, and the locker's own sheet says what its next level opens up. Its Upgrade
button sits on the locker room's plate at the top of the base.

**Since 0055 the hall is the statue** (`hall-statue` in js/core/placement.js): it always stands on the platform, can't be
stashed, and tapping it opens the upgrade sheet (base, platform and walls go up together, to level 10). The plate's Upgrade
button is gone. No price is over what the wallet holds (10,000). Its art per level is listed in `HALL_STATUES`; until a level
is in, the level-10 statue stands there.

## While a builder works (PR 128)

- The builder walks out of their hut (or from the middle of the plot) to the building and keeps walking
  round it till the job's done (diorama-view.js syncBuilders, base-gl.js worker, walker.js `around`).
  The locker room's builder walks the platform. Only with the three.js base.
- The gel stand and the coffee shop can't be opened while they're being upgraded (upgrade-sheet.js
  underUpgrade); starting an upgrade from inside one closes it.
- A building being upgraded shows the fenced build site in its place (icons/Items/build-site-<a|b>.webp,
  placement.js `build`), and the builder walks round it.

## Reviewing the item art

tools/art-review.html lists every picture the base's items can show, to mark Keep / Repaint / Retire.
Marks stay on the device; Copy list gives them as CSV.

## The builders at work and their abilities (PR 130)

- At each stop round the building, a builder turns to it and kneels at work (the `work` clip, Clips/Mechanic/
  FixingItemOnKnees.fbx, added to every builder by tools/build-characters.mjs), then walks on (walker.js `workAt`).
- A hut's menu has an Info button: builder-info.js, the builder in 3D in front of their hut, the job they're on,
  and their active ability (jobs.js ABILITIES): Rush Job (blue, 1 h off his job), Overdrive (red, a quarter of
  what's left), Teamwork (green, 30 min off every job), Master's Touch (gold, 3 h off his job). Used only while on
  a job, then rests 24 h (gold 48 h). Server: 0041_builder_abilities.sql, use_builder_ability().
- The platform's look follows the locker room's level (js/core/plot-themes.js, tools/cut-themes.py).
