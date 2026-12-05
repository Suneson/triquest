# Siege drops: cards, the battle shop, guards, wagers, the replay

The board's economy since 5 Dec 2026. Rules: `js/core/siege-cards.js` (pure). Server: `supabase/migrations/0051_siege_drops.sql`.
Screen: `js/app/siege-view.js`. Art: `icons/siege/cards/` (`tools/cut-siege-cards.py`, from `Robots/UI/cards`).

## Drops

- One currency on the board. A workout gives 1 drop per 20 minutes of moving, 6 at most a workout. They pile up over the window.
- They pay for a hex (1), a card (0 to 4), a special (5 to 8) and Club Wars bets.
- Server: `siege_drops(board, piece)` = earned in the window + `gift` (baton, second wind) − `used`.

## The hand

- Your deck is every card of the mode, shuffled per board and player (`siege_deck`, `queueFor`).
- You hold 3 cards and see the next. Play one: the next card takes its slot, the played card goes to the back (`cycle`; SQL and JS match, a test checks).
- Tap a card to read it. Tap it again to play it, or tap the hex or teammate it lights up.

| Card | Cost | Where | What it does |
|---|---|---|---|
| Sprint | 1 | both | next move: 2 hexes for 1 drop |
| Shield | 2 | both | siege: tonight's strike misses them; war: no pushes on them for 24 h |
| Rally | 3 | both | teammates within 2: +10% on their next hit |
| Baton | 2 | both | give a teammate 2 drops |
| Aid drop | 2 | both | an aid station on an empty hex till midnight |
| Weak spot | 2 | siege | next hit counts as the boss's weak sport |
| Draft line | 2 | siege | draft bonus doubled for the line behind you today |
| Second wind | 0 | both | 2 drops back, once a day |
| Ring entry | 4 | siege | onto a free ring hex up to 2 away, any terrain |
| Fort wall | 3 | war | your fort takes 20% less from their next 3 hits |
| Scout | 1 | war | see 3 hexes round you till midnight |
| Shove | 2 | war | push a rival next to you back, no bet |
| Flag grab | 3 | war | onto a flag next to you, its holder pushed back |

## The battle shop

Two specials a battle, the same for the whole club (`shopOf`, `siege_setup`). Played at once.
Overdrive 6 (next hit ×1.5, past the cap), Guard breaker 7, Storm call 8, Siege tower 8 (war: next hit ignores defence and wall), Double time 5 (3 free hexes).
They show the card back until their own art exists.

## Guards (the Siege)

- A guard bot stands on each arena ring hex. Its HP is 6% of the boss's (at least 4). It blocks its hex until broken.
- Tap a guard to aim at it, or tap the boss to aim back at him. Whatever the guard didn't need goes on to the boss.
- Damage the boss couldn't take is banked for your next hit (his last 10% falls only from the ring).

## Club Wars bets

- A push is a sealed bet: stand next to a rival and lock in drops. They have 8 hours to lock in theirs.
- The higher bet pushes through; a tie holds; both pay what they bet. No answer: you go through for 1 drop.
- Bets on you show as a pill over the board with Answer.

## Since you last played

The last event id you've seen is kept per board (`moske-siege-seen`). Events by others after it show as a pill: "N things happened since you last played ▶ Play". Play puts the pieces back where they stood, then plays the moves, cards, hits and bets in order.

## Strava

A teammate's toast shows their sport and how long ago, never their km.
