# The club's hex board: Weekend Siege and Club Wars

The design is `MOSKE APP/SIEGE-AND-CHALLENGES.md`. This is what is built (PR "Siege board").

## Where it is

- **The war fortress** on the map's left plaza (the Warfront Arena picture, `icons/Plot/fort-arena.webp`, cut by
  `tools/cut-war-fort.py`, placed in `js/core/plot-art.js` and `tools/cut-plot.py`'s `FORT`): tap it.
- In the stadium's **Ranked** screen, a card at the top: **Siege** and **Club Wars**.
- For testing: `?demo=1&siege=1` (Siege) or `?demo=1&siege=war` (Club Wars).
- Testers (chest admins, demo) get **Reset practice board** at the bottom of "How it works": full moves, the boss
  back to where he started.

## What is built

| Part | File |
|---|---|
| The rules: board, moves, terrain access, reach, formations, capped damage, shield, last 10%, strikes, stance, the weekend and midweek windows, Club Wars defence, fog, flags, push-back, fort HP | `js/core/siege.js`, `tests/siege.test.js` |
| The screen: HP bar or forts, the board, the foot (moves, terrain, bonuses, Move, Hit) | `js/app/siege-view.js`, `css/siege.css` |
| The 3D layer: athletes on navy bases with a sport ring, the boss on his arena | `js/app/siege3d.js` |
| The art, cut off its green | `tools/cut-siege.py` → `icons/siege/` |
| The fortress and the two backdrops | `tools/cut-war-fort.py` → `icons/Plot/fort-arena.webp`, `icons/siege/bg-*.webp` |

The second art batch (siege-extras.csv) is in: each club's fort tile, a red flag tile when the other club stands on
a flag, a painted cloud over fogged hexes, a glass dome over the boss while his shield is up, the arrow over your
athlete, the push icon on a push mark, the red fort bar and the VS crest in Club Wars, the moves/fort/defence icons,
and the victory and MVP ribbons when the boss or their fort falls (the defeat ribbon waits for real Club Wars, when
your fort can fall).

The tiles are pictures laid out in the page. The athletes and the boss are drawn by the app's one WebGL renderer onto a canvas lying over them, with an orthographic camera tilted 45° like the tiles' painter, so a tile's face centre lands under the right piece.

### The motion

- The tiles drop in row by row from the boss down to the camp (a spring each, a small overshoot).
- The boss falls onto his arena and lands with a squash and a little board shake.
- The club flies in from the camp one by one, each in a long arc, squashing as it lands.
- **Move**: the hexes you can reach pop in (nearest first) with their step cost. Touch one: your athlete hops there hex by hex, turning to face where it goes and squashing on each landing. The move pips drop out.
- **Hit**: your bonuses pop over your athlete one by one, then get sucked into a ball of your sport's colour. The ball arcs to the boss leaving sparks, bursts into a ring and bits, the boss flinches, the number pops and floats up (gold when capped), and the bar fills: a white lead jumps first and the colour catches up, the HP number rolls down.
- Reduced motion (the phone's setting or the app's) skips all of it.

## The real board (migration 0046)

`supabase/migrations/0046_siege.sql` (tests: `tests/siege-sql.test.js`, run in PGlite by CI) makes it real.
**Until 0046 is applied on the server** the app can't reach it and shows the practice board, saying so.

| | |
|---|---|
| `siege_state(mode, look)` | Your club's board this window (made the first time anyone opens it), your piece (put down by the camp the first time), your moves earned and spent, your workouts not used yet, the club's pieces, the night's strikes; in Club Wars the other club, as far as your pieces can see. |
| `siege_move(mode, c, r, push)` | Checked on the server: the moves you have, the terrain your last 48 hours open, taken hexes, the roadblock. Or push a foe next to you back a hex (your last 24 hours must weigh more); you take their hex. |
| `siege_hit(mode, workout, bonus)` | One of your workouts in the window, once per board. Its weighted km × (1 + the bonuses, capped at +60%), halved on an aid station, when bonked, or (shield up) with a sport that isn't his weakness. The last 10% only from the arena ring. Club Wars: their defenders take 5% each off (at most 30%). |

- **The layouts and the boss order** are generated from `js/core/siege.js` and `js/core/bosses.js` by
  `node tools/siege-sql.mjs` (a test fails if they drift). Club Wars uses 8 layouts in turn (`warSeed`).
- **No cron.** The first person to open the board on a new day bonks whoever stood on yesterday's strikes and
  picks today's 5. Club Wars pairs your club with another club still waiting this week, the first time each opens
  it; a club with nobody to play sees the practice board and "waiting".
- **Each club sees its own fort at the bottom**: the other club's pieces come with their rows turned over
  (r -> 6 - r). Odd columns of a hex grid don't mirror exactly that way, so a foe can look one step nearer or
  farther than on their own screen; pushes and fog are worked out in your view.
- **The bonuses** (formation, depth, weakness, stance, club hour, flags) are worked out by the app and sent with
  the hit; the server caps them at +60%. Everything else is the server's.
- **Rewards**: when the boss falls, the club's top three by damage get his set (a `user_gear` row; the 30 sets are
  `gear_catalog` kit outfits that can't be bought). No coins move. Club Wars has no prize yet.
- **Testers**: the Reset practice board button only shows on the practice board.

## The 3D props

The 10 Tripo props (batch 8) are built by `node tools/build-siege-props.mjs` into `models/siege/` (about 2 MB each from
Tripo, about 110 KB each built: 512 WebP texture, matte, ~6000 triangles, smooth normals worked out again because
Tripo's came out as zeros). On the board now: the boss's round arena (he stands on it), the camp tent, both Club Wars
forts (red theirs, navy ours) and the roadblock. They drop onto their tiles with the board. Not used yet: aid
station, finish arch, the two flag posts, piece base (the tiles already paint the aid tables and flags); only the
five in use are in the repo, the script makes the rest.

## Kling loops

Each one: **image to video, 5 s, start frame and end frame both the same picture**, so it loops. Camera fixed. The green must stay flat green so I can key it out. I turn each into a small animated WebP with transparency (that works on iPhone; a WebM with alpha doesn't).

The pictures are in `MOSKE APP/Characters/Photos/Robots/Robots/UI/siege/`.

| # | Start = end frame | Prompt |
|---|---|---|
| 1 | `hex-water.jpg` | The pool water ripples gently and sparkles in soft light; the lane ropes bob very slightly. The tile, its walls and the flat green background stay perfectly still. Static camera, no zoom, seamless loop. |
| 2 | `hex-flag.jpg` | The navy and blue flag waves smoothly in a light breeze; the pole and the stone tile stay still. Flat green background unchanged. Static camera, no zoom, seamless loop. |
| 3 | `hex-aid.jpg` | Thin wisps of steam rise from the cups on the table and fade; a soft glint slides across the gel packets. Everything else stays still. Flat green background. Static camera, seamless loop. |
| 4 | `hex-grass.jpg` | The grass sways softly in a breeze and the little flowers nod. The soil and stone sides stay still. Flat green background. Static camera, seamless loop. |
| 5 | `hex-hill.jpg` | The grass on the hill ripples in the wind and the tiny flag at the top flutters. The road and rock sides stay still. Flat green background. Static camera, seamless loop. |
| 6 | `hex-arena.jpg` | A slow band of light sweeps once across the marble, the navy ring gives a soft glow and fades back. Nothing moves. Flat green background. Static camera, seamless loop. |
| 7 | `mark-strike.jpg` | The red hexagon glows brighter and dimmer like a slow heartbeat, the starburst in the middle flickers with energy. Flat green background. Static camera, seamless loop. |
| 8 | `mark-move.jpg` | Light runs once around the blue glowing ring, which breathes brighter and back. Flat green background. Static camera, seamless loop. |
| 9 | `hex-camp.jpg` | A soft light glides across the checkered floor and the logo glints once. Nothing moves. Flat green background. Static camera, seamless loop. |

Save each as `UI/siege/loops/<name>.mp4`.

## How it's explained (7 Dec)

- The core is four steps: train, spend drops to get close, take the bonuses there, hit. `rulesWindow` (siege-view.js) acts them
  out on a little board (`PLAY` in card-demo.js, one scene a fight) and keeps the finer rules in a fold. It opens from the i in
  the lobby and on both boards, and by itself the first time (localStorage `moske-siege-howto`).
- The boss says two lines, then that window opens. On the first turn one line says what to press next and that button pulses;
  the bonus numbers stay hidden until the first hit (`coachLine`).
- Standing closer adds 5% a row in Club Wars too, so "get close, hit harder" holds in both fights.
- The whole board fits the screen where it can (tiles at 3/4 size at least).
