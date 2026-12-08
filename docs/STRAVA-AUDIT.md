# Strava audit (5 Dec 2026)

Why: the app has a capacity of 10 athletes on Strava's API until Strava reviews it, and a review takes about three
months. Strava's API agreement (Nov 2024) says a user's Strava data may be shown **only to that user**, never to
other users, and may not be used with AI models. This is what the app showed or sent, what changed, and what's left.

## Fixed (PR "Strava privacy", migration 0052_strava_privacy.sql)

| Where | Was | Now |
|---|---|---|
| Another athlete's profile (leaderboard, chat, club) | their workouts, km, hours, streak, training calendar, trend, strain | their game levels per sport and quest XP only; the server no longer sends km, minutes, workout count or days |
| Old profile preview (`profile.js`) | workouts, km, streak, hours, km milestones | level per sport |
| Your own Fitness hub | workouts, streak, training calendar, activity trend, strain, cardio load | a "View on Strava" button (and Powered by Strava); level, account age, gym (logged in the app) stay |
| Club board | the members' summed hours this week, the relay's summed km | a share done (62% of 8 h, 41% of 230 km); the server sends `week_pct` and `relay.pct`, not totals |
| Challenges and ranked bets | everyone's score (km, times, metres) in standings and results | everyone's place; only your own score. Results are read through `my_challenge_results()` (direct reads of `challenge_results` are revoked) |
| Siege board | tapping a teammate or rival showed their last sport and how long ago; rings coloured by their last sport; "your last run, 8 km" | "Ana, your club"; white rings for your club, red for theirs; "your last run hits for 8.8" and "12 drops made by your training this weekend" |
| Siege server | other players' last km and 24 h km sent to everyone on the board | not sent |
| Leaderboard | which sports each athlete logs (dots) | XP only |
| AI plan wizard | your last 30 Strava workouts (km, minutes, heart rate) sent to Gemini | only workouts logged in the app |

## Still to do before asking Strava for more athletes

1. **Deleting Strava data on disconnect: DONE (0053_strava_forget.sql, option b).** Disconnect in the app
   (`strava_disconnect()`) and Strava's deauthorization event (the webhook) both run `strava_forget`: each workout's
   XP and drops are frozen in `kept`, then the activity id, `actual`, and an imported activity's name, notes, time
   and distance are deleted, and the tokens go. Reconnecting replaces the frozen line instead of counting twice.
2. **Official Strava buttons and logo: DONE.** Strava's own "Connect with Strava" button and "Powered by Strava"
   logo (icons/strava/, unmodified SVGs); the button opens https://www.strava.com/oauth/authorize.
3. **Siege rules still use teammates' last sport and time** (drafting, the club hour, the triad). The server sends
   these to the phone, though they're no longer shown. Best: work those bonuses out on the server and send only
   the result (a bonus on or off).
4. **Ranked bets and challenges compare players on Strava numbers** (furthest, fastest, longest). Only places are
   shown now, but the contest itself ranks one user's Strava data against another's. Strava may read that as
   showing users each other's data. Safest: score them in game numbers (XP or drops made in the window).
5. **Clubs**: the week and the relay are still filled by members' Strava minutes and km, shown as a share. Same
   question as 4; moving them to XP would remove it.
6. **Leaderboard XP** is counted from Strava workouts. A game score derived from data is normally fine; mention it
   in the review form.
7. **The review form** asks for screenshots of everywhere Strava data shows, the privacy policy, and how data is
   deleted. Your own Journal and a workout's detail show your own Strava data (allowed) with "View on Strava" links.

## Checked again 7 Dec 2026 (API Agreement and API Policy of 1 June 2026)

- **The form** (https://share.hsforms.com/1VXSwPUYqSH6IxK0y51FjHwcnkd8) denies apps that haven't reached 10 connected
  athletes; we had 6. Review passes lead to the Standard tier, up to 9,999. Extended Access is generally for 10,000+.
- Ranks no longer shows the share of an athlete's XP that came from Strava (0058).
- The PDF, screenshots and form answers are in `MOSKE APP/Strava application`.

Also to do before asking:

8. **7 days** (policy 6.2, 5.5, 5.7): Strava data may be cached for 7 days at most. We keep it while connected. Plan:
   freeze each workout's XP (`kept`, as in 0053), delete its details after 7 days, fetch them from Strava again when
   the athlete opens an old workout. Trophies and quests that look back further need their result stored.
9. **Privacy policy** (7.3, 6.5) linked in the app, GDPR-ready, saying that Strava collects usage data.
10. **Support contact** (2.4) and a **consent screen before connecting** (2.1): what we read, how, how to withdraw and
    delete. Disconnecting must confirm that the data was deleted (2.5).
11. **A developer needs an active Strava subscription** on the Standard tier (3.3).
12. **Duplicates across platforms** (5.4 bars combining Strava data with other customer data): the overlap check stays
    inside one athlete's own sessions. Ask developers@strava.com before adding a second platform.
13. **Phones can write `strava_activity_id` and `actual`** on their own rows, so a modified client could fake a workout.
    Make those columns the server's, as `kept` is.

## Built 7 Dec 2026 (0059_strava_ready.sql, v293)

- **Changed on 8 Dec 2026 (0065), on the owner's decision:** 1v1 duels go by km or a 5 km time again, the club race by km in one sport, and rivals and clubmates see each other's km rounded. Rounding doesn't make it allowed: expect questions in Strava's review. Ways out: another source (Garmin, Apple Health, our own GPS) or Strava's written permission.
- **3, 4, 5:** challenges go by XP or sessions, every workout at the same intensity; month trophies by XP;
  Siege formations by where pieces stand. Teammates' sport and time no longer leave the server.
- **8:** `strava_expire()` freezes what a workout earned and deletes its details 7 days after they were read. A dry run
  on the live data (rolled back) changed no player's XP, coins, trophies or chests. **On since 7 Dec 2026** (the owner's yes; pg_cron `strava-expire`, hourly). Older details come from `strava-history` and are never stored.
- **9, 10:** privacy.html (English and Spanish), a consent screen before Connect, a support form (`support_messages`),
  a written confirmation after Disconnect, Delete my account. Still needs the owner's name and a public contact.
- **13:** a trigger keeps activity ids and measurements the server's. Connect uses a one-time code (`strava_begin`),
  and the webhook checks deauthorizations and deletions with Strava first.
- **A risk that stays (policy 7.4):** on disconnect the XP, coins and trophies earned from Strava stay. The consent
  screen says so, and Delete my account removes them.
