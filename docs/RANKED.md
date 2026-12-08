# Ranked: the stadium's 1v1 arena

The stadium race (PVE, 0043) was removed on 30 Nov 2026: the weekend Siege takes its place (MOSKE APP/SIEGE-AND-CHALLENGES.md).
The stadium moved to the top middle of the base map (js/core/plot-art.js, tools/cut-plot.py) and is now **Ranked**.
The bosses it used live on in js/core/bosses.js (the coffee shop and the boss outfits use them).

## The game

- A ranked duel is a challenge (0019) with `visibility = 'ranked'`, two people at most, posted on the board of the poster's rank (`challenges.rank_tier`).
  Only athletes of the same rank see and can take it (`ch:ranked_board` otherwise).
- What (0065): most km (run, bike or swim) or the fastest time over 400 m, 1, 5, 10, 15, 21 or 42 km in a run (0066). 1, 2 or 4 days, starting tomorrow: Strava's km are deleted after 7 days and a duel settles 2 days after its last.
- You see your rival's km or time rounded (`ranked_rivals`). Stakes are set amounts from 10% of the board's cap up to it, never free; the board filters by low and high stakes. A win pays a rank bonus on top, for 3 wins in 7 days (`winBonus`). Winner takes all, less the 5% fee.
- Only Strava workouts count (`challenge_score`), raw: no boosts, gear or bonuses.
- Coins: the same escrow as every challenge (`coin_moves`). Caps per board: Bronze 200, Silver 400, Gold 700, Platinum 1200, Diamond 2000, Champion 3000 a side; a week's ranked stakes at most 2x that.
- At most 3 ranked duels at once; the same two athletes once per 7 days (`ch:ranked_pair`), so trophies can't be farmed between friends.

## Trophies and ranks

Worked out from settled ranked results, never stored (`ranked_standing`, `standingFrom`):
a win +30, a loss -20 (never below 0), a tie 0, not turning up loses. The first 3 duels are placement (played on the Bronze board).
Ranks by trophies: Bronze 0, Silver 300, Gold 700, Platinum 1200, Diamond 1800, Champion 2500.

The rules are in `js/core/ranked.js` and `ranked_rules()` in `supabase/migrations/0044_ranked.sql`; `tests/ranked-sql.test.js` holds them together.

## Find a match (0057)

- Pick a sport and search. The server pairs people within 300 trophies (100 wider per hour waited), draws the duel at random and starts it at the next midnight UTC for two whole days. No coins; trophies as usual; neither can drop out; the same two meet at most once a week.
- No cron: an open app looks again. A search is over 24 hours after the app was last open. Rules: `MATCH_RULES` in js/core/ranked.js and `match_rules()`.

## Screens

- `js/app/ranked-view.js`: through the steel gates; the rank card, a tap on it opens every rank (badge from `icons/UI/ranks`, cut by `tools/cut-ranks.py`), Post a duel, your duels, your board. The screen takes its rank's colour (css/ranked.css).
- A duel opens the challenge layer (challenges-view.js), drawn by `js/app/duel-view.js`; the general challenge list shows only ranked duels you're in.
- Still to come: the board's art from challenge-board.csv (rank backgrounds, the card, coin pot, seals), local/global boards (needs the athlete's country).
