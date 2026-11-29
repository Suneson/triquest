# Roadmap: finishing the app (agreed 30 Nov 2026)

The app is the base, the stadium and the club. The three pillars are **1v1s**, **PVE** (the stadium race) and
**PVP** (club against club), fed by real Strava training. Islands and visiting come after all of this.

## Decisions

- **Main tab:** the single-plot base, the stadium and the club room only. The old city, the run / bike / gym /
  pool rooms and other retired screens are removed from the live app (the art stays on the user's PC).
- **Smoothness first:** scripts bundled, the stadium and the club loaded only when opened, behind their own
  transition. Compressed GPU textures (KTX2) only once the art and angles are final.
- **Sport level** (1-50 per sport) comes from Strava only. **Rank** (placement, bronze, silver, gold, platinum,
  diamond, champion) comes from 1v1 results only. Ranks are permanent: no season reset unless the user decides.
- **Matchmaking (option B):** the first placement matches go by sport level; after that by rank, never more than
  about 3 sport levels apart.
- **Anti-cheat:** only Strava activities with a GPS track count in ranked play; impossible paces are flagged;
  manual entries don't count.
- **Club boost in the stadium:** small, see the stadium section.

## Phases

1. **Clean and smooth:** remove old screens and art, stop the hidden duplicate pictures, bundle the scripts,
   loading transitions for the stadium and the club, the 3D athlete draws only when it needs to.
2. **PVE, the stadium:** laps of 1 km with a lap board, catch-up replay, workouts move your runner, the gap line,
   the random halfway moment (replayed for late joiners), tap a runner for a stats card, a small club boost, the
   finish ceremony with stats, a full race replay and the club's top contributors. The 14 new bosses join the
   rotation; the v2 robots once their Mixamo clips are in.
3. **Sport levels:** Strava stats into the database (migration, user's OK first), the level formula, glass XP
   bars per sport on the profile.
4. **1v1s:** queue by sport, matchmaking, 48-hour challenges (most km, fastest 5 km, longest ride, most climb,
   swim distance), the rival running on the track round your base with a stats card on tap, reward chest, ranks.
5. **PVP:** club against club races with the robot.
6. **Polish:** sound, push notifications, rewards, tutorials, settings.

## Still to do to finish the app (keep this list)

- Onboarding for new players.
- Push notifications ("your rival just ran 6 km", "the boss is at halfway").
- Season and reward plan (without resetting ranks).
- A shop that doesn't break the balance.
- Server-side checks of Strava activities (anti-cheat).
- iPhone testing of everything, memory and crashes.
- Accessibility (text sizes, contrast, reduced motion, screen readers).
- Stats tracking and crash reports.
- Privacy policy and the app store pages.
- Compressed GPU textures (KTX2) once the art is final.
- Club items whose painted angle drifts off the grid: repaint the bad ones (checked with the drift checker).
- The missing female round-2 outfits (low priority).
