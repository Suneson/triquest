# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

An installable web app (PWA) used on phones, mostly iPhone. Any later App Store build is a wrapper with the same design, not a native redesign.

## Users

**Primary:** amateur endurance athletes who already record their training on Strava: triathletes, runners, cyclists and swimmers.
- They open the app around real sessions: after a workout to collect what it earned, and on weekends for club races.
- They come from sport, not from games. They will not study rules.

**Secondary:** gym-goers, who log strength sessions set by set in the app.

**Groups:** clubs of training friends. A club is up to 12 people who race other clubs together.

**Today:** only the owner and the owner's brother test it. Friends test in December 2026, and launch is aimed at 1 January 2027.

## Product Purpose

Sprint Ville turns real training into a game.
- Each verified workout earns XP, coins, carbs and chests.
- Players spend them on their own 3D village base and its gym, outfits, upgrades, and races against other players and monthly bosses.

**Success:** athletes keep training and keep coming back, because the game gives every real session a visible result. A missed week never takes away anything already earned.

## Positioning

**Training is the only currency.** Real, verified workouts are the only way to earn anything:
- Strava activities;
- gym sessions logged in the app that pass a plausibility check.

The village, the shop, the outfits and every race run on that one source. Nothing is random in what training pays. Gear and food boost your own levels, never your rank, so money and gear can't outrank effort.

## Operating Context

**The five tabs:**
- **Journal:** training calendar, AI workout plan, gym logger, Events (real races proven by an uploaded watch file).
- **Battle:** 1v1 ranked duels on four ladders, the club race (PvP), the Siege (PvE against the week's boss).
- **Home:** the 3D village base.
- **Chat:** friends, direct messages, club chat.
- **Ranks:** leaderboards and the Ranks road.

**Rhythms:**
- daily quests and a daily shop;
- weekly missions;
- weekend club races (call on Thursday, race Friday to Sunday);
- a monthly boss and battle pass month;
- three-month seasons;
- outfit waves every two weeks.

**Base loop:** build the town's buildings, upgrade through 10 base levels with builders (coins plus carbs, real time), place machines, run drills that spend stamina, recover in recovery machines. Plus the gel and coffee mini games.

**Languages:** English and Spanish.

## Capabilities and Constraints

**Stack (existing):**
- Plain JavaScript and CSS, bundled with esbuild into `js/dist`; three.js for 3D.
- Supabase for the database, server rules, Realtime and Edge Functions. GitHub Pages hosts it.
- The service worker version is bumped on every release.

**The server decides:** every payout rule exists in `js/core` (for instant feedback) and in SQL (which pays). Tests keep the two equal.

**Strava rules shape the design:**
- a player's Strava data may be shown only to that player, and is kept at most 7 days;
- other players appear as game values (points, bars, rounded figures), never their raw Strava data;
- showing rounded km for other players is a known review risk.

**Phones:** iPhone memory limits apply. There is one shared 3D renderer, and pictures load a few at a time.

**Words:**
- "club", never "clan", in anything players read;
- "workouts" = real training; "drills" = the game's training on base machines;
- the app is **Sprint Ville**; **MOSKE** is the clothing brand inside it.

**Undecided:**
- what PB tokens buy;
- the real-money shop (medal currency, skins, battle pass purchase);
- how other players' km are shown once Strava reviews the app;
- moving the gel and coffee games' spending onto the server.

## Brand Commitments

**The MOSKE logo:**
- The navy-and-cream bird is exact and appears on all MOSKE kit, signs and the store.
- It is never redrawn, never put on a roof, and never a different bird.

**Characters:** painted scenes and tutorials cast only characters that exist in the game: its bosses and skins. Never invented people.

**Banned marks:** no IRONMAN, Tour de France or Olympic marks, and no real landmarks.

**Gold:** used sparingly, only on earned rewards.

**Clash Royale:**
- Never recreate Clash Royale or any specific existing game.
- The owner wants the look to rely less on Clash Royale-derived patterns. The UI restyle is parked after rejected mockups on 10 Dec 2026.

**Voice:**
- Plain, short, sentence case. Rules shown as a film or one picture plus one next action rather than text.
- The two coaches (modelled on the owner and their brother) explain features in 3D.

## Evidence on Hand

**Real content:**
- 30 bosses and 60 skins with 3D models;
- about 110 kit-shop outfits;
- the Ville and Greek town art;
- ten rank emblems and arena dioramas.

**Documents:**
- full feature summary in `../MOSKE APP/SPRINT-VILLE-OVERVIEW.md`;
- design notes in `docs/`.

**Absences:** no players yet, so there are no testimonials, user counts, retention figures, press or pricing. None of these may be invented.

## Product Principles

1. **Earned, never bought or rolled:** effort is the only path to progress, and what it pays is shown before you work for it.
2. **Nothing earned is lost:** a quiet week, a season ending or leaving a club costs nothing already won.
3. **Sport people first:** one picture and one next action, details folded away; never a high-skill barrier.
4. **Fair with others' data:** show other players only game values, never their private training numbers.
5. **Drip-fed content:** show one level ahead, release outfits and bosses over months so there is always something next.

## Accessibility & Inclusion

- Respect reduced motion.
- Every screen in English and Spanish.
- Phone-first touch targets.
