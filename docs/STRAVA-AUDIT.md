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
