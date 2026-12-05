# First-run guide

A new player gets the app one part at a time, so nothing lands on them at once. Rules: `js/core/guide.js`
(tests/guide.test.js); on screen: `js/app/guide-view.js`; words: `guide.*` in the locales.

| Part | Opens | Where it's shut |
|---|---|---|
| Journal | from the start | |
| Reward chests | after the first workout | the coach's intro comes straight in |
| Base | level 2 | the Home tab |
| Shop | level 3 | the Shop tab |
| Chat and clubs | level 4 | the Chat tab |
| Siege (PvE) | level 4 and in a club | the fortress on the base |
| Club Wars (PvP) | after a Siege board | the lobby's Club Wars card |
| Ranked (1v1) | level 6 | the stadium on the base |

- A shut tab shows a lock; a tap says what opens it. Home shows the next one ("Next up: the shop at level 3").
- When a part opens: a "New: … is open!" line. The first time in: the coach's intro, a few lines in his dialogue
  box (tap to go on, Skip). Settings → "Show the coach's tips again" replays them all.
- Players who were already in (level 6 or 10 workouts when the guide first saw them) are veterans: everything is
  open, intros still show once.
- State: `settings.guide` = { v, veteran, seen, told, siegePlayed, club }, synced with the profile.
- Each card's "how it works" is acted out in its window (js/app/card-demo.js).
- Next: the 3D talking coach over the dialogue box (needs his character sheet and Mixamo clips).
