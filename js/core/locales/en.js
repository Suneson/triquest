// en.js — the app's English. Keys are grouped by screen; values are strings,
// plural objects ({ one, other }) or lists. Spanish lives in es.js with the
// same keys (tests/i18n.test.js checks they match).

const en = {};

en.app = {
  "storageBlocked": "Storage is blocked (private mode?). Your data is kept in memory only and will be lost when you close this tab.",
  "title": "Sprint Ville",
  "description": "Sprint Ville: a village that grows every time you train.",
  "noscript": "Sprint Ville needs JavaScript enabled."
};

en.nav = {
  "home": "Home",
  "shop": "Shop",
  "ranks": "Ranks",
  "chat": "Chat",
  "journal": "Journal",
  "profile": "Profile",
  "views": "Views",
  "notifications": "Notifications",
  "accountLevel": "Account level",
  "openProfile": "Open profile",
  "addSession": "Add a session",
  "chatUnread": {
    "one": "Chat, {n} unread",
    "other": "Chat, {n} unread"
  },
  "accountLevelFull": "Account level {level}, {toNext} XP to the next level"
};

en.sport = {
  "run": "Run",
  "bike": "Bike",
  "swim": "Swim",
  "gym": "Gym",
  "brick": "Brick",
  "mobility": "Mobility",
  "other": "Other",
  "cycling": "Cycling",
  "running": "Running",
  "swimming": "Swimming"
};

en.intensity = {
  "easy": "Easy",
  "steady": "Steady",
  "moderate": "Moderate",
  "threshold": "Threshold",
  "vo2": "VO₂",
  "quality": "Quality",
  "race": "Race",
  "work": "Work"
};

en.date = {
  "daysShort": [
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
    "Sun"
  ],
  "days": [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
  ],
  "dayLetters": [
    "M",
    "T",
    "W",
    "T",
    "F",
    "S",
    "S"
  ],
  "months": [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
  ],
  "shortLabel": "{day} {date} {month}",
  "today": "Today",
  "yesterday": "Yesterday",
  "tomorrow": "Tomorrow",
  "now": "now",
  "minAgo": "{n}m",
  "hourAgo": "{n}h"
};

en.ui = {
  "minLong": "{n} min",
  "hrZone": "HR zone",
  "viewSession": "View session",
  "startWorkout": "Start workout",
  "sessionsDone": "{done} / {goal} sessions done",
  "packRemove": "Remove {item}",
  "packEmpty": "No items yet",
  "packAddPh": "Add item…",
  "packAddAria": "Add packing item",
  "add": "Add",
  "fuelTitle": "Fuelling reminder",
  "fuelText": "Practice 60–90 g carbs/h",
  "vsPlan": "/ {planned} plan",
  "actual": {
    "distance": "Distance",
    "time": "Time",
    "avgHr": "Avg HR",
    "avgPower": "Avg power",
    "cadence": "Cadence",
    "elevation": "Elevation",
    "calories": "Calories",
    "rpe": "RPE"
  },
  "viewOnStrava": "View on Strava ↗",
  "actualTitle": "Actual",
  "logActual": "Log actual result",
  "fieldAvgHr": "avg HR",
  "zoneTitle": "Heart-rate zone {n}",
  "sessionBlock": "Session",
  "noLevels": "No levels for this sport yet.",
  "zoomLevel": "Zoom level {n}",
  "levelAlt": "{sport} level {n}",
  "unlockMore": "Complete more {sport} sessions to unlock the next scene.",
  "unlockRoom": "Fit more {sport} gear and build its props to take the room up a level.",
  "xpToLevel": "{xp} XP to LVL {next}",
  "sportLevels": "Sport levels",
  "powerBar": "{min} min @ {watts} W ({pct}% FTP)",
  "power": "Power",
  "ftpNote": "FTP {ftp} W · scaled to your profile",
  "packing": "Packing",
  "tagRace": "Race",
  "tagTaper": "Taper",
  "tagDeload": "Deload",
  "completed": "Completed",
  "planned": "Planned",
  "next": "Next",
  "shareCard": "Share card",
  "edit": "Edit",
  "duplicate": "Duplicate",
  "delete": "Delete",
  "raceDayBanner": "Race day: {title}. Go get it.",
  "nextEvent": "Next event: {title} · {date}",
  "aiOffer": "Want a plan built around your races and your week?",
  "buildPlan": "Build my plan",
  "questsCleared": "Quests cleared",
  "questsClearedSub": "+{xp} XP today · new ones in {time}",
  "questDone": " (done)",
  "noQuests": "No quests today. Plan a session to unlock some.",
  "dailyQuests": "Daily quests",
  "resetsAtMidnight": "Resets at midnight",
  "resetsIn": "Resets {time}",
  "todayEyebrow": "{weekday} · today",
  "openCalendar": "Open your calendar",
  "calendar": "Calendar",
  "tomorrowLine": "{sport} — {title}",
  "restRecovery": "Rest & recovery day",
  "tomorrow": "Tomorrow",
  "niceWork": "Nice work staying active today.",
  "freshDay": "Fresh day, fresh legs.",
  "thisWeek": "This week",
  "plan": "Plan",
  "vol": "Vol",
  "int": "Int",
  "volume": "Volume",
  "intensity": "Intensity",
  "xBase": "{ratio}× base",
  "calibrating": "calibrating",
  "editGoals": "Edit goals",
  "hoursUnit": "h",
  "insightPerfect": "All weekly goals hit. A perfect week.",
  "insightKm": "You are {n} km away from your weekly distance goal.",
  "insightHours": "You have {n} hours of training left to hit your weekly goal.",
  "insightSessions": {
    "one": "{n} more session this week to hit your goal.",
    "other": "{n} more sessions this week to hit your goal."
  },
  "today": "Today",
  "rest": "Rest",
  "nextUp": "Next up",
  "nextUpLine": "Next up: {title} · {date}",
  "nothingScheduled": "Nothing scheduled. Tap to add a session.",
  "done": "Done",
  "structuredHint": " · structured session, tap for the full set",
  "detailsHint": " · tap for details",
  "moreToday": {
    "one": "+ {n} more session today. See Calendar.",
    "other": "+ {n} more sessions today. See Calendar."
  },
  "restDay": "Rest day",
  "addSession": "Add a session",
  "prevWeek": "Previous week",
  "nextWeek": "Next week",
  "profile": "Profile",
  "zone": {
    "ok": "in the sweet spot",
    "high": "elevated, watch fatigue",
    "danger": "spiking, back off",
    "detraining": "low, room to build",
    "unknown": "building baseline"
  },
  "noRunLastWeek": "No run last week to compare.",
  "runVolume": "Run volume {pct}% vs last week ({last}→{now} km).",
  "trainingLoad": "Training load",
  "acute": "Acute (7d)",
  "chronic": "Chronic (weekly)",
  "acwr": "ACWR",
  "acwrLine": "Acute:chronic ratio is {zone}. Aim for ~0.8–1.3. {runLine}",
  "bodyMetrics": "Body metrics",
  "weight": "Weight",
  "restingHr": "Resting HR",
  "sleep": "Sleep",
  "phKg": "kg",
  "phRhr": "RHR",
  "phSleep": "sleep h",
  "ariaWeight": "Weight kg",
  "ariaRhr": "Resting HR",
  "ariaSleep": "Sleep hours",
  "logToday": "Log today",
  "weeklyVolume": "Weekly volume (last 8 weeks)",
  "weeklyVolumeNote": "Hours of completed training per week.",
  "disciplineBreakdown": "Discipline breakdown",
  "noSplit": "Complete sessions to see your split.",
  "consistency": "Consistency",
  "consistencyLine": "Current {current} · longest {longest} days",
  "heatDone": " · done",
  "badges": "Badges",
  "paceRef": "Pace & zone reference",
  "planPrinciples": "Plan principles",
  "totals": {
    "level": "Level",
    "totalXp": "Total XP",
    "sessions": "Sessions",
    "hours": "Hours",
    "distance": "Distance",
    "bestStreak": "Best streak"
  },
  "daysShort": "{n} d",
  "raceIn": {
    "one": "{title} in {n} day",
    "other": "{title} in {n} days"
  }
};

en.main = {
  "badgeUnlocked": "Badge unlocked",
  "accountLevel": "Account level {level}",
  "questOne": "Quest complete +{xp} XP",
  "questMany": "{n} quests complete +{xp} XP",
  "levelUp": "Level up",
  "levelAlt": "{sport} level {n}",
  "levelAria": "Level {n}",
  "newScenery": " New scenery is on its way.",
  "continue": "Continue",
  "removed": {
    "one": "{message} · {n} session removed",
    "other": "{message} · {n} sessions removed"
  },
  "signOutConfirm": "Sign out? Your data stays in the cloud and on this device.",
  "stravaConnectFailed": "Strava connect failed",
  "stravaSync": "Strava sync: {link} linked, {insert} added",
  "syncFailed": "Sync failed",
  "stravaDisconnected": "Strava disconnected",
  "disconnectFailed": "Disconnect failed",
  "deleteRoutine": "Delete the routine “{name}”? Sessions you already did stay.",
  "nothingToClear": "Nothing to clear. There are no upcoming planned sessions.",
  "clearConfirm": {
    "one": "Clear {n} upcoming planned session from today onward?\n\nCompleted and recorded sessions are kept.",
    "other": "Clear {n} upcoming planned sessions from today onward?\n\nCompleted and recorded sessions are kept."
  },
  "futureCleared": "Future workouts cleared",
  "planEmpty": "Your plan is already empty. Generate a new one below.",
  "resetConfirm": {
    "one": "Reset your training plan?\n\nThis removes {n} planned session, past and upcoming. Your completed and recorded history, XP, levels and badges are kept.",
    "other": "Reset your training plan?\n\nThis removes all {n} planned sessions, past and upcoming. Your completed and recorded history, XP, levels and badges are kept."
  },
  "planReset": "Training plan reset",
  "duplicated": "Session duplicated",
  "deleteConfirm": "Delete this session?",
  "deleted": "Session deleted",
  "metricsLogged": "Logged today’s metrics",
  "noTomorrow": "No session tomorrow to attach the item to.",
  "settings": "Settings",
  "sound": "Sound effects",
  "reduceMotion": "Reduce motion",
  "units": "Units",
  "metric": "Metric (km)",
  "imperial": "Imperial (mi)",
  "weekStarts": "Week starts on",
  "monday": "Monday",
  "sunday": "Sunday",
  "language": "Language",
  "backup": "Backup",
  "backupSignedIn": "Signed in. Your data syncs across devices automatically. Export and import still work for an extra offline backup.",
  "backupLocal": "Data is stored <b>per device in this browser</b> (localStorage). It does <b>not</b> sync between your phone and laptop. Sign in above, or use export and import to move it.",
  "export": "Export",
  "import": "Import",
  "calendarFile": "Calendar file",
  "install": "Install app",
  "trainingPlan": "Training plan",
  "ftp": "Bike FTP (watts)",
  "plannedCount": {
    "one": "{n} planned session on your calendar ({upcoming} from today onward).",
    "other": "{n} planned sessions on your calendar ({upcoming} from today onward)."
  },
  "clearFuture": "Clear future",
  "resetPlan": "Reset training plan",
  "clearNote": "Clearing wipes upcoming sessions only; resetting wipes the whole plan, past and upcoming. Completed and recorded sessions are always kept, so your XP, levels and badges are safe.",
  "routines": "Routines",
  "noRoutines": "No routines yet. Open a gym session and tap “Save as routine”.",
  "packingPresets": "Packing presets",
  "presetPh": "item, item, …",
  "dangerZone": "Danger zone",
  "reseed": "Reset & reseed plan",
  "done": "Done",
  "reseedConfirm": "Reset everything and reload the original plan? Your logged progress will be lost.",
  "reseeded": "Backup exported, plan reseeded",
  "imported": "Data imported",
  "importFailed": "Import failed: that file isn’t a Sprint Ville backup.",
  "exported": "Backup exported",
  "calExported": "Calendar exported",
  "goalsAria": "Edit weekly goals",
  "goalsTitle": "Weekly goals",
  "goalSessions": "Planned sessions",
  "goalKm": "Distance / volume (km)",
  "goalHours": "Training hours",
  "saveGoals": "Save goals",
  "goalsUpdated": "Goals updated",
  "newRecord": "New record · {name}: {prs}",
  "newRecordHead": "New record · {name}",
  "levelsAria": "{sport} levels",
  "levels": "Levels",
  "artwork": "Level artwork",
  "stravaAuto": "Strava: {link} linked · {insert} imported",
  "signedIn": "Signed in",
  "yourAccount": "your account",
  "signOut": "Sign out",
  "signInSync": "Sign in to sync",
  "connectStrava": "Connect Strava",
  "syncNow": "Sync now",
  "disconnect": "Disconnect",
  "poweredByStrava": "Powered by Strava",
  "account": "Account",
  "syncPrompt": "Sign in to sync across your phone and laptop.",
  "signIn": "Sign in",
  "dismiss": "Dismiss",
  "strava": {
    "connected": "Strava connected",
    "denied": "Strava connection cancelled",
    "error": "Strava connection failed",
    "auth_failed": "Connect failed. Sign in first."
  },
  "welcome": {
    "aria": "Welcome to Sprint Ville",
    "coachAlt": "Your coach",
    "coachT": "Meet your coach",
    "coachB": "Your training fights for you. Recorded workouts earn XP, clear quests and score in battles.",
    "plusT": "Make it yours",
    "plusB": "Tap the + button to add a session on any day, with intervals, exercises and a packing list.",
    "installT": "Add to Home Screen",
    "installB": "Install Sprint Ville for a full-screen app that works offline at the gym. Sign in to sync across devices.",
    "skip": "Skip",
    "next": "Next",
    "start": "Start training"
  }
};

en.lang = {
  "label": "Language",
  "en": "English",
  "es": "Spanish"
};

en.pg = {
  "athlete": "Athlete",
  "sceneAlt": "{sport} level {n} scene",
  "charAlt": "{sport} level {n} character",
  "sportGroup": "Sport",
  "levelN": "Level {n}",
  "levelSeeAll": "Level {n}: see every level",
  "toLevel": "{pct}% to level {n}",
  "xpLine": "{into} / {span} XP · {toNext} to LVL {next}",
  "openProfile": "Open profile",
  "ageNew": "New",
  "ageDays": "{n} d",
  "ageMonths": "{n} mo",
  "ageYears": "{n} y",
  "calTitle": {
    "one": "{date} · {n} session",
    "other": "{date} · {n} sessions"
  },
  "act1": "1 activity",
  "act2": "2 activities",
  "act3": "3+ activities",
  "fromStrava": "Imported from Strava",
  "activitySummary": "Activity summary",
  "strainCalibrating": "Calibrating",
  "strainBelow": "Below target",
  "strainAbove": "Above target",
  "strainOn": "On target",
  "strain": "Strain performance",
  "cupAria": {
    "earned": "{name}: earned",
    "locked": "{name}: locked"
  },
  "trophies": "Trophy cabinet",
  "trophyTap": "Tap a trophy to see how to earn it.",
  "earned": "Earned",
  "locked": "Locked",
  "status": {
    "Calibrating": "Calibrating",
    "Detraining": "Detraining",
    "Maintaining": "Maintaining",
    "Productive": "Productive",
    "Peaking": "Peaking",
    "Fatigued": "Fatigued"
  },
  "cardioLoad": "Cardio load",
  "accountSync": "Account & sync",
  "signedIn": "Signed in",
  "syncing": "Syncing across devices",
  "allSettings": "All settings",
  "noCompleted": "No completed sessions yet.",
  "activityHistory": "Activity history",
  "backToFitness": "Back to fitness",
  "activity": "Activity",
  "history": "History",
  "questXp": "{xp} quest XP",
  "level": "Level",
  "workouts": "Workouts",
  "streak": "Streak",
  "accountAge": "Account age",
  "hours": "Hours",
  "overallLevel": "Overall level",
  "fitnessDash": "Fitness dashboard",
  "fitness": "Fitness",
  "changePhoto": "Change profile photo",
  "athleteProfile": "Athlete profile",
  "loadingAthlete": "Loading athlete data…",
  "theirLevels": "Their levels by sport",
  "athleteFailed": "Couldn’t load this athlete. Check your connection.",
  "swipeHint": "Swipe or use the arrow keys for their other sports",
  "cardioFoot": "{from} – {to} · band = your safe-load zone",
  "cardioBreakdown": "Cardio status breakdown",
  "daysN": "{n}d",
  "xpGear": "+{n} XP from gear and gels (your levels only)"
};

en.coach = {
  "zone": {
    "1": "Zone 1: barely working, nose-breathing easy.",
    "2": "Zone 2: you should be able to chat the whole way.",
    "3": "Zone 3: steady and honest, a few words at a time.",
    "4": "Zone 4: threshold. Hard but controlled, no surging.",
    "5": "Zone 5: short and sharp. Full recovery between reps."
  },
  "intensity": {
    "easy": "Keep it genuinely easy. Easy days make the hard days work.",
    "steady": "Settle into a rhythm you could hold for hours.",
    "moderate": "Comfortably hard. Stay smooth, stay relaxed.",
    "threshold": "Sit right on the edge: hard, but never ragged.",
    "quality": "Quality over quantity. Nail every rep, then stop.",
    "vo2": "Big efforts, full recoveries. Start the first rep a touch easy.",
    "race": "Race day. Trust the training and pace the first third."
  },
  "opener": {
    "run": "Run day.",
    "bike": "Time on the bike.",
    "swim": "Into the pool.",
    "gym": "Gym session.",
    "brick": "Brick day: bike, then straight into the run.",
    "mobility": "Mobility work.",
    "other": "Session on the board."
  },
  "raceCue": {
    "run": "Start slower than feels right, settle by the second third, then empty the tank in the last.",
    "bike": "Ride your own numbers, not anyone else’s wheel. Eat early, drink often.",
    "swim": "Find clear water, long strokes, sight every six. Calm is fast.",
    "brick": "Swim calm, ride smart, run proud. Eat early on the bike, it pays you back on the run.",
    "gym": "Warm up properly, open with a lift you know you own, then go for it.",
    "other": "Pace the first third, fuel early, finish strong."
  },
  "raceOpeners": [
    "Race day: {race}.",
    "It’s here. {race}.",
    "{race}. This is what you trained for."
  ],
  "raceClosers": [
    "Every session you logged is in your legs today.",
    "Nothing new today: same breakfast, same kit, same you.",
    "Smile at the hard parts. You earned the right to be here."
  ],
  "race": "Race",
  "raceDone": "{race}: done. Whatever the clock says, you showed up and finished. Proud of you.",
  "raceEve": "{race} is tomorrow. Lay out your kit, eat what you know, sleep early. The hard work is already done.",
  "verified": "Verified on Strava. That one counts. Recover well.",
  "markedDone": "Marked done. Link it on Strava to make it count.",
  "mainSet": "{opener} Main set: {main}.",
  "allCleared": "All quests cleared. Rest up, same time tomorrow.",
  "inARow": "{n} days in a row. Keep stacking them.",
  "sessionVerified": "Session verified. Check what is left on the board.",
  "restDay": "Rest day. Recovery is training too.",
  "streakOn": "Streak on {n}. One verified session keeps it alive.",
  "default": "Quests complete when Strava verifies your session.",
  "moment": {
    "accepted": "Quest accepted. I will see you out there.",
    "questDone": "Quest complete: {text}.",
    "sportLevel": "{label} level {level}. You're getting stronger.",
    "accountLevel": "Account level {level}. You are building something.",
    "stravaNudge": "Connect Strava. Verified sessions are what earn XP and quests."
  }
};

en.badge = {
  "first-workout": {
    "name": "First Steps",
    "desc": "Complete your very first session"
  },
  "streak-3": {
    "name": "On a Roll",
    "desc": "Reach a 3-day streak"
  },
  "streak-7": {
    "name": "Week Warrior",
    "desc": "Reach a 7-day streak"
  },
  "streak-14": {
    "name": "Fortnight Beast",
    "desc": "Reach a 14-day streak"
  },
  "level-5": {
    "name": "Rising Star",
    "desc": "Reach level 5"
  },
  "level-10": {
    "name": "Double Digits",
    "desc": "Reach level 10"
  },
  "workouts-50": {
    "name": "Half Century",
    "desc": "Complete 50 sessions"
  },
  "hours-12": {
    "name": "Time Served",
    "desc": "Train 12+ hours in total"
  },
  "bike-100": {
    "name": "Century Rider",
    "desc": "Ride 100 km in total"
  },
  "bike-500": {
    "name": "Long Hauler",
    "desc": "Ride 500 km in total"
  },
  "run-100": {
    "name": "Road Runner",
    "desc": "Run 100 km in total"
  },
  "swim-25": {
    "name": "Fish",
    "desc": "Swim 25 km in total"
  },
  "brick": {
    "name": "Bricklayer",
    "desc": "Complete a brick session"
  },
  "triple": {
    "name": "Triple Threat",
    "desc": "Run, bike and swim on the same day"
  },
  "all-rounder": {
    "name": "All-Rounder",
    "desc": "Complete a run, bike, swim and gym session"
  },
  "long-run-30": {
    "name": "Marathon Ready",
    "desc": "Complete a single run of 30 km or more"
  },
  "bike-week-200": {
    "name": "Big Bike Week",
    "desc": "Ride 200 km of bike in a single week"
  }
};

en.quest = {
  "plan-done": "Finish today's planned session",
  "min-45": "Train 45+ minutes today",
  "two-disc": "Two disciplines in one day",
  "streak": "Keep the streak alive",
  "km-10": "Cover 10 km today",
  "brick": "Nail the brick session",
  "pack-bag": "Pack tomorrow's bag",
  "rest-day": "Rest day: take it, it counts"
};

en.scene = {
  "coach": "Coach"
};

en.ex = {
  "back-squat": {
    "name": "Back Squat",
    "cues": [
      "Brace your core before you descend",
      "Knees track over toes, sit between the hips",
      "Drive the floor away — full depth"
    ]
  },
  "romanian-deadlift": {
    "name": "Romanian Deadlift",
    "cues": [
      "Hinge at the hips, soft knees",
      "Bar stays close, shins vertical",
      "Feel the hamstring stretch, flat back"
    ]
  },
  "trap-bar-deadlift": {
    "name": "Trap Bar Deadlift",
    "cues": [
      "Chest up, push the floor away",
      "Neutral spine, lats engaged",
      "Stand tall, squeeze glutes at the top"
    ]
  },
  "bulgarian-split-squat": {
    "name": "Bulgarian Split Squat",
    "cues": [
      "Most weight through the front heel",
      "Drop straight down, torso tall",
      "Control the rear knee toward the floor"
    ]
  },
  "step-up": {
    "name": "Step Up",
    "cues": [
      "Drive through the top foot",
      "Don’t push off the trailing leg",
      "Control the descent — no bouncing"
    ]
  },
  "standing-calf-raise": {
    "name": "Standing Calf Raise",
    "cues": [
      "Full range — heels low to high",
      "Pause at the top, squeeze",
      "Slow on the way down"
    ]
  },
  "nordic-hamstring-curl": {
    "name": "Nordic Hamstring Curl",
    "cues": [
      "Anchor the ankles firmly",
      "Lower as slowly as you can",
      "Keep hips extended, hinge from the knees"
    ]
  },
  "copenhagen-plank": {
    "name": "Copenhagen Plank",
    "cues": [
      "Stack shoulder over elbow",
      "Squeeze the top adductor",
      "Keep a straight line head-to-hip"
    ]
  },
  "pull-up": {
    "name": "Pull Up",
    "cues": [
      "Start from a dead hang",
      "Pull elbows down and back",
      "Chin over the bar, control the lower"
    ]
  },
  "dumbbell-bench-press": {
    "name": "Dumbbell Bench Press",
    "cues": [
      "Shoulder blades pinned to the bench",
      "Lower to mid-chest",
      "Press up and slightly together"
    ]
  },
  "seated-cable-row": {
    "name": "Seated Cable Row",
    "cues": [
      "Tall chest, pull to the navel",
      "Squeeze shoulder blades together",
      "Don’t lean back — stay over the hips"
    ]
  },
  "shoulder-press": {
    "name": "Shoulder Press",
    "cues": [
      "Brace, don’t arch the lower back",
      "Press to a locked-out finish",
      "Bar/dumbbells over the mid-foot"
    ]
  },
  "face-pull": {
    "name": "Face Pull",
    "cues": [
      "Pull to eye level, elbows high",
      "Externally rotate at the end",
      "Light weight, slow tempo"
    ]
  },
  "pallof-press": {
    "name": "Pallof Press",
    "cues": [
      "Square hips and shoulders to the front",
      "Press straight out, resist the twist",
      "Slow out, slow back"
    ]
  },
  "barbell-bench-press": {
    "name": "Bench Press (Barbell)",
    "cues": [
      "Feet planted, shoulder blades squeezed",
      "Lower to the lower chest, elbows ~45°",
      "Press up and slightly back over the shoulders"
    ]
  },
  "incline-dumbbell-press": {
    "name": "Incline Bench Press (Dumbbell)",
    "cues": [
      "Bench at 30–45°",
      "Lower to the upper chest",
      "Press up without clanking the bells"
    ]
  },
  "cable-fly-crossover": {
    "name": "Cable Fly Crossovers",
    "cues": [
      "Soft bend in the elbows, keep it fixed",
      "Hug a barrel — hands meet in front",
      "Slow back to a stretch"
    ]
  },
  "dumbbell-chest-fly": {
    "name": "Chest Fly (Dumbbell)",
    "cues": [
      "Slight bend in the elbows",
      "Open wide to a stretch, not past the shoulders",
      "Squeeze the chest to bring them together"
    ]
  },
  "machine-chest-fly": {
    "name": "Chest Fly (Machine)",
    "cues": [
      "Seat so the handles are at chest height",
      "Elbows soft, squeeze together",
      "Control the return"
    ]
  },
  "band-chest-fly": {
    "name": "Chest Fly (Band)",
    "cues": [
      "Step out until the band is tight at the start",
      "Arms wide, slight elbow bend",
      "Squeeze, pause, slow back"
    ]
  },
  "suspension-chest-fly": {
    "name": "Chest Fly (Suspension)",
    "cues": [
      "Body in a straight plank line",
      "Open the arms slowly, elbows soft",
      "Squeeze back up — steeper is harder"
    ]
  },
  "chest-dip": {
    "name": "Chest Dip",
    "cues": [
      "Lean forward slightly to load the chest",
      "Lower until shoulders are just below elbows",
      "Press back up to lockout"
    ]
  },
  "assisted-chest-dip": {
    "name": "Chest Dip (Assisted)",
    "cues": [
      "More counterweight makes it easier",
      "Lean forward, lower under control",
      "Press up without bouncing off the pad"
    ]
  },
  "weighted-chest-dip": {
    "name": "Chest Dip (Weighted)",
    "cues": [
      "Belt snug, weight hanging still",
      "Same depth as a bodyweight dip",
      "Drive up, don’t swing"
    ]
  },
  "bent-over-row": {
    "name": "Bent Over Row (Barbell)",
    "cues": [
      "Hinge to ~45°, flat back",
      "Pull the bar to the lower ribs",
      "Lower under control, no torso swing"
    ]
  },
  "lat-pulldown": {
    "name": "Lat Pulldown (Cable)",
    "cues": [
      "Thighs locked under the pad",
      "Pull the bar to the upper chest",
      "Elbows down and in, slow on the way up"
    ]
  },
  "deadlift": {
    "name": "Deadlift (Barbell)",
    "cues": [
      "Bar over mid-foot, shins close",
      "Brace, push the floor away",
      "Lock out with the glutes, not the lower back"
    ]
  },
  "lateral-raise": {
    "name": "Lateral Raise (Dumbbell)",
    "cues": [
      "Lead with the elbows",
      "Raise to shoulder height, no higher",
      "Slow down, no swinging"
    ]
  },
  "arnold-press": {
    "name": "Arnold Press (Dumbbell)",
    "cues": [
      "Start palms facing you at the chin",
      "Rotate out as you press up",
      "Reverse the turn on the way down"
    ]
  },
  "dumbbell-curl": {
    "name": "Bicep Curl (Dumbbell)",
    "cues": [
      "Elbows pinned to your sides",
      "Curl up, turn the pinkies in at the top",
      "Lower all the way, slowly"
    ]
  },
  "hammer-curl": {
    "name": "Hammer Curl (Dumbbell)",
    "cues": [
      "Thumbs up, palms facing each other",
      "Elbows still, curl to the shoulder",
      "Control the lower"
    ]
  },
  "bicep-curl-21s": {
    "name": "21s Bicep Curl",
    "cues": [
      "7 reps bottom half, 7 top half, 7 full",
      "Elbows stay at your sides",
      "Lighter than your normal curl"
    ]
  },
  "triceps-pushdown": {
    "name": "Triceps Pushdown",
    "cues": [
      "Elbows pinned to your sides",
      "Push down to full lockout",
      "Only the forearms move"
    ]
  },
  "triceps-rope-pushdown": {
    "name": "Triceps Rope Pushdown",
    "cues": [
      "Elbows tight to the ribs",
      "Split the rope apart at the bottom",
      "Control the rope back up"
    ]
  },
  "leg-press": {
    "name": "Leg Press (Machine)",
    "cues": [
      "Feet shoulder-width, mid-platform",
      "Lower until the knees reach ~90°",
      "Don’t lock the knees hard at the top"
    ]
  },
  "leg-extension": {
    "name": "Leg Extension (Machine)",
    "cues": [
      "Knee lined up with the machine’s pivot",
      "Extend fully, squeeze the quads",
      "Slow on the way down"
    ]
  },
  "lying-leg-curl": {
    "name": "Lying Leg Curl (Machine)",
    "cues": [
      "Hips pressed into the pad",
      "Curl the heels to the glutes",
      "Lower under control"
    ]
  },
  "seated-leg-curl": {
    "name": "Seated Leg Curl (Machine)",
    "cues": [
      "Thigh pad snug above the knees",
      "Curl the heels down and back",
      "Slow return to a stretch"
    ]
  },
  "box-squat": {
    "name": "Box Squat (Barbell)",
    "cues": [
      "Sit back to the box, shins vertical",
      "Pause briefly, stay braced",
      "Drive up without rocking"
    ]
  },
  "barbell-bulgarian-split-squat": {
    "name": "Bulgarian Split Squat (Barbell)",
    "cues": [
      "Bar on the upper back, rear foot on the bench",
      "Drop straight down, torso tall",
      "Drive through the front heel"
    ]
  },
  "box-jump": {
    "name": "Box Jump",
    "cues": [
      "Swing the arms, jump up — not out",
      "Land soft and quiet, knees out",
      "Step down, don’t jump down"
    ]
  },
  "calf-press": {
    "name": "Calf Press (Machine)",
    "cues": [
      "Balls of the feet on the platform edge",
      "Full stretch at the bottom",
      "Press up high and pause"
    ]
  },
  "calf-extension-machine": {
    "name": "Calf Extension (Machine)",
    "cues": [
      "Knees straight but not locked",
      "Point the toes through the full range",
      "Slow on the way back"
    ]
  },
  "bird-dog": {
    "name": "Bird Dog",
    "cues": [
      "Hands under shoulders, knees under hips",
      "Reach opposite arm and leg long",
      "Hips stay level — no twisting"
    ]
  },
  "ab-wheel": {
    "name": "Ab Wheel",
    "cues": [
      "Tuck the pelvis, ribs down",
      "Roll out only as far as you can hold a flat back",
      "Pull back with the abs, not the hips"
    ]
  },
  "ab-scissors": {
    "name": "Ab Scissors",
    "cues": [
      "Lower back pressed into the floor",
      "Legs long, cross and switch",
      "Small, controlled kicks"
    ]
  },
  "bicycle-crunch": {
    "name": "Bicycle Crunch",
    "cues": [
      "Elbow to the opposite knee",
      "Extend the other leg long",
      "Rotate through the ribs, not the neck"
    ]
  },
  "bicycle-crunch-raised-legs": {
    "name": "Bicycle Crunch Raised Legs",
    "cues": [
      "Legs stay up off the floor throughout",
      "Elbow to the opposite knee",
      "Slow and controlled beats fast"
    ]
  },
  "burpee": {
    "name": "Burpee",
    "cues": [
      "Hands down, jump the feet back",
      "Chest to the floor, push up",
      "Feet in, jump with the arms overhead"
    ]
  },
  "air-bike": {
    "name": "Air Bike",
    "cues": [
      "Push and pull the handles",
      "Drive through the whole pedal stroke",
      "Harder work = more air resistance"
    ]
  },
  "aerobics": {
    "name": "Aerobics",
    "cues": [
      "Step fully onto the platform",
      "Keep a steady rhythm",
      "Breathe — conversational pace"
    ]
  },
  "boxing": {
    "name": "Boxing",
    "cues": [
      "Hands up, chin down",
      "Punch from the hips, not the arm",
      "Stay light on the feet"
    ]
  }
};

en.muscle = {
  "Chest": "Chest",
  "Back": "Back",
  "Shoulders": "Shoulders",
  "Biceps": "Biceps",
  "Triceps": "Triceps",
  "Forearms": "Forearms",
  "Traps": "Traps",
  "Quads": "Quads",
  "Hamstrings": "Hamstrings",
  "Glutes": "Glutes",
  "Calves": "Calves",
  "Adductors": "Adductors",
  "Abs": "Abs",
  "Full body": "Full body",
  "Cardio": "Cardio"
};

en.equip = {
  "Barbell": "Barbell",
  "Dumbbell": "Dumbbell",
  "Kettlebell": "Kettlebell",
  "Machine": "Machine",
  "Cable": "Cable",
  "Band": "Band",
  "Trap bar": "Trap bar",
  "Bodyweight": "Bodyweight",
  "Other": "Other"
};

en.gym = {
  "kind": {
    "warmup": "Warm-up",
    "work": "Work",
    "drop": "Drop",
    "failure": "Failure"
  },
  "letter": {
    "warmup": "W",
    "drop": "D",
    "failure": "F"
  },
  "rest": "Rest {time}",
  "restOff": "Rest off",
  "logged": "Logged",
  "restLeft": "Rest {time} left",
  "restK": "Rest",
  "less15": "15 seconds less",
  "more15": "15 seconds more",
  "skip": "Skip",
  "time": "Time",
  "pressStart": "press Start when you’re ready",
  "start": "Start",
  "save": "Save",
  "finish": "Finish",
  "exercises": "Exercises",
  "noExercises": "No exercises yet. Add some, or start from a routine in Settings.",
  "addExercises": "Add exercises",
  "saveRoutine": "Save as routine",
  "menu": {
    "up": "Move up",
    "down": "Move down",
    "link": "Superset with next",
    "unlink": "Remove from superset",
    "replace": "Replace exercise",
    "remove": "Remove exercise"
  },
  "more": "More",
  "moreAria": "{name}: more",
  "colSet": "Set",
  "colLast": "Last",
  "colTime": "Time",
  "colKg": "Kg",
  "colPlusKg": "+Kg",
  "colReps": "Reps",
  "done": "Done",
  "supersetAria": "Superset {letter}: {name}",
  "superset": "Superset {letter}",
  "historyAria": "{name}: history and records",
  "dragAria": "Drag to reorder {name}",
  "dragTitle": "Drag to reorder",
  "restBetween": "Rest between sets",
  "note": "Note",
  "notePh": "A note for this exercise",
  "noteAria": "Note for {name}",
  "howTo": "How to",
  "addSet": "Add set",
  "setName": "{kind} set {label}",
  "useLast": "Use last time: {set}",
  "lastPrefix": "Last ",
  "changeType": "{name}. Change type or remove",
  "removeSet": "Remove set",
  "clockAria": {
    "start": "Start the clock for {name}",
    "stop": "Stop the clock for {name}"
  },
  "seconds": "seconds",
  "addedKilos": "added kilos",
  "kilos": "kilos",
  "reps": "reps",
  "setDone": "{name} done",
  "setDonePR": "{name} done, personal record",
  "pr": "PR",
  "sumSets": "Sets",
  "sumVolume": "Volume",
  "sumTime": "Time",
  "savedEarned": "Saved. This session earned",
  "backToLog": "Back to the log",
  "routineTitle": "Save as routine",
  "routineLabel": "Routine name",
  "routineSubmit": "Save routine",
  "routineSaved": "Saved “{name}”. Start it from Settings or the + button.",
  "tickFirst": "Tick at least one working set first.",
  "saved": "Saved",
  "flyChip": "+1 set",
  "replaceTitle": "Replace exercise",
  "removeConfirm": {
    "one": "Remove {name}? Its {n} logged set goes too.",
    "other": "Remove {name}? Its {n} logged sets go too."
  }
};

en.pose = {
  "run": [
    "Tall posture, relaxed shoulders",
    "Quick light cadence (~180 spm)",
    "Land under your hips"
  ],
  "bike": [
    "Smooth, round pedal stroke",
    "Relaxed grip and shoulders",
    "Hold target RPE / HR"
  ],
  "swim": [
    "Long reach, high elbow catch",
    "Rotate from the hips",
    "Exhale steadily underwater"
  ],
  "mobility": [
    "Move slow and controlled",
    "Breathe into each position",
    "Never force a stretch"
  ],
  "fallback": [
    "Control the eccentric",
    "Full range of motion",
    "Log weight + RPE"
  ]
};

en.stats = {
  "heaviest": "Heaviest: {v} kg",
  "e1rm": "Est. 1RM: {v} kg",
  "mostReps": "Most reps: {v}",
  "longest": "Longest: {v} s",
  "subE1rm": "est. 1RM",
  "subHeaviest": "heaviest",
  "subLongest": "longest",
  "subReps": "most reps",
  "repsN": "{n} reps",
  "noSets": "No gym sets logged in the last four weeks.",
  "balance": "{total} working sets in four weeks. {muscle} got the most ({pct}%).",
  "noneFor": "None for {list}.",
  "groupsNoSets": "{n} muscle groups had no sets.",
  "or": "or"
};

en.split = {
  "preset": {
    "full3": "Full body ×3",
    "upper-lower": "Upper / Lower",
    "ppl": "Push / Pull / Legs",
    "arnold": "Arnold split",
    "bro5": "Bro split ×5",
    "ppl6": "Push / Pull / Legs ×6"
  },
  "day": {
    "fullA": "Full body A",
    "fullB": "Full body B",
    "fullC": "Full body C",
    "upper": "Upper",
    "lower": "Lower",
    "push": "Push",
    "pull": "Pull",
    "legs": "Legs",
    "chestBack": "Chest & back",
    "shouldersArms": "Shoulders & arms",
    "chest": "Chest",
    "back": "Back",
    "shoulders": "Shoulders",
    "arms": "Arms"
  },
  "rest": "Rest",
  "dayN": "Day {n}",
  "addDay": "Add at least one training day.",
  "tooMany": "{gym} gym days, but only {days} training days a week. The coach will fit what it can.",
  "noGroups": "{label} has no muscle groups yet.",
  "missing": "No day trains {list}.",
  "backToBack": "{a} and {b} both train {list} on back-to-back days."
};

en.gh = {
  "est1rm": "Estimated 1RM",
  "longestSet": "Longest set",
  "mostReps": "Most reps",
  "chartAria": "From {a} on {da} to {b} on {db}",
  "exercise": "Exercise",
  "tE1rm": "Est. 1RM",
  "tHeaviest": "Heaviest",
  "tMostReps": "Most reps",
  "tLongest": "Longest",
  "tBest": "Best session",
  "volumeOn": "volume · {date}",
  "historyAria": "{name} history",
  "history": "History",
  "e1rmNote": "Est. 1RM is an estimate from your best set (Epley formula, sets of {n} reps or fewer), not a lift you did.",
  "sessions": "Sessions",
  "noTicked": "No ticked sets for this exercise yet. Its records and chart start with your first logged session.",
  "records": "Records",
  "recordsEmpty": "Your best lifts land here once you’ve logged a gym session.",
  "plaqueAria": "{name}: {value} {sub}. Open history",
  "weeklyAria": "Working sets per week: {vals}",
  "weeklyAriaM": "Working sets per week for {muscle}: {vals}",
  "gym": "Gym",
  "gymEmpty": "Log a gym session and your weekly volume and muscle balance show up here.",
  "gymVolume": "Gym volume",
  "setsThisWeek": " sets this week",
  "muscle": "Muscle",
  "allMuscles": "All muscles",
  "perWeek": "Working sets per week · {from} – this week",
  "balance": "Muscle balance",
  "last4": "last 4 weeks"
};

en.pk = {
  "kind": {
    "weight_reps": "Weight and reps",
    "bodyweight": "Bodyweight reps",
    "time": "Time"
  },
  "addExercises": "Add exercises",
  "yours": " · yours",
  "nothing": "Nothing matches. Try fewer letters, clear a filter, or create it.",
  "recent": "Recent",
  "create": "Create",
  "add": "Add",
  "addN": "Add {n}",
  "name": "Name",
  "equipment": "Equipment",
  "mainMuscle": "Main muscle",
  "loggedAs": "Logged as",
  "back": "Back",
  "saveExercise": "Save exercise",
  "createExercise": "Create exercise",
  "search": "Search exercise",
  "allEquipment": "All equipment",
  "allMuscles": "All muscles",
  "muscle": "Muscle",
  "save": "Save",
  "errName": "Give it a name.",
  "errExists": "That exercise already exists.",
  "routine": "Routine"
};

en.ed = {
  "segKind": {
    "warmup": "Warm-up",
    "work": "Work",
    "rest": "Rest / float",
    "cooldown": "Cool-down"
  },
  "label": "Label",
  "min": "min",
  "removeSegment": "Remove segment",
  "exercise": "Exercise",
  "superset": "Superset {letter}",
  "setsAria": "{name} sets",
  "repsAria": "{name} reps",
  "secondsAria": "{name} seconds",
  "sets": " sets",
  "reps": "reps",
  "s": "s",
  "moveUp": "Move {name} up",
  "moveDown": "Move {name} down",
  "drag": "Drag to reorder {name}",
  "remove": "Remove {name}",
  "item": "Item",
  "removeItem": "Remove item",
  "newSession": "New session",
  "editSession": "Edit session",
  "startRoutine": "Start a routine",
  "title": "Title",
  "titlePh": "e.g. Long ride Z2",
  "type": "Type",
  "intensity": "Intensity",
  "date": "Date",
  "distance": "Distance (km, optional)",
  "duration": "Duration: {d}",
  "notes": "Notes / plan",
  "notesPh": "Targets, paces, reminders…",
  "intervals": "Interval structure",
  "noSegments": "No segments. Add work/rest blocks to draw the interval chart.",
  "addSegment": "Add segment",
  "gymExercises": "Gym exercises",
  "noExercises": "No exercises.",
  "addExercises": "Add exercises",
  "packing": "Packing list",
  "noItems": "No items.",
  "addItem": "Add item",
  "delete": "Delete",
  "duplicate": "Duplicate",
  "cancel": "Cancel",
  "save": "Save",
  "newSeg": "Work",
  "deleteConfirm": "Delete this session? This cannot be undone.",
  "deleted": "Session deleted",
  "duplicated": "Session duplicated",
  "session": "Session",
  "questAccepted": "Quest accepted",
  "saved": "Session saved",
  "copy": "{title} (copy)"
};

en.ob = {
  "eco": {
    "endurance": {
      "name": "Endurance / Triathlon",
      "sub": "Swim, bike & run progression"
    },
    "hyrox": {
      "name": "HYROX",
      "sub": "Functional hybrid power + aerobic pacing"
    },
    "hybrid": {
      "name": "Hybrid Athlete",
      "sub": "Weight-room strength + cardio disciplines"
    },
    "gym": {
      "name": "Only Gym / Strength",
      "sub": "Weight training, splits & conditioning"
    }
  },
  "athlete": {
    "tri": {
      "name": "Triathlete",
      "sub": "Swim · bike · run"
    },
    "run": {
      "name": "Runner",
      "sub": "5k to ultra-marathon"
    },
    "bike": {
      "name": "Cyclist",
      "sub": "Road, gravel & endurance"
    },
    "swim": {
      "name": "Swimmer",
      "sub": "Pool & open water"
    }
  },
  "goal": {
    "sprint": {
      "name": "Sprint Triathlon",
      "sub": "750m swim · 20k bike · 5k run"
    },
    "olympic": {
      "name": "Olympic Triathlon",
      "sub": "1.5k swim · 40k bike · 10k run"
    },
    "half": {
      "name": "70.3 · Half-Ironman",
      "sub": "1.9k swim · 90k bike · 21.1k run"
    },
    "full": {
      "name": "140.6 · Full Ironman",
      "sub": "3.8k swim · 180k bike · 42.2k run"
    },
    "5k": {
      "name": "5k · 10k",
      "sub": "Speed & threshold development"
    },
    "half-mar": {
      "name": "Half Marathon",
      "sub": "21.1k endurance build"
    },
    "marathon": {
      "name": "Marathon",
      "sub": "42.2k full distance"
    },
    "ultra": {
      "name": "Ultra / Trail",
      "sub": "50k+ time-on-feet focus"
    },
    "fondo": {
      "name": "Gran Fondo",
      "sub": "100–160k endurance event"
    },
    "century": {
      "name": "Century Ride",
      "sub": "160k / 100 miles"
    },
    "stage": {
      "name": "Stage Race / Tour",
      "sub": "Multi-day back-to-back load"
    },
    "ftp": {
      "name": "FTP Builder",
      "sub": "No race — raise raw power"
    },
    "ow15": {
      "name": "Open Water 1.5k",
      "sub": "First open-water distance"
    },
    "ow3k": {
      "name": "Open Water 3k+",
      "sub": "Marathon-swim endurance"
    },
    "meet": {
      "name": "Pool Meet",
      "sub": "100–400m race pace"
    },
    "fitness": {
      "name": "General Fitness",
      "sub": "Technique & aerobic base"
    }
  },
  "gymgoal": {
    "strength": {
      "name": "Maximum Strength",
      "sub": "Heavy compound lifts, low reps"
    },
    "hypertrophy": {
      "name": "Hypertrophy / Muscle Building",
      "sub": "Volume-driven splits"
    },
    "conditioning": {
      "name": "Functional Conditioning",
      "sub": "Engine work, circuits, carries"
    },
    "support": {
      "name": "Endurance & Injury Prevention",
      "sub": "Strength that supports cardio sport"
    }
  },
  "hyb": {
    "Gym / Strength": "Gym / Strength",
    "Running": "Running",
    "Cycling": "Cycling",
    "Swimming": "Swimming"
  },
  "gen": [
    "AI Coach compiling multi-sport macrocycle…",
    "Balancing periodization curves…",
    "Calculating intensity distribution…",
    "Scaling strength & watt targets to your baselines…",
    "Validating progressive recovery phases…"
  ],
  "qEco": "Select your primary training ecosystem:",
  "qAthlete": "What kind of endurance athlete are you?",
  "qGoal": "What is your primary distance goal?",
  "qHybrid": "Build your hybrid mix.",
  "hybridSub": "Pick every discipline your week should include",
  "qGymGoal": "What is your primary weight room goal?",
  "qHyrox": "Your HYROX pacing & functional baselines.",
  "runPace1k": "Current run pace (1k repeats)",
  "runPacePh": "4:45 min/km",
  "sled": "Sled push / pull comfort",
  "sledPh": "e.g. 125 kg push, steady",
  "wallball": "Wall ball threshold (unbroken reps)",
  "wallballPh": "e.g. 40 reps @ 6 kg",
  "qRace": "When is your primary A-Race?",
  "raceDate": "Race date",
  "raceName": "Race name",
  "raceNamePhHyrox": "HYROX Stockholm",
  "raceNamePh": "Ironman 70.3 Marbella",
  "finish": "Just finish comfortably",
  "pr": "Execute a PR / time goal",
  "qBaselines": "Set your performance baselines.",
  "ftp": "Cycling FTP (W)",
  "runThreshold": "Run threshold pace",
  "runThresholdPh": "4:30 min/km",
  "swimPace": "Swim 100m pace",
  "swimPacePh": "1:45 / 100m",
  "rhr": "Resting HR",
  "maxhr": "Max HR",
  "optional": "optional",
  "qWeek": "What does your training week look like?",
  "longDays": "Preferred long-session days",
  "restDays": "Absolute rest days",
  "capacity": "Weekly training capacity",
  "perWeek": " h / week",
  "qAnalysis": "Analyzing your athletic profile with Strava",
  "hSessions": "Sessions · last 4 weeks",
  "hVolume": "Avg weekly volume",
  "hBike": "Weekly bike",
  "hRun": "Weekly run",
  "hSwim": "Weekly swim",
  "hVerified": "Strava-verified",
  "gap": "Your target of <b>{target} h/week</b> is well above your recent ~{recent} h/week. The plan will apply an injury-prevention ramp: volume builds at most 10–15% per week from your real baseline.",
  "match": "Your target of <b>{target} h/week</b> matches your recent training. The plan builds straight from your baseline.",
  "noHistory": "No recent history found. The plan starts from a conservative base and builds gradually.",
  "restDay": "Rest day",
  "moveHere": ": tap to move {group} here",
  "dayName": "Name of day {n}",
  "removeDay": "Remove {label}",
  "addGroup": "Add a muscle group to {label}",
  "add": "Add",
  "qSplit": "Build your gym split.",
  "splitSub": "Start from a preset, then shape it. Tap a muscle, then tap another day to move it, or drag it.",
  "selectedAria": "{group} selected",
  "selected": "<b>{group}</b> selected",
  "moveBefore": "Move {group} to the day before",
  "moveAfter": "Move {group} to the day after",
  "remove": "Remove",
  "trainingDay": "Training day",
  "restDayBtn": "Rest day",
  "aria": "AI coach setup",
  "back": "Back",
  "stepAnalysis": "AI Coach · Strava analysis",
  "step": "AI Coach · Step {n} of {total}",
  "generate": "Generate tailored plan",
  "continue": "Continue",
  "genAria": "Generating plan",
  "genSub": "This takes a few seconds. Your plan is being tailored.",
  "added": {
    "one": "AI Coach added {n} tailored session to your calendar",
    "other": "AI Coach added {n} tailored sessions to your calendar"
  },
  "failed": "Plan generation failed. Try again.",
  "pickEco": "Pick your training ecosystem first",
  "pickAthlete": "Pick your discipline first",
  "pickGoal": "Pick your distance goal first",
  "pickHybrid": "Pick at least one discipline",
  "pickGymGoal": "Pick your weight room goal first",
  "signIn": "Sign in to generate a plan."
};

en.chat = {
  "chat": "Chat",
  "signInText": "Sign in to add friends and message them. Your training stays private; only what you send is shared.",
  "signIn": "Sign in",
  "loading": "Loading your chats…",
  "unreadN": "{n} unread",
  "general": "General",
  "direct": "Direct",
  "more": "More",
  "yourUsername": "Your username: {name}. Edit",
  "notSet": "not set",
  "setUsername": "Set your username",
  "addFriend": "Add friend",
  "request": "Request",
  "wantsFriends": "{handle} wants to be friends",
  "accept": "Accept",
  "moreFor": "More for {name}",
  "declineRequest": "Decline request",
  "you": "You: ",
  "sayHello": "Say hello",
  "threadAria": "{name}",
  "threadAriaUnread": {
    "one": "{name}, {n} unread",
    "other": "{name}, {n} unread"
  },
  "requested": "Requested",
  "waitingFor": "Waiting for {who}",
  "them": "them",
  "cancelRequest": "Cancel request",
  "noFriends": "No friends yet. Tap Add friend and type their username, or open an athlete on Ranks.",
  "noMessages": "No messages yet. Say hello.",
  "read": " · Read",
  "backToChats": "Back to chats",
  "viewProfileOf": "View {name}’s profile",
  "friend": "Friend",
  "moreOptions": "More options",
  "viewProfile": "View profile",
  "removeFriend": "Remove friend",
  "messagePh": "Message {name}",
  "message": "Message",
  "send": "Send",
  "theirUsername": "Their username",
  "add": "Add",
  "addHint": "Type their exact username, or tap an athlete on Ranks and add them from their profile.",
  "usernameRule": "Usernames are 3–20 letters, numbers or _",
  "nowFriendsWith": "You and {name} are friends",
  "requestSent": "Request sent to @{name}",
  "friendAdded": "Friend added",
  "wentWrong": "Something went wrong",
  "removeConfirm": "Remove {name} from your friends? You won’t be able to message each other.",
  "usernamePrompt": "Your username (3–20 letters, numbers or _). Friends use it to find you.",
  "nowAt": "You’re now @{name}",
  "open": "Open",
  "chatUnread": "Chat, {n} unread",
  "notifications": "Notifications",
  "notificationsNew": "Notifications, {n} new",
  "friendRequests": "Friend requests",
  "decline": "Decline {name}",
  "updates": "Updates",
  "nothingNew": "Nothing new. Friend requests and app news show up here.",
  "notif": {
    "accepted": "{name} accepted your friend request",
    "request": "{name} wants to be friends"
  },
  "btn": {
    "friends": "Message",
    "incoming": "Accept request",
    "outgoing": "Requested",
    "none": "Add friend"
  },
  "nowFriends": "You’re now friends",
  "requestSentShort": "Friend request sent"
};

en.room = {
  "athlete": "Athlete",
  "unblock": "Unblock {name}",
  "report": "Report message",
  "block": "Block {name}",
  "removeMine": "Remove my message",
  "removeAdmin": "Remove (admin)",
  "more": "More",
  "moreAria": "More for this message",
  "removed": "Message removed",
  "hidden": "Message hidden (you blocked {name})",
  "sending": "Sending…",
  "notSent": "Not sent.",
  "retry": "Retry",
  "discard": "Discard",
  "openProfile": "{name}, open profile",
  "loadingEarlier": "Loading earlier messages…",
  "start": "This is the start of General. Be kind, keep it about training.",
  "empty": "No messages yet. Say hello to everyone.",
  "loading": "Loading General…",
  "general": "General",
  "loadFailed": "Couldn’t load General. {error}",
  "tryAgain": "Try again",
  "aria": "General chat",
  "offline": "You’re offline. You can read; sending waits until you’re back.",
  "ph": "Message everyone",
  "phAria": "Message everyone in General",
  "send": "Send",
  "whatsWrong": "What’s wrong? (optional)",
  "reportNote": "The owner of Sprint Ville reviews every report. The author isn’t told who reported it.",
  "reportBtn": "Report",
  "reported": "Reported. Thanks for keeping General friendly.",
  "reportFailed": "Couldn’t report",
  "blockConfirm": "Block {name}? Their messages will be hidden for you. They won’t be told.",
  "blocked": "{name} is blocked",
  "removeConfirm": "Remove this message for everyone?",
  "wentWrong": "Something went wrong",
  "roomFailed": "Couldn’t load the room",
  "offlineSend": "You’re offline. Your message will need sending again once you’re back.",
  "slowDown": "Slow down: at most 10 messages a minute.",
  "slowDownShort": "Slow down: at most 10 a minute.",
  "writeFirst": "Write something first.",
  "tooLong": "Keep it under {n} characters."
};

en.auth = {
  "writeError": "Couldn’t save that change to your account. It may reappear when you reload. {detail}",
  "checkConnection": "Check your connection and try again.",
  "signedInSynced": {
    "one": "Signed in · synced {n} local session to your account",
    "other": "Signed in · synced {n} local sessions to your account"
  },
  "signedInSyncing": "Signed in · your data is now syncing",
  "setPassword": "Set a new password",
  "newPassword": "New password",
  "confirmPassword": "Confirm new password",
  "updatePassword": "Update password",
  "noMatch": "Passwords don’t match.",
  "updated": "Password updated. You’re signed in.",
  "updateFailed": "Could not update password",
  "signIn": "Sign in",
  "close": "Close",
  "title": "Sign in to sync",
  "sub": "Your training, on every device.",
  "email": "Email",
  "password": "Password",
  "create": "Create account",
  "forgot": "Forgot password?",
  "magic": "Email me a magic link",
  "emailFirst": "Type your email above first.",
  "magicSent": "Check your email for the magic link.",
  "magicFailed": "Could not send link",
  "resetSent": "Check your email for a password-reset link.",
  "resetFailed": "Could not send reset email",
  "created": "Account created. Confirm your email, then sign in.",
  "failed": "Sign-in failed",
  "err": {
    "invalid": "Wrong email or password.",
    "unconfirmed": "Confirm your email first, then sign in.",
    "exists": "There’s already an account with that email. Sign in instead.",
    "short": "The password needs at least 6 characters."
  }
};

en.lb = {
  "daysLeft": {
    "one": "<b>{n}</b> day left in season {s}",
    "other": "<b>{n}</b> days left in season {s}"
  },
  "title": "Leaderboards",
  "monthly": "Monthly season",
  "prize": "First place wins a 20% discount on your next MOSKE order.",
  "season": "Season",
  "allTime": "All-time",
  "loading": "Loading the leaderboard…",
  "ranks": "Ranks",
  "noSync": "Leaderboards need cloud sync configured.",
  "empty": "No ranked athletes yet. Complete a verified workout to appear here.",
  "failed": "Couldn’t load the leaderboard. Check your connection and try again.",
  "up": "Up {n} since your last visit",
  "down": "Down {n} since your last visit",
  "new": "New",
  "same": "Same rank as your last visit",
  "top3": "Top three",
  "podAria": "#{rank} {name}, {xp} XP",
  "toPass": "<b class=\"lb-gap\">{xp} XP</b> to pass {name}",
  "behind": "{name} is <b class=\"lb-gap\">{xp} XP</b> behind you",
  "rival": "Your rival",
  "chaser": "Your chaser",
  "you": "You #{rank}"
};

en.pp = {
  "ms": {
    "first": "First Steps",
    "tenK": "First 10K",
    "centurion": "Centurion",
    "half": "Half Century",
    "king": "Consistency King",
    "beast": "Fortnight Beast"
  },
  "profile": "Profile",
  "athlete": "Athlete",
  "rank": "Season rank #{rank} · ",
  "level": "Level {n}",
  "workouts": "Workouts",
  "distance": "Distance",
  "streak": "Streak",
  "hours": "Hours",
  "achievements": "Achievements",
  "failed": "Couldn’t load this profile.",
  "loading": "Loading profile…"
};

en.misc = {
  "week": "Week path",
  "stopLabel": "{day}: {what}",
  "restLow": "rest",
  "nothing": "nothing planned",
  "and": " and ",
  "verified": ", verified",
  "today": ", today",
  "gateAria": "{title} in {n} days",
  "daysShort": "{n}d",
  "todayLow": "today",
  "dShort": "{n} d",
  "weekAria": "Week path: {flags} of {planned} days verified{ev}. Open the season path",
  "weekAriaEv": ", {title} in {n} days",
  "weekN": "Week {n}",
  "now": "Now",
  "sessionsVerified": "{done} of {planned} sessions verified",
  "sessionsWord": " sessions · ",
  "hPlanned": " h planned",
  "next8": "Next 8 weeks",
  "seasonPath": "Season path",
  "addRace": "Add a race in Settings and the path runs to its finish gate.",
  "shop": "Shop",
  "loadingProducts": "Loading products…",
  "noProducts": "No products in this drop yet.",
  "shopFailed": "Couldn’t load the shop. Check your connection and try again.",
  "shareCard": "Share card",
  "drawing": "Drawing your card…",
  "drawFailed": "Couldn’t draw the card. Try again in a moment.",
  "shareAlt": "Your share card: {title}",
  "sharePost": "Share post",
  "shareStory": "Share story",
  "savePost": "Save post",
  "saveStory": "Save story",
  "sizes": "Post is 1080 × 1350, story is 1080 × 1920.",
  "session": "Session",
  "shareText": "{title} · done",
  "shareFailed": "Sharing didn’t work here. Try Save instead.",
  "trainedWith": "TRAINED WITH SPRINT VILLE",
  "refreshing": "Refreshing…",
  "upToDate": "Up to date",
  "refreshFailed": "Couldn’t refresh",
  "demoAthlete": "Demo athlete",
  "wentWrong": "Something went wrong",
  "thatsYou": "That’s you.",
  "noAthlete": "No athlete is called @{name}.",
  "friendsOnly": "You can only message friends.",
  "signInFirst": "Sign in first",
  "syncFailed": "Sync failed ({status})",
  "stravaActivity": "Strava activity"
};

en.pace = {
  "run": {
    "easy": "~5:05–5:30 /km",
    "steady": "~5:00 /km",
    "moderate": "MP ~4:40–4:55 /km",
    "threshold": "~4:10–4:25 /km (RPE 6–7)",
    "quality": "hard reps, RPE 7–8",
    "vo2": "RPE 8–9",
    "race": "race pace"
  },
  "bike": {
    "easy": "Z2 recovery, RPE 3",
    "steady": "Z2 conversational, RPE 3–4",
    "threshold": "2–3×12–15′, RPE 6–7",
    "quality": "RPE 7",
    "vo2": "5×3′, RPE 8–9",
    "race": "race effort"
  },
  "swim": {
    "easy": "easy aerobic",
    "steady": "aerobic technique"
  },
  "brick": {
    "race": "70.3 race pace off the bike"
  }
};

en.sheet = {
  "back": "Back",
  "close": "Close"
};

en.rt = {
  "exercises": {
    "one": "{n} exercise",
    "other": "{n} exercises"
  },
  "start": "Start",
  "delete": "Delete routine {name}",
  "newRecord": "New record",
  "event": "Event"
};

en.ai = {
  "failed": "AI plan generation failed.",
  "unavailable": "The AI coach is unavailable right now.",
  "bad": "The AI coach sent back a plan the app couldn’t read. Try again."
};

en.xp = {
  "reason": {
    "proof": "Not counted: link it on Strava to earn XP.",
    "dup": "Not counted: another recording of this workout already counts.",
    "manual": "Not counted: this Strava activity was typed in by hand, not recorded.",
    "sets": "Not counted: tick at least 3 working sets.",
    "timestamps": "Not counted: some sets were ticked without a time.",
    "tooFast": "Not counted: the sets were ticked too fast to be one session.",
    "tooLong": "Not counted: the sets are spread over more than 4 hours.",
    "short": "Not counted: shorter than 10 minutes.",
    "cap": "Daily gym cap reached: gym XP logged in the app tops out at 150 a day."
  },
  "verified": "Verified by Strava: +10% XP",
  "verifiedShort": "Verified",
  "checkin": "Checked in at your gym",
  "notCounted": "Not counted",
  "savedNot": "Saved. This session didn’t earn XP:",
  "lbBase": "Ranks counts base XP: gear and gels never count here.",
  "baseN": "{n} base",
  "gearN": "{n} gear",
  "gelN": "{n} fuel",
  "coinsN": {
    "one": "+{n} coin",
    "other": "+{n} coins"
  },
  "carbsN": "+{n} g carbs"
};

en.checkin = {
  "title": "Gym check-in",
  "settingsLabel": "Gym check-in",
  "stateOn": "On",
  "stateOff": "Off",
  "what": "When you finish a gym session, Sprint Ville can check whether you’re at the gym you saved, and put a pin on the session when you are.",
  "p1": "Only a yes is kept with the session: never where you were.",
  "p2": "Your gym’s position is saved on this phone only. It isn’t synced or sent anywhere.",
  "p3": "It’s off unless you turn it on, and it doesn’t change your XP.",
  "onSaved": "On. Your gym is saved on this phone.",
  "onNoSpot": "On, but no gym is saved on this phone yet.",
  "saveHere": "Save this place as my gym",
  "turnOff": "Turn off and forget my gym",
  "turnOn": "Turn on and save this place as my gym",
  "notNow": "Not now",
  "saved": "Gym saved. Finishing a session here adds the pin.",
  "noLocation": "Couldn’t get your location. Check the browser’s location permission."
};

en.gear = {
  "title": "GEAR",
  "item": {
    "bike-wheels": {
      "slot": "Wheels",
      "blurb": "Better wheels roll faster for the same watts.",
      "t0": "Stock wheels",
      "t1": "Alloy training wheels",
      "t2": "Carbon wheels",
      "t3": "Deep-section carbon"
    },
    "bike-aerobars": {
      "slot": "Aerobars",
      "blurb": "Get low, cut the wind.",
      "t0": "No aerobars",
      "t1": "Clip-on aerobars",
      "t2": "Carbon clip-ons",
      "t3": "Integrated cockpit"
    },
    "bike-frame": {
      "slot": "Frame",
      "blurb": "Lighter and stiffer, every pedal stroke counts.",
      "t0": "Steel frame",
      "t1": "Alloy frame",
      "t2": "Carbon frame",
      "t3": "Carbon TT frame"
    },
    "bike-power": {
      "slot": "Power",
      "blurb": "Train by watts, not by feel.",
      "t0": "No power meter",
      "t1": "Single-sided power",
      "t2": "Dual-sided power",
      "t3": "Dual power + smart trainer"
    },
    "swim-goggles": {
      "slot": "Goggles",
      "blurb": "See the line, sight the buoy.",
      "t0": "Basic goggles",
      "t1": "Anti-fog goggles",
      "t2": "Mirrored goggles",
      "t3": "Racing goggles"
    },
    "swim-paddles": {
      "slot": "Paddles",
      "blurb": "More water per stroke builds the pull.",
      "t0": "No paddles",
      "t1": "Finger paddles",
      "t2": "Small paddles",
      "t3": "Full paddles"
    },
    "swim-buoy": {
      "slot": "Buoy and fins",
      "blurb": "Isolate the arms, then the legs.",
      "t0": "No pull buoy",
      "t1": "Pull buoy",
      "t2": "Pull buoy and fins",
      "t3": "Pull, fins and snorkel"
    },
    "swim-wetsuit": {
      "slot": "Wetsuit",
      "blurb": "Float higher, swim straighter in open water.",
      "t0": "No wetsuit",
      "t1": "Sleeveless wetsuit",
      "t2": "Full wetsuit",
      "t3": "Race wetsuit"
    },
    "run-shoes": {
      "slot": "Shoes",
      "blurb": "The one piece of kit every runner feels.",
      "t0": "Old trainers",
      "t1": "Daily trainers",
      "t2": "Tempo shoes",
      "t3": "Carbon racers"
    },
    "run-watch": {
      "slot": "Watch",
      "blurb": "Pace, heart rate and splits on your wrist.",
      "t0": "No watch",
      "t1": "GPS watch",
      "t2": "GPS + heart-rate strap",
      "t3": "Multisport watch"
    },
    "run-kit": {
      "slot": "Kit",
      "blurb": "Light kit that doesn’t chafe at kilometre 30.",
      "t0": "Cotton T-shirt",
      "t1": "Technical kit",
      "t2": "Lightweight kit",
      "t3": "Race singlet"
    },
    "run-recovery": {
      "slot": "Recovery",
      "blurb": "Recover faster, run again sooner.",
      "t0": "No recovery kit",
      "t1": "Foam roller",
      "t2": "Massage gun",
      "t3": "Compression boots"
    },
    "gym-belt": {
      "slot": "Belt",
      "blurb": "Brace harder on the heavy sets.",
      "t0": "No belt",
      "t1": "Nylon belt",
      "t2": "Leather belt",
      "t3": "Lever belt"
    },
    "gym-shoes": {
      "slot": "Shoes",
      "blurb": "A stable base under the bar.",
      "t0": "Running trainers",
      "t1": "Flat shoes",
      "t2": "Lifting shoes",
      "t3": "Competition lifters"
    },
    "gym-sleeves": {
      "slot": "Straps and sleeves",
      "blurb": "Grip and joints that last the session.",
      "t0": "No straps",
      "t1": "Lifting straps",
      "t2": "Straps and knee sleeves",
      "t3": "Straps, sleeves and wrist wraps"
    },
    "gym-bar": {
      "slot": "Bar",
      "blurb": "A bar that doesn’t slip, plates that weigh what they say.",
      "t0": "Any bar",
      "t1": "Chalk",
      "t2": "Chalk and a good bar",
      "t3": "Calibrated bar and plates"
    }
  },
  "kit": {
    "moske-navy": "MOSKE navy",
    "moske-sand": "MOSKE sand",
    "moske-crimson": "MOSKE crimson",
    "moske-climber": "MOSKE climber",
    "moske-pro": "MOSKE pro black"
  },
  "signIn": "Sign in to build your kit. Coins come from training that earns XP, and your gear is kept on your account.",
  "offline": "You’re offline. You can look around; buying needs a connection.",
  "disciplines": "Disciplines",
  "disciplineBoost": "Gear boost",
  "ofCap": "of {cap} max",
  "next": "Next",
  "maxed": "Top tier",
  "noBoost": "No boost yet",
  "buyAria": "Buy {name} for {cost} coins, {boost} XP in this discipline",
  "kitsNote": "Colourways for your athlete. They change how you look, not your XP.",
  "wear": "Wear",
  "wearing": "Wearing",
  "honest": "Gear and gels boost your own levels. Ranks counts base XP, the same for everyone.",
  "bought": "Bought.",
  "boughtBoost": "Fitted: {boost} XP in this discipline.",
  "err": {
    "not_signed_in": "Sign in to use GEAR.",
    "unknown_item": "That item isn’t in the workshop.",
    "starter": "You already have the starter kit.",
    "owned": "You already own that.",
    "tier_locked": "Buy the tier below first.",
    "insufficient": "Not enough coins yet.",
    "offline": "You’re offline. Buying needs a connection.",
    "demo": "Demo mode: nothing is bought.",
    "generic": "That didn’t go through. Try again.",
    "fuel_full": "You’re holding the most of that you can.",
    "fuel_none": "You have none of that. Buy some first.",
    "fuel_active": "You already have fuel on.",
    "fuel_limit": "You’ve used your limit of that this week.",
    "unknown_market": "That market isn’t here.",
    "not_owned": "Buy that market first.",
    "market_empty": "Nothing to collect yet.",
    "wallet_full": "Your coin storage is full.",
    "market_max": "That market is already at its top level.",
    "unknown_room": "That room isn’t here.",
    "coming_soon": "That room’s expansion is coming soon.",
    "unknown_size": "That size isn’t on offer.",
    "needs_16": "Expand it to 16 × 16 first."
  },
  "shop": "Gear shop",
  "inventory": "Inventory",
  "openShop": "Open the gear shop",
  "openInventory": "Open your inventory",
  "tab": {
    "gear": "Gear",
    "clothes": "Kit",
    "fuel": "Fuel"
  },
  "res": {
    "aria": "Coins {coins}, carbs {carbs} g, each stores up to {cap}"
  },
  "buyFuelAria": "Buy {name} for {cost} grams of carbs",
  "buyKitAria": "Buy {name} for {cost} coins",
  "use": "Use",
  "fuelWhy": {
    "active": "You already have fuel on",
    "limit": "Used up for this week",
    "none": "None left"
  },
  "fuelOn": "{name}: +{pct}% XP for {h} hours",
  "fuelOnNext": "{name}: +{pct}% XP on your next workout",
  "nextWorkout": "Next workout",
  "fuelWaitingAria": "{name} taken: +{pct}% XP on your next workout",
  "fuelActiveAria": "{name} running: {time} left, +{pct}% XP",
  "clothesNote": "Kit for your athlete, bought with coins. It changes how you look, not your XP.",
  "fuelNote": "Fuel is bought with carbs, one on at a time. A gel boosts your next workout, whenever it comes in; food boosts every session for a few hours.",
  "toShop": "Go to the shop",
  "invNoFuel": "No fuel yet.",
  "invNoClothes": "No clothes yet.",
  "invNoGear": "Only the starter kit so far.",
  "fuel": {
    "gel": {
      "name": "Energy gel",
      "blurb": "The blue one. A quick hit for one hard session."
    },
    "energy-bar": {
      "name": "Energy bar",
      "blurb": "Oats and honey for a long morning."
    },
    "pasta": {
      "name": "Pasta meal",
      "blurb": "Carb-loading for a big training day."
    },
    "gel-caffeine": {
      "name": "Caffeine gel",
      "blurb": "The red one: caffeine and carbs for a sharper effort."
    },
    "gel-race": {
      "name": "Race gel",
      "blurb": "The gold one. Save it for the session that matters."
    },
    "rice-cake": {
      "name": "Rice cake",
      "blurb": "Sticky rice wrapped in foil, the pro’s pocket snack."
    },
    "recovery-shake": {
      "name": "Recovery shake",
      "blurb": "Protein and carbs to come back stronger tomorrow."
    }
  }
};

// feats (js/core/feats.js, docs/FEATS.md)
en.feat = {
  "run-10k": {
    "name": "10 km run",
    "blurb": "Ten kilometres in one go."
  },
  "run-5k-25": {
    "name": "5 km under 25",
    "blurb": "Five kilometres in 25:00 or less."
  },
  "run-5k-22": {
    "name": "5 km under 22",
    "blurb": "Five kilometres in 22:00 or less."
  },
  "run-5k-20": {
    "name": "Sub-20 5 km",
    "blurb": "Five kilometres under 20 minutes. The one everyone chases."
  },
  "run-10k-50": {
    "name": "10 km under 50",
    "blurb": "Ten kilometres in 50:00 or less."
  },
  "run-10k-45": {
    "name": "10 km under 45",
    "blurb": "Ten kilometres in 45:00 or less."
  },
  "run-half": {
    "name": "Half marathon",
    "blurb": "21.1 km in one run."
  },
  "run-30k": {
    "name": "30 km run",
    "blurb": "Thirty kilometres in one run."
  },
  "run-marathon": {
    "name": "Marathon",
    "blurb": "42.2 km in one run."
  },
  "run-month-50": {
    "name": "Running month",
    "blurb": "400 XP from running in a calendar month."
  },
  "run-month-100": {
    "name": "Big running month",
    "blurb": "800 XP from running in a calendar month."
  },
  "bike-50": {
    "name": "50 km ride",
    "blurb": "Fifty kilometres in one ride."
  },
  "bike-100": {
    "name": "Century",
    "blurb": "A hundred kilometres in one ride."
  },
  "bike-160": {
    "name": "Gran fondo",
    "blurb": "160 km in one ride."
  },
  "bike-climb-2000": {
    "name": "2,000 m day",
    "blurb": "Two thousand metres of climbing in one ride."
  },
  "bike-40kph": {
    "name": "40 km/h",
    "blurb": "Twenty kilometres or more at a 40 km/h moving average."
  },
  "bike-hc": {
    "name": "Hors catégorie",
    "blurb": "A whole HC climb in one effort."
  },
  "bike-month-200": {
    "name": "Riding month",
    "blurb": "800 XP from riding in a calendar month."
  },
  "bike-month-500": {
    "name": "Big riding month",
    "blurb": "2,000 XP from riding in a calendar month."
  },
  "swim-1k": {
    "name": "1 km swim",
    "blurb": "A kilometre in one swim."
  },
  "swim-1k-steady": {
    "name": "Steady kilometre",
    "blurb": "A kilometre with barely a rest at the wall."
  },
  "swim-2k": {
    "name": "2 km swim",
    "blurb": "Two kilometres in one swim."
  },
  "swim-1k-145": {
    "name": "1:45 pace",
    "blurb": "A kilometre or more at 1:45 per 100 m."
  },
  "swim-month-10": {
    "name": "Swimming month",
    "blurb": "300 XP from swimming in a calendar month."
  },
  "gym-25": {
    "name": "25 sessions",
    "blurb": "Twenty-five gym sessions that earned XP."
  },
  "gym-100": {
    "name": "100 sessions",
    "blurb": "A hundred gym sessions that earned XP."
  },
  "gym-bench-1": {
    "name": "Bodyweight bench",
    "blurb": "Bench press your bodyweight for 1–5 reps."
  },
  "gym-squat-15": {
    "name": "1.5× squat",
    "blurb": "Back squat one and a half times your bodyweight."
  },
  "gym-dead-2": {
    "name": "Double deadlift",
    "blurb": "Deadlift twice your bodyweight."
  },
  "cross-four-weeks": {
    "name": "Four for four",
    "blurb": "Run, ride, swim and lift every week for four weeks."
  },
  "cross-olympic-day": {
    "name": "Olympic day",
    "blurb": "Swim 1.5 km, ride 40 km and run 10 km on one day."
  },
  "cross-iron-day": {
    "name": "Iron day",
    "blurb": "Swim 3.8 km, ride 180 km and run 42.2 km on one day."
  },
  "cross-race": {
    "name": "Race day",
    "blurb": "A real race, planned and flagged on Strava."
  }
};

en.feat.ui = {
  "title": "Trophies",
  "sports": "Sports",
  "sport": {
    "bike": "Bike",
    "swim": "Swim",
    "run": "Run",
    "gym": "Gym",
    "cross": "Cross"
  },
  "boardAria": "Trophy board: {n} of {total} feats won. Open the trophy case",
  "ofWon": "of {total} won",
  "check": "Check now",
  "signedOut": "Signed out: this is what your sessions would win. Sign in and the server awards them.",
  "honest": "Only sessions recorded on Strava count, never typed in or on a machine (lifts: logged in the app, with the gym check-in). Impossible numbers are ignored quietly.",
  "km": "{n} km",
  "m": "{n} m",
  "kmh": "{n} km/h",
  "rest": "{n}% rest",
  "per100": "{t} /100 m",
  "kg": "{n} kg",
  "sessions": "{n} sessions",
  "weeks": "{n} weeks",
  "reward": "Unlocks: {item}",
  "rewardTrio": "With the other two lifts: {item}",
  "logged": "Logged",
  "strava": "Strava",
  "whole": "whole activity",
  "session": "See the session",
  "nearAria": "Your best {best}, target {target}",
  "best": "Your best: {best} · target {target}",
  "notYet": "No qualifying session yet.",
  "needsTitle": "For the strength feats",
  "bodyweight": "Bodyweight (kg)",
  "saveWeight": "Save",
  "weightLogged": "Last logged {date}. A lift is compared with the heaviest weight you logged in the 30 days before it.",
  "weightWhy": "Log your bodyweight: a lift is compared with the heaviest weight you logged in the 30 days before it.",
  "weightSaved": "Bodyweight saved: {kg} kg",
  "checkinOn": "The gym check-in is on: sessions at your gym carry the pin.",
  "checkinOff": "Strength feats need the gym check-in pin.",
  "checkinTurnOn": "Turn it on",
  "won": "Feat unlocked",
  "itemsTitle": "Earned, not bought",
  "itemsNote": "These can't be bought. Each comes from a feat, in the colours of the season you win it, and that colourway never comes back.",
  "itemHow": "Earn it:",
  "itemWon": "Won, in that season's colours",
  "itemOwned": "Yours",
};
en.featItem = {
  "kit-run-sub20": "Sub-20 run kit",
  "kit-gran-fondo": "Gran fondo cycling kit",
  "kit-iron": "Iron kit",
  "trisuit-limited": "Limited trisuit",
  "singlet-lifting": "Lifting singlet",
  "shirt-finisher": "Finisher shirt",
  "cap-run": "MOSKE run cap",
  "cap-climber": "Climber's cap",
  "cap-training": "MOSKE training cap",
  "frame-olympic": "Olympic frame badge",
  "frame-race": "Race-number frame badge"
};

// challenges (js/core/challenges.js, docs/CHALLENGES.md)
en.ch = {
  "rule": {
    "distance": "Most {sport} kilometres",
    "xp": "Most base XP from {sport}",
    "sessions": "Most days with {sport}",
    "fastest": "Fastest {dist} ({sport})",
    "longest": "Longest {sport} session, counted up to {target}",
    "climb": "Most metres climbed {sport}",
    "segment": "Fastest on the segment {segment}"
  },
  "sportWord": {
    "any": "training",
    "run": "running",
    "bike": "riding",
    "swim": "swimming"
  },
  "dist": {
    "5k": "5 km",
    "10k": "10 km",
    "half": "half marathon",
    "20k": "20 km",
    "40k": "40 km",
    "1k": "1 km",
    "marathon": "marathon",
    "100k": "100 km",
    "400m": "400 m",
    "2k": "2 km"
  },
  "minutes": "{n} min",
  "payWinner": "winner takes all",
  "payPlaces": "top places paid {split}",
  "ruleLine": "{what}, {when}, Strava only · {pay}"
};

// the challenge screens (js/app/challenges-view.js)
en.chx = {
  "title": "Challenges",
  "new": "New challenge",
  "newAria": "Post a challenge",
  "you": "You",
  "athlete": "Athlete",
  "signIn": "Sign in to challenge other athletes.",
  "loading": "Loading…",
  "none": "No challenges yet. Post the first one.",
  "honest": "Coins only, never bought or cashed out. Only sessions recorded on Strava count, never on a planned rest day, never gym.",
  "sec": {
    "invites": "Challenges for you",
    "live": "Open and running",
    "done": "Finished"
  },
  "gone": "This challenge is no longer available.",
  "kind": {
    "best": "Longest workout",
    "points": "Most points",
    "distance": "Most distance",
    "xp": "Most XP",
    "sessions": "Most sessions",
    "fastest": "Fastest effort",
    "longest": "Longest session",
    "climb": "Most climbing",
    "segment": "King of the segment"
  },
  "sport": {
    "tri": "Triathlon",
    "any": "Any (run, ride, swim)",
    "run": "Running",
    "bike": "Cycling",
    "swim": "Swimming"
  },
  "phase": {
    "open": "Open",
    "running": "Running",
    "resolving": "Settling",
    "settled": "Settled",
    "cancelled": "Cancelled"
  },
  "cardAria": "Challenge: {rule}. Open it",
  "stake": "Stake",
  "pot": "Pot",
  "free": "Free, no stake",
  "inN": "{n} of {max} in",
  "youreIn": "You're in",
  "full": "Full",
  "joinFor": "Join · {n} coins",
  "joinFree": "Join",
  "settled": "Settled",
  "wonCoins": "Won {n} coins",
  "toast": {
    "won": "Settled: you finished {place} of {of} and won {n} coins.",
    "placed": "Settled: you finished {place} of {of}. Your stake went to the pot.",
    "noShow": "Settled: no session of yours counted, so your stake went to the pot.",
    "void": "Nobody had a session that counted. Every stake came back.",
    "cancelled": "Cancelled before it started. Your stake came back."
  },
  "trophyBy": "{name} won a trophy in this challenge",
  "noShow": "no session",
  "xp": "{n} XP",
  "days": {
    "one": "{n} day",
    "other": "{n} days"
  },
  "result": "Result",
  "void": "Void: nobody had a session, every stake came back",
  "potLine": "Pot {pot} · track fee {fee} (burned) · prize {prize} · {burned} burned in all",
  "cancelled": "Cancelled by its creator. Every stake came back in full.",
  "cancelledFew": "Cancelled: fewer than two people joined by the start. Every stake came back in full.",
  "standings": "Standings",
  "cut": "ceiling reached",
  "lowerWins": "Lowest wins",
  "higherWins": "Highest wins",
  "endsOn": "ends {date}",
  "settlesOn": "settles {date} (late Strava syncs still count)",
  "when": "When",
  "who": {
    "room": "Anyone in General",
    "direct": "Friends I choose"
  },
  "whoIn": "Who's in",
  "howItWorks": "How it works",
  "term": {
    "strava": "Only sessions recorded on Strava count: never typed in by hand, never on a planned rest day, never gym.",
    "noShow": "No qualifying session in the window means you lose your stake to the pot.",
    "ties": "Ties share the places they cover. Paid places nobody reaches fold into the others.",
    "fee": "{fee}% of the pot is the track fee and disappears.",
    "cap": "Winnings count as earnings: past a full store of 10,000 coins they're lost.",
    "refuse": "You can decline any challenge, or leave before it starts and get your stake back. It costs nothing."
  },
  "cancel": "Cancel the challenge",
  "cancelConfirm": "Cancel this challenge? Every stake goes back in full.",
  "cancelledToast": "Challenge cancelled. Every stake went back.",
  "leave": "Leave",
  "leaveRefund": "Leave and get my stake back",
  "decline": "Decline",
  "left": "Done. Nothing was lost.",
  "joinTitle": "Join this challenge",
  "sure": "I stake {n} coins and I've read how it works",
  "notNow": "Not now",
  "stakeN": "Stake {n} coins",
  "joined": "You're in. Good luck.",
  "suggestions": "Suggestions",
  "custom": "Or make your own",
  "tpl": {
    "weekend-long": "Weekend long ride",
    "fast-5k": "Fastest 5 km",
    "km-week": "Kilometre week",
    "consistent": "Most consistent",
    "xp-sprint": "XP sprint",
    "climb-month": "Climb of the month",
    "segment-king": "King of the segment"
  },
  "f": {
    "kind": "Challenge",
    "sport": "Sport",
    "dist": "Distance",
    "target": "Counts up to (minutes, max {max})",
    "segment": "Strava segment link",
    "segmentName": "Segment name (optional)",
    "segmentPh": "strava.com/segments/123456…",
    "start": "Starts",
    "days": "Days (1–28)",
    "stake": "Stake in coins (0–{max})",
    "payout": "Payout",
    "who": "Who can join",
    "friends": "Invite up to {n} friends"
  },
  "payout": {
    "winner": "Winner takes all",
    "top2": "1st 65% · 2nd 35%",
    "top3": "1st 50% · 2nd 30% · 3rd 20%"
  },
  "noFriends": "Add friends first (Ranks or Chat).",
  "stakeNote": "Everyone who joins stakes {n} coins. {fee}% of the pot is burned as the track fee.",
  "post": "Post the challenge",
  "postStake": "Post and stake {n} coins",
  "posted": "Challenge posted in General",
  "sent": "Challenge sent",
  "directSetting": "Let friends challenge me directly",
  "directSettingNote": "Off: nobody can send you a challenge. You can still join the ones in General.",
  "err": {
    "ranked_active": "You're already in 3 ranked duels. Finish one first.",
    "ranked_pair": "You two met in the last 7 days. Find someone else.",
    "ranked_stake": "That's more coins than your board allows.",
    "ranked_week": "You've reached this week's ranked coin limit.",
    "ranked_board": "That duel is on another rank's board.",
    "not_signed_in": "Sign in first.",
    "offline": "You're offline. Challenges need a connection.",
    "generic": "Something went wrong. Try again.",
    "kind": "Pick a kind of challenge.",
    "sport": "That sport can't do this kind of challenge (and gym is never in one).",
    "window": "A challenge lasts 1 to 28 days.",
    "start": "It must start tomorrow or later, at most 14 days ahead.",
    "stake": "The stake is 0 to 150 coins.",
    "payout": "Pick a payout.",
    "dist": "Pick a distance.",
    "target": "Set a target the sport allows.",
    "segment": "Paste a Strava segment link.",
    "invitees": "Invite 1 to 4 friends.",
    "no_direct": "One of them doesn't take direct challenges.",
    "open_max": "You already have 2 challenges open.",
    "room_day": "You've posted 3 challenges today. Try tomorrow.",
    "room_full": "General already has 6 open challenges.",
    "full": "This challenge is full.",
    "closed": "It has started: joining is closed.",
    "joined": "You're already in.",
    "not_invited": "This challenge is for invited friends.",
    "not_found": "This challenge is no longer available.",
    "creator": "You made it: cancel it instead.",
    "not_yours": "Only its creator can cancel it.",
    "age": "Staking opens 14 days after you sign up.",
    "verified": "Staking needs 6 Strava sessions in the last 30 days.",
    "balance": "You don't have enough coins.",
    "share": "That's more than half your coins.",
    "week": "That would take you past 300 coins staked this week.",
    "pair": "You've already staked against one of them this week (or three times this month)."
  }
};

// ---- the long loop: workshop, base, props (docs/LOOP.md) ----
en.gear.tab["base"] = "Base";
en.gear.err["in_workshop"] = "That’s already in the workshop.";
en.gear.err["has_next"] = "Take the tier above it out of the queue first.";
en.gear.err["no_job"] = "That job isn’t in your workshop.";
en.gear.err["job_done"] = "That job has already finished.";
en.gear.err["not_fitting"] = "A gel only finishes the job being fitted now.";
en.loop = {
  "ws": {
    "title": "Workshop",
    "bays": {
      "one": "{n} bay",
      "other": "{n} bays"
    },
    "bay": "Bay {n}",
    "free": "Free. Whatever you buy next starts here at once.",
    "leftWord": "left",
    "skip": "Finish with a gel",
    "cancel": "Cancel",
    "remove": "Remove",
    "removeAria": "Remove {name} from the queue",
    "needGel": "A gel finishes the job now. You have none in your bag.",
    "queue": "Waiting for a bay",
    "startsAt": "Starts at {time} · bay {bay}",
    "fittedAt": "Fitted at {time}",
    "rules": "Removing a job that hasn’t started is free. Cancelling mid-fit gives everything back the first time, then {pct}%.",
    "fitsIn": "Fits in {time}",
    "h": "{h} h",
    "min": "{m} min",
    "hMin": "{h} h {m} min",
    "startedToast": "In the bay now. Ready at {time}.",
    "queuedToast": "Queued: starts at {start}, ready at {time}.",
    "cancelFull": "Stop fitting it? You get all {n} coins back.",
    "cancelPart": "Stop fitting it? You get {n} of the {cost} coins back.",
    "cancelled": "Out of the workshop. {n} coins back.",
    "fitted": "Fitted",
    "fittedToast": "Ready in the workshop",
    "readyN": {
      "one": "{n} thing is ready",
      "other": "{n} things are ready"
    }
  },
  "quad": {
    "bike": "Velodrome",
    "run": "Track",
    "swim": "Pool",
    "gym": "Gym hall",
    "lv": "LV {n}",
    "aria": "{name}, level {n}. Open what you can build here",
    "toNext": {
      "one": "{n} build point to level {lv}",
      "other": "{n} build points to level {lv}"
    },
    "top": "Fully built",
    "note": "This level grows with what you build here, not with XP. A quiet month costs it nothing."
  },
  "prop": {
    "built": "Built",
    "points": {
      "one": "+{n} build point",
      "other": "+{n} build points"
    },
    "buyAria": "Build {name} for {cost} coins",
    "glows": "Lights up at dusk"
  }
};
en.prop = {
  "bike-rack": {
    "name": "Bike rack",
    "blurb": "Somewhere for the bikes that isn’t the floor."
  },
  "bike-stand": {
    "name": "Workstand",
    "blurb": "Clamps the frame so the mechanic stops kneeling."
  },
  "bike-tent": {
    "name": "Team tent",
    "blurb": "Shade, a folding chair and the race-day feel."
  },
  "bike-lights": {
    "name": "Floodlights",
    "blurb": "The yard stays open after dark."
  },
  "run-water": {
    "name": "Water station",
    "blurb": "Cups on a table, the way a race does it."
  },
  "run-gate": {
    "name": "Timing gate",
    "blurb": "Every lap through it gets a time."
  },
  "run-stand": {
    "name": "Spectator stand",
    "blurb": "Three rows of seats and somebody always on them."
  },
  "run-lights": {
    "name": "Track lights",
    "blurb": "Evening intervals, lit."
  },
  "swim-reel": {
    "name": "Lane-rope reel",
    "blurb": "Lane ropes out for the serious sets."
  },
  "swim-clock": {
    "name": "Pace clock",
    "blurb": "The big sweep hand every club pool has."
  },
  "swim-stand": {
    "name": "Poolside stand",
    "blurb": "Seats for the gala you’ll host one day."
  },
  "gym-chalk": {
    "name": "Chalk bowl",
    "blurb": "Grip for the heavy days."
  },
  "gym-sound": {
    "name": "Sound system",
    "blurb": "Your playlist, loud enough."
  }
};

// ---- the long loop, phases 3 and 4: home base, collections, blueprints, prestige (docs/LOOP.md) ----
en.gear.err["fragments_short"] = "Not enough fragments for that one yet.";
en.gear.err["prestige_level"] = "That discipline isn’t at the level for a star yet.";
en.gear.err["prestige_max"] = "That discipline already has every star.";
en.loop.base = {
  "title": "Your base",
  "islandAria": "Your four quadrants",
  "quadAria": "{sport}: {quad} level {q}, sport level {n}, {won} of {total} feats. Go in",
  "buildingAria": "Building {name}",
  "lvl": "LVL {n}",
  "hint": "Tap a quadrant to go in.",
  "back": "Back to your base",
  "next": "What’s next",
  "building": "In the workshop",
  "workshopFree": "Nothing building. The workshop is free.",
  "more": {
    "one": "+{n} more",
    "other": "+{n} more"
  },
  "afford": "Coins",
  "canBuy": {
    "one": "{n} thing you can build now",
    "other": "{n} things you can build now"
  },
  "short": "{name}: {n} coins to go",
  "feat": "Closest feat"
};
en.loop.col = {
  "title": "Collections",
  "note": "Every slot of a discipline at a tier completes that set: a one-off coin bonus and a plaque on its board.",
  "bronze": "Bronze set",
  "silver": "Silver set",
  "gold": "Gold set",
  "aria": "{set}: {n} of {of} pieces",
  "bonus": "Bonus when complete: {n} coins",
  "paid": "{n} coins paid · {date}",
  "boardAria": {
    "one": "{n} set plaque",
    "other": "{n} set plaques"
  }
};
en.loop.bp = {
  "title": "Blueprints",
  "note": "Every mission you complete is {n} fragment. Choose a rare piece to work towards; when you have enough, build it. Nothing is random.",
  "have": "Fragments: {n}",
  "price": {
    "one": "{n} fragment",
    "other": "{n} fragments"
  },
  "aim": "Work towards this",
  "aiming": "your target",
  "progress": "{n} of {of} fragments",
  "left": "{n} to go",
  "ready": "Ready to build",
  "pickOne": "Choose a rare piece to work towards",
  "build": "Build",
  "builtToast": "Built from its blueprint. It’s in your scene now."
};
en.loop.prestige = {
  "title": "Prestige",
  "starsAria": {
    "one": "{n} prestige star",
    "other": "{n} prestige stars"
  },
  "what": "Optional. Reset {sport} to level 1 for a star on its board and +{pct}% on every {sport} session from then on. You can do it at level {lv}.",
  "keeps": "Your scenery, gear, props, feats, coins and Ranks stay exactly as they are. Nothing changes if you never do it.",
  "button": "Reset {sport} for a star",
  "confirm": "Reset {sport} to level 1? You keep your scenery, gear, feats and Ranks, and gain a star and +{pct}% on {sport} sessions from now on. This can’t be undone.",
  "done": "{sport}: a new star on the board.",
  "next": "Your next star is possible at level {lv}. You’re level {n}.",
  "max": "Every star taken."
};
en.prop["bike-podium"] = { "name": "Gold podium", "blurb": "Three steps, the top one gold. Built from its blueprint." };
en.prop["run-statue"] = { "name": "Runner statue", "blurb": "A gold runner mid-stride by the track. Built from its blueprint." };
en.prop["swim-blocks"] = { "name": "Gold starting block", "blurb": "The block the finals start from. Built from its blueprint." };
en.prop["gym-cabinet"] = { "name": "Trophy cabinet", "blurb": "Glass doors, gold handles, room for more. Built from its blueprint." };

// ---- the unified compound (docs/COMPOUND.md) ----
en.cp = {
  "lvl": "Level {n}",
  "coinsAria": "{n} coins",
  "carbsAria": "{n} g of carbs",
  "roomsAria": "Rooms",
  "nav": { "bike": "Cycling", "pool": "Swim", "run": "Run", "gym": "Gym", "locker": "Locker Room & Recovery" },
  "room": { "gym": "Gym", "pool": "Pool", "bike": "Bike room", "run": "Run room", "locker": "Locker room", "club": "Club room" },
  "item": { "coffee-machine": "Coffee machine", "gel-stand": "Gel stand", "coffee-shop": "Coffee shop", "smart-bike": "Your bike", "smart-trainer": "Smart trainer", "treadmill": "Treadmill", "road-bike-stand": "Bike on a stand", "trophy-gold-mountain": "Gold mountain trophy" },
  "rotate": "Turn it to face the other way",
  "roledesc": "base editor",
  "vpAria": "Your base. Drag to look around, pinch or use the buttons to zoom. Tap an item to pick it up.",
  "roomAlt": "{room}, level {n}",
  "roomAria": "{room}, level {n}, build level {q}. Open its levels",
  "lockerAria": "Locker room, level {n}. Open your inventory",
  "itemAria": "{name} in the {room}. Tap to pick it up",
  "itemSelAria": "{name}, picked up. Drag it, use the arrows, or the arrow keys; Escape to put it down",
  "selHint": "{name}: drag it, or tap an arrow",
  "placed": "{name} moved to the {room}",
  "why": {
    "bounds": "It can’t go through a wall.",
    "blocked": "Not there: nothing can stand on that spot.",
    "occupied": "Something’s already standing there."
  },
  "nudge": { "+u": "Move one tile right", "-u": "Move one tile left", "+v": "Move one tile forward", "-v": "Move one tile back" },
  "needOne": "Keep at least one room."
};

// ---- weekly missions, seasons and the stall (docs/LOOP.md §5) ----
en.gear.tab["stall"] = "Stall";
en.gear.err["stall_gone"] = "That’s no longer on the stall: it changed at midnight (UTC).";
en.gear.err["stall_only"] = "That one is only sold at the daily stall.";
en.gear.err["mission_week"] = "That week’s missions can’t be paid any more.";
en.gear.err["mission_unknown"] = "That mission isn’t on this week’s board.";
en.gear.err["mission_not_done"] = "That mission isn’t finished yet.";
Object.assign(en.cp.item, {
  "mission-board-bike": "Mission board", "mission-board-pool": "Mission board", "mission-board-run": "Mission board",
  "mission-board-gym": "Mission board", "mission-board-locker": "Mission board",
  "decor-plant": "Monstera plant", "decor-cooler": "Water cooler", "decor-bench": "Locker bench", "decor-roller": "Foam roller rack",
  "decor-punchbag": "Punch bag", "decor-shelf": "Trophy shelf", "decor-towels": "Towel rack", "decor-rug": "Bolt rug"
});
en.mission = {
  "w-sessions-3": { "name": "Three sessions", "blurb": "Finish {n} verified sessions this week." },
  "w-hours-4": { "name": "Four hours", "blurb": "Train for 4 hours this week, verified sessions only." },
  "w-km-40": { "name": "Forty kilometres", "blurb": "Cover {n} km this week, running, riding or swimming." },
  "w-two-sports": { "name": "Two sports", "blurb": "Train in {n} different sports this week." },
  "w-long-90": { "name": "One long one", "blurb": "Finish one session of 90 minutes or more." },
  "w-days-3": { "name": "Three days", "blurb": "Train on {n} different days this week." },
  "w-rest-2": { "name": "Two days off", "blurb": "Take {n} full rest days this week. A day counts once it’s over." },
  "w-rest-1": { "name": "A day off", "blurb": "Take a full rest day this week. It counts once it’s over." },
  "w-recovery": { "name": "Easy session", "blurb": "One relaxed session of 20 to 40 minutes. Recovery counts." },
  "ui": {
    "title": "Mission board",
    "open": "Mission board",
    "thisWeek": "This week",
    "nextWeek": "Next week’s board",
    "daysLeft": { "one": "last day", "other": "{n} days left" },
    "training": "Training",
    "rest": "Rest and recovery",
    "restSame": "Rest and recovery missions pay exactly what training missions pay.",
    "count": "{n} of {of}",
    "hours": "{n} h of {of} h",
    "km": "{n} of {of} km",
    "rewardAria": "Pays {coins} coins",
    "paid": "Paid",
    "paying": "Done",
    "paidToast": { "one": "Weekly mission paid", "other": "{n} weekly missions paid" },
    "doneOf": "{n} of {of} missions done"
  }
};
en.season = {
  "label": "Season · {year}",
  "name": { "almendro": "Almond Blossom", "alisio": "Trade Winds", "calima": "Calima", "mar-de-nubes": "Sea of Clouds" },
  "daysLeft": { "one": "Last day of the season", "other": "{n} days left in the season" },
  "stat": { "xp": "XP", "sessions": "sessions", "hours": "hours", "km": "km", "missions": "missions", "feats": "feats", "coins": "coins" },
  "kit": "{name} kit",
  "kitOwned": "Yours for good. Wear it from the Kit tab.",
  "kitHow": "Finish {n} weekly missions this season to win it.",
  "kitHowNow": "{n} weekly missions this season",
  "kitHowLater": "Comes round with its season",
  "kitProgress": "{n} of {of} missions",
  "kitBlurb": "A season colourway. Never sold: won with weekly missions in its season.",
  "kitsTitle": "Season colourways",
  "kitsNote": "Each season has its own colourway, won with {n} weekly missions inside that season. Once won it’s yours, even after the season ends.",
  "keep": "When the season ends you can’t earn its kit any more, but nothing you earned goes away.",
  "lastRecap": "Last season’s recap",
  "recapTitle": "Season recap",
  "recapKeep": "Everything here stays yours."
};
en.stall = {
  "today": "Today’s stall",
  "turns": "next in {time}",
  "soon": "The stall opens soon.",
  "owned": "Yours. It stands in the {room}.",
  "buyAria": "Buy {name} for {cost} coins",
  "size": "Takes {w} × {h} floor tiles",
  "fair": "One item a day, the same for everyone, coins only. The list goes round in order, so you can see what’s coming.",
  "next": "Coming up",
  "boughtToast": "It’s standing in your rooms. Tap it to move it.",
  "blurb": {
    "decor-plant": "A big leafy monstera in a navy pot. Every locker room needs one.",
    "decor-cooler": "Cold water by the track, cups stacked.",
    "decor-bench": "A long wooden bench for lacing up.",
    "decor-roller": "Three foam rollers and a mat, for the sore bits.",
    "decor-punchbag": "A heavy bag on a stand, gloves on the base.",
    "decor-shelf": "Room for three cups and a medal.",
    "decor-towels": "Striped pool towels and a spare pair of goggles.",
    "decor-rug": "A flat navy rug with a gold bolt. Things can stand on the floor around it."
  }
};

// ---- clubs (docs/LOOP.md §6) ----
en.club = {
  "tab": "Club",
  "roomStart": "This is the start of your club’s room. Only members can read it.",
  "title": "Clubs",
  "pitch": "A club is a small team, up to {n} people, with its own room and chat. Everyone’s Ranked trophies add up to the club’s, and clubs are ranked against each other. Nobody sees anyone else’s days, and leaving costs nothing.",
  "signIn": "Sign in to start or join a club.",
  "loading": "Loading your club…",
  "invites": "Invites",
  "invitedBy": "Invited by {name} · {n} in the club",
  "join": "Join",
  "declineAria": "Decline the invite to {name}",
  "start": "Start a club",
  "name": "Name",
  "namePh": "Los Alisios",
  "crestPick": "Crest",
  "crest": { "wave": "Wave", "bolt": "Lightning bolt", "peak": "Mountain peak", "sun": "Sun", "wheel": "Wheel", "bird": "Bird" },
  "create": "Start the club",
  "created": "Your club is up. Invite people from its board.",
  "find": "Find a club",
  "findPh": "Search by name",
  "membersN": "{n} of {max} members",
  "inviteOnly": "Clubs are invite only: ask someone in it to invite {me}.",
  "yourUsername": "your username",
  "noneFound": "No club by that name yet. You could start it.",
  "joined": "You’re in. Say hello in the club room.",
  "board": "Board",
  "boardAria": "Open the board of {name}",
  "week": "This week, together",
  "hoursOf": "{n} of {of} h",
  "weekAria": "{n} of {of} hours this week",
  "weekDone": "Target reached",
  "targetLabel": "Weekly target (hours, whole club)",
  "targetSave": "Set",
  "targetSet": "Target set for this week.",
  "targetNote": "Anyone in the club can set it. Without one it’s {n} h per member. Only verified sessions count.",
  "relay": "Relay",
  "relaysDone": { "one": "{n} route finished", "other": "{n} routes finished" },
  "route": { "gc-cumbre": "Over the summit", "gc-vuelta": "Round the island", "gc-grande": "The grand tour" },
  "kmOf": "{n} of {of} km",
  "relayAria": "{n} of {of} km covered",
  "mapAlt": "Map of Gran Canaria with the club’s relay route",
  "nextRoute": "Start the next route: {name}",
  "relayNote": "The XP anyone earns running, riding or swimming moves the club along. No stakes, no deadline.",
  "members": "Who’s in",
  "owner": "started it",
  "privacy": "The club sees its totals and your name, never your days.",
  "inviteLabel": "Invite by username",
  "invite": "Invite",
  "invited": "Invite sent to {name}.",
  "full": "The club is full ({n}).",
  "leave": "Leave the club",
  "leaveConfirm": "Leave the club? It costs nothing, and nobody is told.",
  "left": "You’ve left the club.",
  "see": "See",
  "notifInvite": "{name} invited you to {club}",
  "err": {
    "not_signed_in": "Sign in first.",
    "already_in": "You’re already in a club. Leave it first.",
    "name_short": "That name is too short.",
    "name_long": "That name is too long.",
    "name_chars": "Letters, numbers, spaces and . ' & - only.",
    "crest": "Pick a crest.",
    "name_taken": "There’s already a club with that name.",
    "not_member": "You’re not in a club.",
    "no_user": "Nobody has that username.",
    "already_member": "They’re already in the club.",
    "full": "The club is full ({n}).",
    "no_invite": "That invite isn’t open any more.",
    "target": "Pick a target between 1 and 200 hours.",
    "relay_running": "The route isn’t finished yet.",
    "generic": "Something went wrong. Try again."
  }
};

// ---- the redesigned shop (docs/SHOP.md) ----
en.shop = {
  "startsAt": "starts {time}",
  "tier": "Tier",
  "points": "Build points",
  "fragments": "Fragments",
  "locked": "LOCKED",
  "size": "Size",
  "max": "MAX CAPACITY",
  "maxShort": "MAX",
  "owned": "Owned",
  "building": "In the workshop",
  "shortCarbs": "Not enough carbs yet",
  "shortCoins": "Not enough coins yet",
  "useWhy": {
    "active": "Fuel on",
    "limit": "Week's limit",
    "none": "None left"
  },
  "infoAria": "About {name}",
  "useAria": "Use {name} now",
  "storage": "Storage",
  "coins": "Coins",
  "carbs": "Carbs",
  "walletCoins": "You have {n} coins of {cap}",
  "walletCarbs": "You have {n} g of carbs of {cap}",
  "fuelNote": "Buy it here; take it from your inventory when you want the boost.",
  "fact": {
    "now": "Now",
    "next": "Next",
    "fit": "Fitting time",
    "light": "Light",
    "where": "Where",
    "how": "How to get it",
    "boost": "Boost",
    "when": "Works on",
    "nextWorkout": "your next workout",
    "forHours": "every session for {h} h",
    "limit": "Limit",
    "perWeek": { "one": "{n} a week", "other": "{n} a week" },
    "price": "Price"
  }
};

en.chest = {
  "tier": {
    "common": "Common",
    "uncommon": "Uncommon",
    "rare": "Rare",
    "epic": "Epic",
    "legendary": "Legendary",
    "mythic": "Mythic"
  },
  "box": {
    "common": "Kit bag",
    "uncommon": "Cool box",
    "rare": "Trail pack",
    "epic": "Epic crate",
    "legendary": "Gold chest",
    "mythic": "Carbon vault"
  },
  "diff": {
    "easy": "Easy session",
    "moderate": "Steady session",
    "hard": "Hard session",
    "brutal": "Brutal session"
  },
  "gift": "A gift",
  "preview": "Preview",
  "open": "OPEN",
  "skip": "Skip",
  "collect": "Collect",
  "next": "Next chest ({n} left)",
  "coins": "Coins",
  "carbs": "Carbs",
  "bonus": "Bonus",
  "bonusOnly": "chest bonus",
  "fromSession": "{n} from your session",
  "hint": {
    "open": "Tap to open",
    "collect": "Tap for your rewards",
    "more": "Tap for more"
  },
  "banner": {
    "title": "Workout recorded!",
    "one": "You unlocked a {box}!",
    "many": "You unlocked {n} reward chests!"
  },
  "home": {
    "eyebrow": "Rewards ready",
    "title": "Your last session rewards are ready",
    "more": "{n} chests waiting · newest: {box}",
    "aria": "Open your rewards: {n} waiting"
  },
  "admin": {
    "title": "Admin · reward chests",
    "note": "Play opens a chest and pays nothing. Gift makes a real chest for you (it pays when you open it). Simulate shows the banner a finished workout would.",
    "preview": "Play",
    "gift": "Gift",
    "previewAria": "Play a {tier} chest (pays nothing)",
    "giftAria": "Gift yourself a real {tier} chest",
    "simulate": "Simulate a finished workout",
    "gifted": "A {tier} chest is waiting for you"
  }
};

en.cp.r3d = { "aria": "Turn the runner", "left": "Turn left", "right": "Turn right" };

en.city = {"sign": {"title": "DELIVERY", "aria": "Deliveries on their way"}, "delivery": {"title": "Deliveries", "tag": "On its way", "arrives": "Arrives at {time}", "none": "Nothing on its way. What you buy in the shop is delivered here."}};

en.city.parcel = {"title": "Delivery", "from": "Your parcel has arrived", "hint": "Tap to open", "inside": "Inside", "collect": "Collect", "next": "Next parcel ({n} more)", "aria": {"one": "A parcel at the door. Tap to open it.", "other": "{n} parcels at the door. Tap to open them."}};

en.city.market = {"upgrade": "Upgrade", "upgraded": "Market upgraded to level {n}.", "nextLevel": "Level {n}: {rate} per hour, holds {cap}", "name": "Market", "title": "Market (Level {n})", "level": "Level {n}", "aria": "Market {n}", "collectAria": "Collect {n} coins", "collect": "Collect", "buy": "Buy", "info": "Info", "bought": "Market bought. It makes coins from now on.", "close": "Close", "forSale": "For sale", "rate": "Production rate", "perHour": "{n} per hour", "capacity": "Capacity", "fullIn": "Full in", "full": "Full: collect it", "price": "Price", "about": "Your market makes coins on its own. Collect them before it fills up: a full market stops making more.", "aboutBuy": "Buy this market for {cost} coins and it makes coins for you on its own, even on rest days.", "maxLevel": "Max level", "hm": "{h} h {m} min", "m": "{m} min"};
en.island = {"name": {"club": "Club base", "pool": "Pool", "market": "Market", "mall": "MOSKE Mall", "stadium": "Ranked", "fort": "Siege & Club Wars"}, "ruined": "{name}: in ruins", "rebuild": "Rebuild", "takes": "The mechanic takes {h} hours", "soon": "Coming soon", "started": "The mechanic is on it. Ready in {h} hours.", "building": "{name}: the mechanic needs {left} more.", "buildingAria": "{name}: {left} left", "stall": "Stall", "move": "Move", "placeHint": "Tap a spot for your stall", "cancel": "Cancel", "bought": "Stall placed.", "moved": "Stall moved.", "spotAria": "Spot {n}"};
en.gear.err["unknown_piece"] = "That building isn't on the island.";
en.gear.err["unknown_spot"] = "That spot isn't on the market.";
en.gear.err["not_built"] = "Rebuild the market first.";

en.cp.expand = {"aria": "Expand your rooms", "title": "Expand your rooms", "about": "Take a room from 8 × 8 to 16 × 16, then to 32 × 32: at the last step it fills its whole floor, right up to the railing. Every step holds four times as much.", "size": "{from} × {from} → {to} × {to}", "sizeDone": "32 × 32", "buy": "Expand", "owned": "Expanded", "soon": "Coming soon", "done": "{room} expanded to {size} × {size}."};

// ---- base items, the stash and the trophy cabinet (docs/ITEMS-3D.md) ----
Object.assign(en.cp.item, {"lockers-t1": "Lockers", "lockers-t2": "Lockers T2", "drinks-fridge": "Drinks fridge", "massage-table": "Massage table", "ice-bath": "Ice bath", "trophy-cabinet-t1": "Trophy cabinet", "trophy-cabinet-t2": "Trophy cabinet T2", "dumbbell-rack": "Dumbbell rack", "kettlebell-set": "Kettlebell set", "punching-bag": "Punching bag", "rowing-machine": "Rowing machine", "race-podium": "Race podium", "shoe-rack": "Shoe rack", "bike-workstand": "Bike workstand", "start-block": "Starting block", "treadmill-t1": "Treadmill T1", "treadmill-t2": "Treadmill T2", "treadmill-t3": "Treadmill T3", "treadmill-t4": "Treadmill T4", "coffee-machine-t1": "Coffee machine T1", "coffee-machine-t2": "Coffee machine T2", "coffee-machine-t3": "Coffee machine T3"});
Object.assign(en.cp.item, {"room-pantry": "Pantry", "room-smoothie-bar": "Smoothie bar", "clan-bar-counter-long": "Long bar counter", "clan-bar-counter-corner": "Corner bar counter", "clan-back-bar-shelves": "Back bar shelves", "clan-beer-tap": "Beer tap", "clan-espresso-machine-vintage": "Vintage espresso machine", "clan-decanters": "Decanter set", "clan-brass-till": "Brass cash register", "clan-champagne-bucket": "Champagne bucket", "clan-cake-stand": "Cake stand", "clan-cocktail-station": "Cocktail station", "clan-coffee-cart": "Coffee cart", "clan-chesterfield-sofa": "Chesterfield sofa", "clan-chesterfield-armchair": "Chesterfield armchair", "clan-wingback-chair": "Wingback chair", "clan-corner-sofa": "Corner sofa", "clan-ottoman": "Leather ottoman", "clan-bar-stool": "Bar stool", "clan-leather-bench": "Leather bench", "clan-coffee-table": "Low coffee table", "clan-side-table": "Round side table", "clan-high-table": "High bar table", "clan-card-table": "Card table", "clan-chess-table": "Chess table", "clan-pool-table": "Pool table", "clan-cue-rack": "Cue rack", "clan-darts-board": "Darts board", "clan-arcade-cabinet": "Retro arcade cabinet", "clan-pinball-machine": "Pinball machine", "clan-table-football": "Table football", "clan-shuffleboard": "Shuffleboard table", "clan-jukebox": "Jukebox", "clan-fireplace": "Fireplace", "clan-grandfather-clock": "Grandfather clock", "clan-globe-bar": "Globe drinks cabinet", "clan-bookcase": "Bookcase", "clan-upright-piano": "Upright piano", "clan-gramophone": "Gramophone", "clan-phone-box": "Red phone box", "clan-floor-lamp": "Brass floor lamp", "clan-trophy-cabinet": "Club trophy cabinet", "clan-penny-farthing": "Penny-farthing", "clan-potted-palm": "Potted palm", "clan-persian-rug": "Persian rug", "clan-tartan-rug": "Tartan rug"});
en.cp.menu = {"rotate": "Rotate", "stash": "Stash", "stashAria": "Put it away in your stash", "display": "Display"};
en.cp.size = {"btn": "Size", "title": "Change its size", "w": "Width", "h": "Depth", "reset": "Default", "copy": "Copy all sizes", "copied": "Sizes copied", "copyFail": "Couldn't copy the sizes"};
en.cp.stashed = "{name} is in your stash";
en.cp.display = {"title": "Trophy cabinet", "about": "Pick the {n} trophies people see when they visit your base.", "shelfAria": "{n} of {slots} trophies on show", "yours": "Your trophies", "none": "Win a trophy first: it will wait for you here.", "full": "The cabinet is full: it holds {n}. Take one off first.", "remove": "Take {name} off the shelf"};
Object.assign(en.cp.expand, {"tapeOn": "Admin: preview the taped 8 × 8", "tapeOff": "Admin: stop the tape preview"});
en.gear.tab["stash"] = "Stash";
Object.assign(en.gear, {"place": "Place", "placeAria": "Place {name} in this room", "invNoStash": "Nothing stashed. Tap an item in your base and press Stash.", "noRoomForIt": "No room for it here. Try another room, or stash something.", "clubInventory": "Club items", "invNoClubStash": "All your club items are out in the club room. Tap one and press Stash to put it back here."});

en.wardrobe = {
  "title": "Wardrobe",
  "loading": "Getting your athlete ready…",
  "loadFailed": "Couldn't load your athlete. Check your connection and open the wardrobe again.",
  "noGl": "This device can't show 3D, but you can still pick your look.",
  "fit": {
    "open": "Fit accessories",
    "title": "Fit accessories",
    "item": "Piece",
    "hair": "Hair with it",
    "move": "Move",
    "view": {
      "front": "Front",
      "three": "¾",
      "side": "Side",
      "back": "Back"
    },
    "key": {
      "y": "Up",
      "z": "Forward",
      "x": "Right",
      "s": "Size",
      "rx": "Tilt",
      "ry": "Turn",
      "rz": "Lean"
    },
    "less": "Less",
    "more": "More",
    "reset": "Reset this piece",
    "copy": "Copy all fits",
    "copied": "Fits copied: paste them to Claude",
    "copyFail": "Couldn't copy: select the text below",
    "note": "Fits are kept on this phone and show in the game here at once. Copy them and paste them to Claude to make them the same for everyone."
  },
  "dragHint": "Drag to turn", "tryNote": "How it looks on you. Buy it to keep it.", "tryClose": "Close",
  "tab": {
    "look": "Look",
    "outfits": "Outfits",
    "gear": "Extras"
  },
  "class": "Class",
  "classNote": "Your class sets your stats. Some outfits are made for one class only.",
  "body": "Body",
  "skin": "Skin",
  "eyes": "Eyes",
  "cls": {
    "endurance": "Endurance",
    "hybrid": "Hybrid"
  },
  "bodies": {
    "male": "Male",
    "female": "Female"
  },
  "skins": {
    "fair": "Fair",
    "light": "Light",
    "warm": "Warm",
    "medium": "Medium",
    "tan": "Tan",
    "brown": "Brown",
    "deep": "Deep",
    "ebony": "Ebony"
  },
  "hairColours": {
    "black": "Black",
    "dark": "Dark brown",
    "brown": "Brown",
    "auburn": "Auburn",
    "blonde": "Blonde",
    "platinum": "Platinum"
  },
  "eyeColours": {
    "brown": "Brown",
    "hazel": "Hazel",
    "amber": "Amber",
    "green": "Green",
    "blue": "Blue",
    "grey": "Grey"
  },
  "outfitsNote": "Your outfits come first. Locked ones show how to get them.",
  "kind": {
    "starter": "Starter",
    "shop": "Shop",
    "blueprint": "Blueprint",
    "earned": "Earned"
  },
  "how": {
    "starter": "Everyone has it",
    "shop": "Buy it in the shop",
    "blueprint": "Collect the top and bottom",
    "earned": "Win it in challenges and events"
  },
  "state": {
    "wearing": "Wearing",
    "soon": "Coming soon for this body",
    "class": "{cls} only"
  },
  "none": "None",
  "buff": "Buff",
  "slot": {
    "hair": "Hair",
    "helmet": "Helmets",
    "shoes": "Shoes",
    "hat": "Hats",
    "glasses": "Glasses",
    "watch": "Watches"
  },
  "outfit": {
    "base": "Base layer",
    "tracksuit": "Tracksuit",
    "starter-tee": "Starter tee",
    "navy-training": "Navy training",
    "white-gold": "White & gold",
    "blue-half-zip": "Blue half-zip",
    "sky-club": "Sky club",
    "road-racer": "Road racer",
    "distance": "Distance",
    "iron-gym": "Iron gym",
    "heavy-day": "Heavy day",
    "aero-suit": "Aero suit",
    "tri-pro": "Tri pro",
    "storm-shell": "Storm shell",
    "gold-line": "Gold line",
    "marathon-elite": "Marathon elite",
    "forge": "Forge",
    "first-finisher": "First finisher",
    "streak-keeper": "Streak keeper",
    "blomvelt-set": "Blomvelt set",
    "kipchomba-set": "Kipchomba set",
    "ledrick-set": "Ledrick set",
    "mcintosh-set": "McIntosh set",
    "pogaro-set": "Pogaro set",
    "barkley-set": "Barkley set",
    "ingebrecht-set": "Ingebrecht set",
    "vanderpool-set": "Vanderpool set",
    "sjoberg-set": "Sjoberg set",
    "iden-set": "Iden set",
    "kipyeko-set": "Kipyeko set",
    "cantador-set": "Cantador set",
    "marchetti-set": "Marchetti set",
    "bellegrand-set": "Bellegrand set",
    "twomey-set": "Twomey set",
    "jornada-set": "Jornada set",
    "vollenberg-set": "Vollenberg set",
    "phelpman-set": "Phelpman set",
    "frodemann-set": "Frodemann set",
    "volt-set": "Volt set",
    "vingeby-set": "Vingeby set",
    "belmar-set": "Belmar set",
    "charlesworth-set": "Charlesworth set",
    "haul-set": "Haul set",
    "vlieten-set": "Vlieten set",
    "gomera-set": "Gomera set",
    "endurano-set": "Endurano set",
    "ruff-set": "Ruff set",
    "brownlow-set": "Brownlow set",
    "mula-set": "Mula set",
      "clan-champion": "Club champion",
      "bomber-cargo": "Bomber & cargo",
      "diamond-tank": "Diamond tank",
      "blue-hoodie": "Blue hoodie",
      "teal-singlet": "Teal singlet",
      "long-coat": "Long coat",
      "moske-tracksuit": "MOSKE tracksuit",
      "leather-camo": "Leather & camo",
      "green-leather": "Green leather",
      "striped-shirt": "Striped shirt",
      "stone-set": "Stone set",
      "maroon-hoodie": "Maroon hoodie",
      "oversized-hoodie-joggers": "Big hoodie & joggers",
      "skate-tee-cargo": "Skate tee & cargo",
      "flannel-layers": "Flannel layers",
      "puffer-sweats": "Puffer & sweats",
      "varsity-jacket": "Varsity jacket",
      "coach-jacket-shorts": "Coach jacket",
      "basketball-jersey": "Hoops jersey",
      "overalls": "Dungarees",
      "track-jacket-wide": "Retro track",
      "anorak": "Anorak",
      "knit-sweater-chinos": "Chunky knit",
      "camp-shirt-shorts": "Camp shirt",
      "zip-fleece": "Sherpa fleece",
      "windbreaker-colourblock": "Colour-block windbreaker",
      "longsleeve-layer": "Layered tees",
      "shacket": "Shirt jacket",
      "rugby-shirt": "Rugby shirt",
      "tie-dye": "Tie-dye tee",
      "quarter-zip": "Quarter-zip",
      "denim-jacket-sweats": "Denim & sweats",
      "gilet-layer": "Puffer gilet",
      "bowling-shirt": "Bowling shirt",
      "cropped-hoodie-cargo-shorts": "Cropped hoodie",
      "graphic-tee-parachute": "MOSKE tee & parachute",
      "workwear-jacket": "Work jacket",
      "mesh-jersey-layer": "Mesh jersey",
      "hiking-fleece": "Hiking fleece",
      "sweater-vest": "Sweater vest",
      "full-sweatsuit": "Lilac sweatsuit",
      "kimono-jacket": "Kimono jacket",
      "boyfriend-tee-cargo": "Big tee & cargo",
      "flannel-wide-jeans": "Flannel & wide jeans",
      "track-set": "Burgundy track set",
      "knit-sweater-wide": "Knit & wide trousers",
      "sherpa-fleece": "Cream sherpa",
      "windbreaker": "Windbreaker",
      "shacket-hoodie": "Shacket & hoodie",
      "tie-dye-sweatsuit": "Tie-dye sweatsuit",
      "quarter-zip-wide": "Quarter-zip & wide",
      "anorak-cargo": "Yellow anorak",
      "gym-tank-shorts": "Gym tank",
      "compression-set": "Compression set",
      "lifting-singlet": "Lifting singlet",
      "cutoff-hoodie": "Cut-off hoodie",
      "red-training": "Red training",
      "swim-jammers": "Swim jammers",
      "race-swimsuit": "Race swimsuit",
      "rash-guard": "Rash guard",
      "tri-wetsuit": "Tri wetsuit",
      "swim-parka": "Swim parka",
      "road-kit": "Road kit",
      "chevron-kit": "Chevron kit",
      "winter-cycling": "Winter cycling",
      "mtb-kit": "MTB kit",
      "sprint-skinsuit": "Sprint skinsuit",
      "race-singlet": "Race singlet",
      "trail-kit": "Trail kit",
      "winter-run": "Winter run",
      "teal-tempo": "Teal tempo",
      "rain-shell-run": "Rain shell",
      "club-blazer": "Club blazer",
      "linen-summer": "Linen summer",
      "cable-polo": "Knitted polo",
      "harrington": "Harrington jacket",
      "club-cardigan": "Shawl cardigan",
      "grand-tour-leader": "Leader's jersey",
      "climber-polka": "Climber's polka dots",
      "aero-skinsuit": "Time-trial skinsuit",
      "gravel-kit": "Gravel kit",
      "national-champ": "Champion's jersey",
      "rain-cape-kit": "Rain jersey",
      "track-pursuit": "Track skinsuit",
      "retro-wool": "Retro wool",
      "sprint-jammers": "Sprint jammers",
      "swim-brief-classic": "Square-leg trunks",
      "open-water-sleeveless": "Open-water wetsuit",
      "swim-deck-hoodie": "Deck jacket",
      "lifeguard": "Lifeguard",
      "water-polo": "Water polo",
      "coastal-rash": "Coastal rash guard",
      "tri-suit-navy": "Navy tri suit",
      "tri-suit-tropic": "Tropic tri suit",
      "ironman-finisher": "Finisher tri suit",
      "track-singlet": "Track singlet",
      "marathon-mesh": "Marathon mesh",
      "club-blazer-skirt": "Blazer & skirt",
      "summer-dress": "Summer dress",
      "tennis-dress": "Tennis dress",
      "wrap-dress": "Wrap dress",
      "knit-dress": "Knit dress"
  },
  "item": {
    "helmet-road": "Road helmet",
    "helmet-aero": "Aero helmet",
    "helmet-blue": "Blue helmet",
    "helmet-gold": "Gold helmet",
    "hair-m-fade": "Fade",
    "hair-m-crew": "Crew cut",
    "hair-m-quiff": "Quiff",
    "hair-m-side-part": "Side part",
    "hair-m-slick-back": "Slicked back",
    "hair-m-fringe": "Fringe",
    "hair-m-spiky": "Spiky",
    "hair-m-afro": "Afro",
    "hair-m-high-top": "High-top",
    "hair-m-cornrows": "Cornrows",
    "hair-m-curly-top": "Curly top",
    "hair-m-waves": "Waves",
    "hair-m-man-bun": "Man bun",
    "hair-m-mohawk": "Mohawk",
    "hair-m-surfer": "Surfer",
    "hair-m-mullet": "Mullet",
    "hair-m-locs": "Locs",
    "hair-m-twists": "Twists",
    "hair-f-high-pony": "High ponytail",
    "hair-f-pixie": "Pixie",
    "hair-f-bob": "Bob",
    "hair-f-afro-puffs": "Afro puffs",
    "hair-f-dutch-braids": "Dutch braids",
    "hair-f-space-buns": "Space buns",
    "hair-f-top-knot": "Top knot",
    "hair-f-curls": "Curls",
    "hair-f-lob": "Long bob",
    "hair-f-braid-pony": "Braided ponytail",
    "shoe-starter": "Starter trainers",
    "shoe-runner": "Road runners",
    "shoe-racer": "Racers",
    "shoe-trail": "Trail shoes",
    "shoe-lifter": "Lifters",
    "shoe-trainer": "Cross trainers",
    "shoe-cycling": "Cycling shoes",
    "shoe-gold": "Gold trainers",
    "hat-cap-navy": "Navy cap",
    "hat-cap-white": "White cap",
    "hat-visor": "Visor",
    "hat-beanie": "Beanie",
    "hat-bucket": "Bucket hat",
    "hat-gold": "Champion's cap",
    "glasses-sport": "Sports glasses",
    "glasses-blue": "Blue shield",
    "glasses-gold": "Gold shield",
    "glasses-casual": "Sunglasses",
    "watch-basic": "Sports watch",
    "watch-blue": "Blue watch",
    "watch-gold": "Gold watch"
  }
};

// ---- drills and recovery in the base (docs/DRILLS.md) ----
en.drill = {
  "menu": "Train",
  "menuRec": "Recover",
  "title": {
    "run": "Treadmill",
    "swim": "Pool",
    "bike": "Bike"
  },
  "about": "Pick a level and press Start. Your athlete trains it in real time. Finish it to open the next level.",
  "level": "Level {n}",
  "line": "{km} km · {min} min",
  "paceLine": "{km} km in under {min} min",
  "lineM": "{m} m · {min} min",
  "paceLineM": "{m} m in under {min} min",
  "pace": "Beat the time",
  "start": "Start level {n}",
  "stop": "Stop",
  "left": "{t} to go.",
  "busy": "Your athlete is training already.",
  "busyRec": "Your athlete is recovering.",
  "recIntro": "Pick a machine and your athlete gets in. The whole club sees who is recovering.",
  "recStart": "Get in",
  "getOut": "Get out",
  "recIn": "Recovering: {tool}",
  "recLeft": "{t} left.",
  "soon": "Coming soon",
  "tool": {
    "massage-gun": "Massage gun",
    "ice-bath": "Ice bath",
    "hot-tub": "Hot tub",
    "massage-table": "Massage table",
    "compression-boots": "Compression boots",
    "sauna": "Sauna",
    "float-pod": "Float pod",
    "contrast-plunge": "Contrast plunge",
    "hydro-treadmill": "Underwater treadmill",
    "cryo": "Cryo chamber",
    "hyperbaric": "Hyperbaric chamber",
    "antigrav-treadmill": "Anti-gravity treadmill"
  },
  "err": {
    "busy": "Something's already running.",
    "locked": "That level isn't open yet.",
    "unknown": "That can't be used yet."
  },
  "res": {
    "done": "Level {n} complete.",
    "doneOpened": "Level {n} complete! Level {next} is open.",
    "recovered": "{tool} done."
  }
};

en.ranked = {
  "title": "Ranked",
  "tier": {
    "placement": "Placement",
    "bronze": "Bronze",
    "silver": "Silver",
    "gold": "Gold",
    "platinum": "Platinum",
    "diamond": "Diamond",
    "champion": "Champion"
  },
  "trophies": {
    "one": "{n} trophy",
    "other": "{n} trophies"
  },
  "toNext": "{n} more to {tier}",
  "top": "The top rank",
  "placementLeft": "Placement: duel {n} of {of}",
  "placementNote": "Your first {of} duels place you. Till then you play on the Bronze board.",
  "post": "Post a duel",
  "yours": "Your duels",
  "board": "{tier} board",
  "boardEmpty": "Nobody on your board has posted a duel yet. Post the first one!",
  "boardNote": "You only see duels from athletes of your rank.",
  "honest": "Only Strava workouts count: the XP they earn, or the days you train. Every workout counts at the same intensity. No boosts, no gear, no bonuses.",
  "how": "How Ranked works",
  "term": {
    "trophies": "Win +{win} trophies, lose −{loss}. A tie changes nothing. Not turning up loses.",
    "placement": "Your first {n} duels are placement, on the Bronze board.",
    "pot": "Both put the same coins down. The winner takes them all, less {fee}%.",
    "cap": "On the {tier} board a duel holds up to {n} coins a side.",
    "limits": "Up to {max} duels at once, and the same two athletes once a week."
  },
  "new": "New duel",
  "f": {
    "kind": "What",
    "sport": "Sport",
    "days": "How long",
    "stake": "Coins each (up to {max})",
    "dist": "Distance",
    "target": "Target (minutes, up to {max})"
  },
  "days": {
    "one": "{n} day",
    "other": "{n} days"
  },
  "when": "It starts tomorrow and runs {days}.",
  "postFree": "Post it",
  "postStake": "Post it for {n} coins",
  "posted": "Duel posted on the {tier} board.",
  "stakeNote": "{n} coins leave your wallet now. If nobody takes it before it starts, you get them back."
};

en.mkt = {
  "title": "Markets",
  "market": "Market {n}",
  "locked": "Level {n}",
  "empty": "Empty",
  "buildLead": "Build a market on this spot. It sells what you stock while you train.",
  "buildMarket": "Build market {n}",
  "levelInfo": "Level {l} · {open} slots · {cap} per slot",
  "upgrade": "Upgrade",
  "top": "Top level",
  "traffic": {
    "quiet": "Quiet",
    "busy": "Busy",
    "bustling": "Bustling",
    "festival": "Festival"
  },
  "trafficNext": "{min} of {next} min this week",
  "trafficTop": "{min} min this week",
  "demand": "+30% demand",
  "specialty": "Specialty +10%",
  "collect": "Collect",
  "restock": "Restock all",
  "vip": "Brick day! A VIP will buy out your best market.",
  "vipGo": "Sell ×1.5",
  "buy": "Buy",
  "sell": "Restock",
  "shelfFull": "Shelf already full",
  "onShelf": "Already on a shelf here: tap it to top it up",
  "needsRestock": "Market {n} needs restocking",
  "outOfStock": "Market {n} is out of stock",
  "collectAll": "Collect from every market",
  "pick": "Pick a shelf for it",
  "cancel": "Cancel",
  "soon": "Markets open after the next update. Pull to refresh.",
  "shops": {
    "gym": "Gym shop",
    "bike": "Bike shop",
    "run": "Run shop",
    "swim": "Swim shop"
  },
  "sports": {
    "gym": "Gym",
    "bike": "Bike",
    "run": "Run",
    "swim": "Swim"
  },
  "put": "{n} × {item} on the shelf",
  "tapSpot": "Build a market first.",
  "lockedToast": "Unlocks at market level {n}.",
  "noneHeld": "You have none of these. Buy some first.",
  "buyTitle": "Buy {item}",
  "each": "{price} each · sells for {sell}",
  "heldNow": "You hold {n}",
  "howMany": "How many",
  "buyGo": "Buy {n}",
  "storeFull": "Your storeroom holds 1000 of each item.",
  "bought": "Bought {n} × {item}",
  "emptyHint": "Pick an item below, then tap Restock.",
  "built": "Market {n} is open!",
  "upgraded": "Market {n} is now level {l}",
  "collected": "+{n} coins",
  "nothing": "Nothing sold yet.",
  "restocked": "Shelves restocked",
  "crateUsed": "Crate used: shelves full for free",
  "vipDone": "The VIP paid {n} coins!",
  "crate": "Crate",
  "items": {
    "run-socks": "Running socks",
    "run-headband": "Headband",
    "run-cap": "Running cap",
    "run-flask": "Soft flask",
    "run-gels": "Energy gels",
    "run-trainers": "Trainers",
    "run-shorts": "Running shorts",
    "run-singlet": "Singlet",
    "run-belt": "Race belt",
    "run-vest": "Hydration vest",
    "run-shades": "Sunglasses",
    "run-hrstrap": "Heart-rate strap",
    "run-watch": "Sports watch",
    "run-racers": "Carbon racers",
    "run-gold-watch": "Gold watch",
    "bike-bottle": "Bottle",
    "bike-gloves": "Cycling gloves",
    "bike-pump": "Pump",
    "bike-repair": "Repair kit",
    "bike-cap": "Cycling cap",
    "bike-lights": "Bike lights",
    "bike-bars": "Energy bars",
    "bike-jersey": "Jersey",
    "bike-shoes": "Cycling shoes",
    "bike-helmet": "Helmet",
    "bike-computer": "Bike computer",
    "bike-pedals": "Clipless pedals",
    "bike-aero": "Aero bars",
    "bike-wheel": "Deep wheel",
    "bike-gold-frame": "Gold frame",
    "swim-cap": "Swim cap",
    "swim-goggles": "Goggles",
    "swim-plugs": "Ear plugs",
    "swim-towel": "Towel",
    "swim-kickboard": "Kickboard",
    "swim-buoy": "Pull buoy",
    "swim-paddles": "Paddles",
    "swim-fins": "Fins",
    "swim-snorkel": "Snorkel",
    "swim-mirror": "Mirror goggles",
    "swim-bag": "Swim bag",
    "swim-robe": "Changing robe",
    "swim-trisuit": "Tri suit",
    "swim-wetsuit": "Wetsuit",
    "swim-gold-goggles": "Gold goggles",
    "gym-rope": "Skipping rope",
    "gym-bands": "Resistance bands",
    "gym-shaker": "Shaker",
    "gym-towel": "Gym towel",
    "gym-mat": "Mat",
    "gym-gloves": "Lifting gloves",
    "gym-roller": "Foam roller",
    "gym-dumbbells": "Dumbbells",
    "gym-kettlebell": "Kettlebell",
    "gym-protein": "Protein",
    "gym-medball": "Medicine ball",
    "gym-belt": "Lifting belt",
    "gym-massager": "Massage gun",
    "gym-boots": "Recovery boots",
    "gym-gold-kettlebell": "Gold kettlebell"
  }
};
en.gear.err["locked"] = "That’s locked at this market level.";
en.gear.err["too_many"] = "Your storeroom can’t hold that many.";
en.gear.err["top_level"] = "That market is already at the top level.";
en.gear.err["nothing_to_put"] = "That slot is already full.";
en.gear.err["nothing_to_sell"] = "There’s nothing on the shelves to sell.";
en.gear.err["no_crate"] = "No wholesale crates left. Open chests to get more.";
en.gear.err["no_brick"] = "The VIP only comes on a brick day.";

// the builders on the single-plot base (builders.js)
Object.assign(en.cp.item, { "builder-blue": "Blue builder's hut", "builder-red": "Red builder's hut", "builder-green": "Green builder's hut", "builder-gold": "Gold builder's hut" });
en.builder = {"title": "Builders", "about": "Your builders do the work round your base. You start with one: hire more here, then put their huts anywhere on the lawn and turn them as you like.", "name": {"blue": "Blue builder", "red": "Red builder", "green": "Green builder", "gold": "Gold builder"}, "hired": "Hired", "soon": "Soon", "buyAria": "Hire the {name} for {cost} coins", "hiredToast": "is hired. Their hut is on the lawn: tap it to move or turn it."};

// the gel stand (gel-stand-view.js)
en.gels = {"title": "Gel stand", "level": "Level {n}", "close": "Close", "music": "Music", "toMenu": "Back to the gels", "about": "Pick a gel to make. It boosts the XP of your next workout.", "preview": "Preview: the carbs and stock here are kept on this device for now.", "boost": "+{n}% XP", "sportBoost": "+{n}% on a {sport}", "cost": "{n} g of carbs", "locked": "Opens at level {n}", "free": "free", "buyAria": "Buy one {ing} for {n} g of carbs", "start": "Start making", "made": "{name} made", "bagged": "It's in your bag. Switch it on before your next workout.", "again": "Make another", "starsAria": "{n} of 3 stars", "sport": {"run": "run", "bike": "ride"}, "name": {"classic": "Classic gel", "honey": "Honey gel", "caffeine": "Caffeine gel", "maple": "Maple gel", "beet": "Beet gel", "hydro": "Hydro gel", "race": "Race gel"}, "ing": {"malto": "Maltodextrin", "fructose": "Fructose", "honey": "Honey", "maple": "Maple syrup", "beet": "Beet juice", "salt": "Salt", "caffeine": "Caffeine", "water": "Water"}, "step": {"pour": "Measure the {ing}", "shake": "Scoop in the {ing}", "salt": "Scoop in the salt", "drops": "{n} drops of caffeine", "stir": "Stir {n} times", "fill": "Fill a pouch", "seal": "Seal it"}, "hint": {"pour": "Fill the glass under its tap, then pour it slowly into the jug up to the green line on the meter. Let go to finish.", "shake": "Drag a scoop from its tray over the jug and shake it. Let go at the green.", "drops": "Take the dropper off the rail, hold it over the jug. Let go after {n} drops.", "stir": "Take the whisk and stir round and round the jug.", "pouch": "Take an empty pouch from the box and put it on the counter.", "fill": "Drag the jug over the pouch and hold. Let go at the red line.", "seal": "Take the sealer and swipe it across the top of the pouch.", "snip": "Take the scissors and cut the bag along its dashed line. It pours itself in."}, "judge": {"exact": "Exact!", "good": "Good", "over": "Over-poured!", "under": "Too little", "binned": "Binned"}, "unknown": "A new gel", "nextLevel": "Level {n} opens a new, stronger gel.", "stepOf": "Step {i} of {n}: {step}", "ready": "{n} steps to make it.", "menu": "Make gels", "upgrade": "Upgrade to level {n}", "buildHours": "{h} h build", "coinsHave": "You have {n} coins", "upgradeGo": "Upgrade", "building": "Building level {n}", "buildKeeps": "the stand still works meanwhile", "finishNow": "Finish now", "hm": "{h} h {m} min", "ms": "{m} min {s} s", "topLevel": "Top level: every gel is open.", "readyGo": "Tap Start. Spilled it? Drag the jug to the bin.", "restock": "Tap a dimmed jar, or a tray with a +, to restock it with carbs.", "dumped": "Binned. Restock and start again.", "making": "Making a {name}…", "jugAria": "Measuring jug. Drag it to the bin to pour it away.", "slotAria": "{ing}, {n} left", "glassAria": "Measuring glass, {n}% full", "boxAria": "Box of empty pouches", "sachetAria": "A bag of {ing}. Cut along its dashed line with the scissors."};
en.floorPaint = {"locked": "Buy this floor in the shop: one comes round each day.", "move": "Move", "title": "Floor painting", "open": "Paint the floor", "short": "Floor", "brush": "Paint", "rect": "Square", "erase": "Erase", "undo": "Undo", "done": "Done", "mat": {"grass-lush": "Lush grass", "turf-stripes": "Striped turf", "gravel": "Gravel", "stone-paving": "Stone paving", "cobble": "Cobbles", "slate": "Slate", "pebbles": "Pebbles", "composite-deck": "Deck", "pool-deck": "Pool tiles", "sand": "Sand", "clay-court": "Clay", "rubber-track": "Red track", "blue-track": "Blue track", "flowerbed": "Flowerbed", "club-parquet": "Parquet", "club-carpet": "Navy carpet", "club-green-carpet": "Tartan carpet", "club-terrazzo": "Terrazzo", "gym-mat": "Gym mats", "hall-wood": "Sports hall wood", "polished-concrete": "Polished concrete", "locker-tiles": "Locker tiles", "spa-mosaic": "Spa mosaic", "carpet-runner": "Patterned carpet"}};
en.floorPaint.layer = {"floor": "Floor", "walls": "Walls"};
en.walls = {"open": "Build walls", "lay": "Wall", "left": "{n} left", "full": "+5 at the next level", "style": {"brick": "Brick", "glass": "Glass", "hedge": "Hedge", "panel": "Club panel"}};
en.coffee = {"adminReset": "Reset builders\u2019 coffee and today\u2019s customers", "adminResetNote": "Admin, for testing: every builder can have a coffee again, and today\u2019s customer count starts over.", "adminResetDone": "Coffee shop reset", "title": "Coffee shop", "level": "Level {n}", "close": "Close", "preview": "Preview: the coins here are kept on this device for now.", "menu": "Menu", "open": "Open", "closed": "Closed", "signOpen": "The shop is open. Tap to close it.", "signClosed": "The shop is closed. Tap to open it.", "make": "Make coffee", "nextIn": "Next customer", "today": "{n} of {cap} served today", "allServed": "That's all {cap} for today. Back tomorrow!", "closedNote": "Closed: call a builder in for their coffee.", "builderAria": "Make a coffee for the {who} builder", "back": "back in {h} h", "builder": {"blue": "Blue", "red": "Red", "green": "Green", "gold": "Gold"}, "wants": "One {drink}, please!", "starsAria": "{n} of 3 stars", "paid": "+{n} coins", "cut": "Next build {n} min quicker", "next": "Next", "swipeUp": "Swipe the cup up to serve it", "hold": "Hold", "brewStart": "Start the shot", "brewStop": "Stop the shot", "milk": "milk", "oat": "oat milk", "drink": {"espresso": "espresso", "americano": "americano", "latte": "latte", "cappuccino": "cappuccino", "iced-latte": "iced latte", "mocha": "mocha", "flat-white": "flat white", "caramel-macchiato": "caramel macchiato", "affogato": "affogato", "cold-brew": "cold brew", "protein-mocha": "protein mocha", "honey-oat-latte": "honey oat latte"}, "syrup": {"vanilla": "vanilla", "caramel": "caramel", "hazelnut": "hazelnut", "chocolate": "chocolate", "berry": "berry", "maple": "maple"}, "top": {"cream": "whipped cream", "cocoa": "cocoa", "cinnamon": "cinnamon", "icecream": "ice cream"}, "hint": {"grind": "Hold the button to grind. Let go when the coffee reaches the dashed line.", "tamp": "Drag the portafilter to the mat, then pick up the tamper and hold it down on the coffee for a second.", "lock": "Drag the portafilter up into the machine.", "brew": "Tap the green button to start the shot, and tap it again to stop in the green.", "water": "Hold the hot water spout to top it up. Let go in the green.", "carton": "Open the fridge, then pour the {milk} into the pitcher.", "steam": "Hold the pitcher under the steam wand. Let go in the green.", "pour": "Pour the milk into the cup.", "ice": "Tap the ice bin {n} times.", "syrup": "{n} pumps of {syrup}.", "top": "Add the {top}.", "serve": "Swipe the cup up into the hatch."}, "judge": {"exact": "Perfect!", "good": "Good", "over": "Too much!", "under": "Too little", "wrongMilk": "Wrong milk!"}};
en.jobs = {"of": "Level {n} of {max}", "level": "Level {n}", "building": "Upgrading to level {n}", "top": "Level {n}: as high as it goes", "onIt": "{who} is on it", "takes": "Takes {t}", "hours": "{n} h", "days": "{n} days", "hm": "{h} h {m} min", "ms": "{m} min {s} s", "dh": "{d} d {h} h", "pick": "Who builds it?", "free": "Free", "notHired": "Hire in the shop", "pickAria": "{who} builder: {note}", "closed": "Builders can't take jobs here yet: sign in, or try again soon.", "nobody": "All your builders are busy.", "go": "Upgrade to level {n}", "started": "{who} started on the {name}.", "upgrade": "Upgrade", "who": {"blue": "Blue", "red": "Red", "green": "Green", "gold": "Gold"}};
Object.assign(en.gear.err, {"unknown_target": "That can't be upgraded.", "top": "It's at the top level.", "busy_target": "A builder is already on it.", "not_hired": "That builder isn't hired yet.", "builder_busy": "That builder is busy."});

// the battle pass (js/app/battle-pass-view.js) and the skins' names (js/core/skins.js)
en.wardrobe.tab.skins = "Skins";
en.wardrobe.skinsOff = "No skin";
en.wardrobe.skinsNote = "A skin is the whole character: while it's on, your outfit, hair and accessories wait underneath.";
en.wardrobe.skinsNone = "Skins come with the battle pass, or on their own in the shop.";
en.wardrobe.skinPass = "Pass · month {n}";
en.wardrobe.skinSpecial = "Special";
en.bp = {"bannerOpen": "See this month's skins: {name}", "viewTitle": "This month: {name}", "viewNote": "Buy the pass and pick one of them.", "title": "Battle pass", "free": "Free", "pass": "Pass", "ok": "OK", "preview": "Preview pass", "previewOff": "Free track", "level": "Level {n}", "bannerAlt": "This month's skins: {name}", "reward": {"coins": "Coins", "carbs": "Carbs", "medals": "Medals", "pb-token": "PB token", "chest": "Chest", "bottle": "Bottle", "xp-boost": "Double XP, 24 hours", "builder-rush": "Builder rush", "coffee-voucher": "Free coffee", "gel-pack": "Gel pack", "kit-token": "Kit shop discount", "frame": "Profile frame", "emote": "Emote", "banner": "Club banner", "decor": "Club decoration"}};
en.skin = Object.assign(en.skin || {}, {"frostbite": "Frostbite", "heartbreaker": "Heartbreaker", "clover": "Clover", "sprout": "Sprout", "ronin": "Ronin", "surf-patrol": "Surf Patrol", "tiki": "Tiki", "solar-flare": "Solar Flare", "varsity": "Varsity", "pumpkin-pacer": "Pumpkin Pacer", "storm-chaser": "Storm Chaser", "gingerbread": "Gingerbread", "aurora": "Aurora", "masquerade": "Masquerade", "neon-ninja": "Neon Ninja", "bunny-bolt": "Bunny Bolt", "desert-wanderer": "Desert Wanderer", "shark-bait": "Shark Bait", "sunset-cruiser": "Sunset Cruiser", "reef-guardian": "Reef Guardian", "rock-golem": "Rock Golem", "bone-sprinter": "Bone Sprinter", "space-cadet": "Space Cadet", "nutcracker": "Nutcracker", "dragon-knight": "Dragon Knight", "mech-pilot": "Mech Pilot", "magma": "Magma", "galaxy": "Galaxy", "jackal": "Jackal", "wolf": "Wolf", "corsair": "Corsair", "street-racer": "Street Racer", "jungle": "Jungle", "yeti": "Yeti", "android": "Android", "phantom": "Phantom", "gladiator": "Gladiator", "streetwear": "Streetwear", "valkyrie": "Valkyrie", "mermaid": "Mermaid", "kunoichi": "Kunoichi", "star-idol": "Star Idol", "moon": "Moon", "lava-empress": "Lava Empress", "panther": "Panther", "kitsune": "Kitsune", "biker-punk": "Biker Punk", "neon-racer": "Neon Racer"});

// visiting other players' bases (js/app/visit-state.js) and the friends list (js/app/friends-view.js)
en.friends = { title: 'Friends', open: 'Friends ({n})', note: 'Anyone can look at your base. Friends can also walk round it and recover in your machines: switch either off for anyone.', walk: 'Can walk round my base', machines: 'Can use my recovery machines', none: 'No friends yet. Add one in Chat.', failed: "Couldn't save that. Try again." };
en.visit = { btn: 'Visit base', visiting: 'Visiting', home: 'Home', failed: "Couldn't open that base. Try again in a moment." };

en.race = { bigNotif: '{name} just put in a big {sport} for {club}. Your move?', bigSee: 'Go to the race' };

export default en;

Object.assign(en.jobs, {"hallLow": "Upgrade the locker room to level {n} first.", "hallGives": "Lets your other buildings reach level {n}", "hallUpAria": "Locker room, level {n}. Upgrade it", "hallBusyAria": "A builder is taking the locker room to level {n}"});
Object.assign(en.gear.err, {"hall_low": "Upgrade the locker room first."});
Object.assign(en.jobs, {"inUse": "The builder is upgrading the {name}: ready in {t}.", "busyOpen": "Upgrading"});
Object.assign(en.gear.err, {"idle": "That builder isn't on a job.", "cooldown": "That ability is still resting."});
en.crewInfo = {"info": "Info", "infoAria": "About the {who} builder", "level": "Builder", "role": {"blue": "Head mechanic", "red": "Speed specialist", "green": "Team player", "gold": "Master builder"}, "about": {"blue": "Runs the yard. Steady, careful, never leaves a bolt loose.", "red": "Fast hands, faster feet. Loves a job against the clock.", "green": "Helps whoever needs it, and gets everyone home early.", "gold": "Has built every kind of court there is. Big jobs are his thing."}, "ability": {"blue": "Rush Job", "red": "Overdrive", "green": "Teamwork", "gold": "Master's Touch"}, "does": {"blue": "Takes 1 hour off his job.", "red": "Takes a quarter of the time left off his job.", "green": "Takes 30 minutes off every job running.", "gold": "Takes 3 hours off his job."}, "rest": "Rests {t} after use", "job": "Working on", "noJob": "No job right now", "noJobNote": "Abilities work while he's on a job.", "use": "Use", "ready": "Ready", "again": "Ready in {t}", "used": "{who} used {name}!", "soon": "Abilities open soon.", "notHired": "Hire him in the shop", "abilityHead": "Active ability", "jobHead": "Job", "stat": {"ability": "Ability", "effect": "Effect", "rest": "Rest", "status": "Status"}, "effect": {"blue": "−1 h", "red": "−25%", "green": "−30 min each", "gold": "−3 h"}, "status": {"busy": "Working", "free": "Free", "off": "Not hired"}, "useName": "Use {name}"};
en.bottle = {"title": "Bottles", "note": "Bottles come out of workout chests: the rarer the chest, the more and the stronger. One of a kind works at a time.", "drink": "Drink", "drinkAria": "Drink {name}", "held": "Held", "effect": "Effect", "strength": "Strength", "working": "Working", "until": "Working · {t} left", "charging": "Waiting for your next chest", "none": "No bottles yet. Open workout chests to find them.", "why": {"none": "None", "active": "Working", "fuel": "Fuel on", "idle": "No builder at work", "soon": "Coming soon"}, "whyLong": {"none": "You don't have one.", "active": "One is still working.", "fuel": "Another fuel boost is on. Only one works at a time.", "idle": "No builder is at work, so it would be wasted.", "soon": "This one isn't out yet."}, "recovery-mix": {"name": "Recovery Mix", "does": "Fills your stamina to full.", "effect": "Stamina full", "blurb": "Short, insulated and ice cold. Back on your feet in one gulp.", "drunk": "Stamina full!"}, "electro-surge": {"name": "Electrolyte Surge", "does": "+50% XP on every workout for the next 24 hours.", "effect": "+50% XP · 24 h", "blurb": "Electric blue and fizzing. Every session today counts for more.", "drunk": "+50% XP for 24 hours!"}, "build-brew": {"name": "Build Brew", "does": "Your builders work 10 times as fast for an hour: up to 9 hours off every job running.", "effect": "10× builders · 1 h", "blurb": "The builders' secret. One sip and the hammers blur.", "drunk": "Your builders are flying!"}, "chest-charge": {"name": "Chest Charger", "does": "Your next workout chest comes one rarity higher.", "effect": "Next chest +1 rarity", "blurb": "Violet, gem-cut, humming. Whatever you earn next, it's better.", "drunk": "Your next chest is charged!"}, "vo2-max": {"name": "VO2 Max", "does": "Your next stadium race: your gear counts as its top level.", "effect": "Top gear · 1 race", "blurb": "Crimson and fast. Coming with the stadium races.", "drunk": "Ready to race!"}};
Object.assign(en.chest, {"charged": "Charged", "bottle": "Bottle", "bottles": "Bottles", "bottlesWhere": "in your inventory"});
Object.assign(en.gear.err, {"bottle_none": "You don't have that bottle.", "bottle_active": "That bottle is still working."});
en.gear.fuel['electro-surge'] = {"name": "Electrolyte Surge", "blurb": "Electric blue and fizzing. Every session today counts for more."};
en.wardrobe.bikeFit = {"open": "Fit the bike", "title": "Bike fit", "bike": "Bike", "level": "Level {n}", "play": "Pedal", "view": {"side": "Side", "front": "Front", "back": "Back", "game": "Game", "hands": "Hands"}, "group": {"seat": "Seat", "back": "Back and head", "shoulders": "Shoulders", "hands": "Hands", "wrists": "Wrists", "grip": "Grip", "feet": "Feet", "speed": "Speed", "bike": "This bike (level {n})"}, "key": {"seatF": "Forward", "seatU": "Up", "lean": "Lean", "headUp": "Head up", "shDown": "Down", "shFwd": "Forward", "handF": "Forward", "handU": "Up", "handW": "Wider", "elbowOut": "Elbows out", "elbowDown": "Elbows down", "wristB": "Bend", "wristT": "Twist", "wristS": "Side", "grip": "Fingers", "thumb": "Thumbs", "footF": "Forward", "footU": "Up", "toeU": "Toes down", "kneeOut": "Knees out", "rpm": "Pedalling", "x": "Right", "y": "Up", "z": "Forward", "s": "Size"}, "bikeNote": "Only if this bike sits a little off. The pose above is shared by every bike.", "reset": "Reset this body and bike", "copy": "Copy fit", "copied": "Fit copied: paste it to Claude", "note": "The fit is kept on this phone. Copy it and paste it to Claude to make it the same for everyone."};
Object.assign(en.cp.item, {"pool": "Pool", "hot-tub": "Hot tub", "massage-gun": "Massage gun station", "boots": "Compression boots", "sauna": "Infrared sauna", "float-pod": "Float pod", "contrast-plunge": "Hot and cold plunge", "hydro-treadmill": "Underwater treadmill", "cryo": "Cryo chamber", "hyperbaric": "Hyperbaric chamber", "antigrav-treadmill": "Anti-gravity treadmill", "cone-stack": "Cone stack", "agility-ladder": "Agility ladder", "kickboards": "Kickboards", "hydration-table": "Hydration table", "hurdles": "Hurdles", "start-blocks": "Starting blocks", "pool-start-block": "Pool start block", "buoy-bin": "Pull buoy bin", "shoe-wall": "Shoe wall", "towel-cart": "Towel cart", "pool-bench": "Pool bench", "fins-rack": "Fins rack", "pool-shower": "Pool shower", "diving-board": "Diving board", "pool-pace-clock": "Pool pace clock", "watch-dock": "Watch dock", "run-pace-clock": "Run pace clock", "finish-arch": "Finish arch", "water-fountain": "Drinking fountain", "podium": "Winners' podium", "legend-statue": "Runner statue"});
Object.assign(en.cp.item, {"club-half-wall": "Half wall", "club-half-wall-corner": "Half wall corner", "club-arch-wall": "Arch wall", "club-doorway-wall": "Doorway wall", "club-pillar": "Column", "club-bookcase-divider": "Bookcase divider", "club-planter-divider": "Planter divider", "club-folding-screen": "Folding screen", "club-rope-posts": "Rope posts", "club-dais": "Dais"});
en.testLevels = {"badge": "Lv", "title": "Test levels", "short": "Levels", "note": "Only on this phone, for testing: set the base level and each item's level. Every levelled item is in your stash to set down.", "base": "Base", "platform": "Platform theme", "group": {"core": "Core", "machine": "Recovery machines", "decor": "Decor (one version)"}, "unlocks": "unlocks at {n}", "up": "Level up", "down": "Level down", "reset": "Back to the real levels"};
en.kit = {"title": "Kit shop", "turns": "New kit in", "section": {"cycling": "Cycling", "running": "Running", "gym": "Gym", "swimming": "Swimming", "casual": "Casual"}, "sectionLabel": "Section", "buyAria": "Buy {name} for {n} coins", "bought": "{name} is yours. Put it on in the wardrobe.", "wear": "Wear it", "note": "Looks only: kit never changes a score or your XP.", "ownedNote": "It's yours: put it on in the wardrobe.", "classic": "Classic kit", "tryAria": "Try {name} on"};
en.gear.err["not_today"] = "That kit is no longer on the shelf: it changed at midnight (UTC).";
en.gear.err["shop_only"] = "That outfit is only sold in the kit shop.";
en.siege = {"title": "Weekend Siege", "warTitle": "Club Wars", "modes": "Board", "modeSiege": "Siege", "modeWar": "Club Wars", "you": "You", "yourTurn": "Your turn", "movesLeft": "{n} moves left", "moves": "Moves", "access": "Terrain you can step on", "terrainOf": {"swim": "Water: you swam in the last 48 h", "bike": "Hills: you rode in the last 48 h", "run": "Roads: you ran in the last 48 h"}, "move": "Move", "hit": "Hit the boss", "hitFort": "Hit their fort", "practice": "Practice board: it stays on this phone and gives nothing. The real club board comes with the server.", "real": "Your moves and terrain come from your {n} Strava workouts this weekend. The board itself is practice for now.", "how": "How the board works", "rule1": "Every 20 minutes of moving time earns a move, up to 6 a day. Each hex costs one.", "rule2": "Water, hills and roads open only if you swam, rode or ran in the last 48 hours.", "rule3": "Your workout's weighted km is your hit: 1 km swum = 3 km run = 9 km ridden.", "rule4": "Bonuses (standing close, the boss's weak sport, drafts, relay triangles, aid stations, club hour) add up to +60% at most.", "rule5": "Each night the boss strikes the red hexes: a piece caught there counts half on its next workout.", "rule6": "At half HP the boss raises a shield; his weak sport breaks it. The last 10% falls only from the arena ring.", "war1": "Monday to Thursday, your club against another of the same size and pace.", "war2": "Hold flags on the middle row: +8% each to every hit.", "war3": "You can't walk through their athletes. Push one back only if your last 24 hours weighed more.", "war4": "Athletes in your two home rows defend your fort: 5% each, 30% at most.", "war5": "You only see two hexes round your own athletes.", "weakTo": "Weak to {sport}", "noWeak": "No weak sport", "sport": {"swim": "swimming", "bike": "cycling", "run": "running"}, "stance": "Loves {terrain} today", "terrain": {"grass": "Grass", "road": "Road", "hill": "Hill", "water": "Water", "aid": "Aid station", "arena": "Arena", "camp": "Camp", "flag": "Flag", "fort": "Fort"}, "needs": {"swim": "needs a swim", "bike": "needs a ride", "run": "needs a run"}, "strikes": "The boss strikes {n} hexes in", "theirFort": "Their fort", "ourFort": "Our fort", "flagsHeld": "Flags held: {n}", "defence": "their defence {n}%", "bonus": {"depth": "Close", "weakness": "Weak spot", "stance": "Stance", "draft": "Draft", "relay": "Relay", "aid": "Aid", "clubHour": "Club hour", "breakaway": "Breakaway", "flag": "Flags"}, "noBonus": "No bonus where you stand. Move closer to the boss or next to a teammate.", "capAria": "Bonus {n}% of the 60% most", "capped": "capped", "yourHit": "Your last {sport}, {km} km, hits for {dmg}", "onAid": "on the aid station: half", "noMoves": "No moves left. Train to earn more: one per 20 minutes.", "reachSay": "{n} hexes in reach. Touch one to go there.", "cantPush": "{name}'s last 24 hours weighed more: you can't push them back.", "movedSay": "Now on {terrain}. {n} moves left.", "onStrike": "Careful: the boss strikes this hex tonight.", "fortDown": "Their fort is down!", "bossDown": "The boss is down!", "live": "Your club's real board: {n} new workouts to hit with.", "off": {"signedOut": "Sign in and join a club to play for real.", "noClub": "Join a club to play for real.", "closed": "The real board opens in its window (Siege Fri-Sun, Club Wars Mon-Thu, UTC).", "waiting": "Waiting for another club to take on this week.", "server": "Couldn't reach the club's board."}, "err": {"no_moves": "No moves left: train to earn more (one per 20 minutes).", "unreachable": "You can't get there: check your moves and terrain.", "cant_push": "{name}'s last 24 hours weigh more than yours: you can't push them.", "push_blocked": "Nowhere to push them back to.", "not_next": "Only someone right next to you can be pushed.", "no_foe": "No other club on the board yet.", "used": "That workout has already hit.", "no_workout": "No new workout to hit with: your next Strava workout is your next hit.", "down": "It's already down.", "closed": "The board is closed until its next window.", "no_piece": "Open the board again to put your athlete down.", "auth": "Sign in to play.", "server": "Couldn't reach the club's board. Try again."}, "mvpYou": "MVP: you, the last hit", "reset": "Reset practice board (testers)", "hitSay": "Hit for {dmg}. {hp} of {max} left.", "ringOnly": "The last 10% falls only from the arena ring next to the boss.", "shieldUp": "Shield up: only the boss's weak sport hits full now.", "mateInfo": "{name}: {km} km of {sport}, {h} h ago", "foeInfo": "{name} (theirs): {km} km of {sport}, {h} h ago", "enter": "Weekend Siege", "enterWar": "Club Wars", "enterNote": "Your club's hex board: beat the boss together, or take on another club."};
en.siege.multAria = "Each km hits ×{x}";
en.siege.noBonusWar = "No bonus where you stand. Hold a flag on the middle row, or line up behind a teammate.";
// the Siege lobby (siege-view.js openSiegeLobby) and the boss's first-visit talk
en.siege.off.notStarted = "Your club's leader or a co-leader starts this fight.";
en.siege.err.not_leader = "Only the club's leader or a co-leader can start a fight.";
en.siege.lobby = {
  title: "Club fights", pve: "Weekend Siege", pvp: "Club Wars", pveTag: "PvE · Fri–Sun", pvpTag: "PvP · Mon–Thu",
  pveNote: "The whole club against {name}. Every workout is a hit.", pvpNote: "Your club against another: take their fort, hold the flags.",
  live: "Live · ends in {t}", opens: "Opens in {t}", foe: "Against {club}",
  enter: "Enter", start: "Start the fight", find: "Find a club", practice: "Practice board", starting: "Starting…",
  leaderOnly: "Only your leader or a co-leader can start it.", waitLeader: "Waiting for your leader to start it.",
  noClub: "Join a club to fight for real. You can still try the practice board.", signedOut: "Sign in and join a club to fight for real. You can still try the practice board.",
  demo: "This is the demo: the practice board only.", server: "Couldn't reach your club. The practice board still works.",
  waitingFoe: "Looking for a club to take on…",
  info: "What is this?",
};
en.siege.intro = {
  replay: "Hear the boss again", next: "Next", go: "Let's go", skip: "Skip",
  sport: { triathlon: "triathlete", running: "runner", cycling: "cyclist", swimming: "swimmer", hybrid: "hybrid athlete" },
  l1: "I'm {name}. {Sport}, and the best your club will ever race.",
  l2: "This weekend your whole club takes me on. Come closer, if you dare.",
};

// the base's loading screen (diorama-view.js) and the note after a start that crashed (boot-guard.js)
en.boot = {
  loading: 'Building your base…',
  lite: 'Your last visit closed itself, so your base loads in light mode for a few days.',
};

// the base's walls (item-levels.js 'wall')
Object.assign(en.cp.item, {"base-wall": "Breeze-block wall", "base-wall-corner": "Wall corner", "base-pillar": "Wall post", "base-gate": "Gateway", "base-fence": "Chain-link fence", "base-hedge": "Tyre hedge", "base-low-kerb": "Track kerb", "base-banner-wall": "Banner wall"});
en.testLevels.group.wall = "Walls";
// 5 Dec: the strike chip, short so it sits beside the stance chip; the lobby's i window, a tile per rule
en.siege.strikesShort = "{n} strikes in";
en.siege.tiles = {
  moves: { t: "Moves", d: "Every 20 minutes of moving time is a move, up to 6 a day." },
  terrain: { t: "Terrain", d: "Water, hills and roads open if you swam, rode or ran in the last 48 h." },
  hit: { t: "Your hit", d: "Each km you train hits for:" },
  bonus: { t: "Bonuses", d: "Stand close, hit his weak sport, draft or relay: up to +60%." },
  strike: { t: "Night strikes", d: "Red hexes are hit each night. A piece there counts half next time." },
  shield: { t: "Shield", d: "At half HP he raises a shield. Only his weak sport breaks it." },
  when: { t: "Mon–Thu", d: "Your club against one of the same size and pace." },
  flags: { t: "Flags", d: "Hold flags on the middle row: +8% to every hit, each." },
  push: { t: "Push", d: "Push an athlete back only if your last 24 h weighed more." },
  defend: { t: "Defend", d: "Your two home rows guard the fort: 5% each, 30% at most." },
  fog: { t: "Fog", d: "You only see two hexes round your own athletes." },
};
// the drops economy (siege-cards.js, docs/SIEGE-DROPS.md)
en.siege.rule1 = "Every 20 minutes of moving earns a drop, 6 at most a workout, and they pile up. A hex costs one; cards and the shop's specials cost more.";
en.siege.war3 = "You can't walk through their athletes. To push one back, bet drops: they have 8 hours to bet theirs, and the higher bet wins.";
en.siege.noMoves = "No drops left. Train to earn more: one per 20 minutes.";
en.siege.mateInfo = "{name}: {sport}, {h} h ago";
en.siege.foeInfo = "{name} (theirs): {sport}, {h} h ago";
en.siege.movedSay = "Now on {terrain}. {n} drops left.";
en.siege.hitShort = "Hit";
en.siege.dropsLeft = "{n} drops";
en.siege.tiles.moves = { t: "Drops", d: "Every 20 minutes of moving is a drop, 6 at most a workout. They pay for hexes and cards." };
en.siege.tiles.push = { t: "Wager", d: "Bet drops to push a rival back. They have 8 h to bet theirs." };
Object.assign(en.siege.err, {
  no_card: "That card isn't in this battle.",
  not_in_hand: "That card isn't in your hand any more.",
  no_drops: "Not enough drops: train to earn more (one per 20 minutes).",
  no_target: "Nothing to play it on there.",
  once_a_day: "Once a day: try again tomorrow.",
  shielded: "{name} is shielded.",
  wager_open: "There's already a bet open.",
  no_wager: "That bet is over.",
  too_late: "Too late: the 8 hours ran out.",
  wager: "Pushes are bets now: tap the rival to bet drops.",
});
en.siege.cards = {
  hand: "Your cards", next: "Next card: {name}", nextShort: "Next", aria: "{name}, {n} drops",
  tapAgain: "Tap it again to play it.", short: "You need {n} more drops.", noTarget: "Nowhere to play it right now.",
  pick: { mate: "Tap a teammate.", hex: "Tap a lit hex.", foe: "Tap a rival next to you." },
  free: "{n} free hexes", banked: "+{n} banked", atGuard: "aiming at a guard",
  bankedSay: "{n} banked for your next hit: his last 10% falls only from the ring.",
  targetBoss: "Aiming at the boss.", targetGuard: "Aiming at a guard ({n} HP). What it doesn't need goes on to the boss.",
  guardDown: "Guard broken!",
  sprint: { t: "Sprint", d: "Your next move goes 2 hexes for 1 drop.", done: "Sprint ready: your next move is cheaper." },
  shield: { t: "Shield", d: "Siege: tonight's strike misses them. Club Wars: no pushes on them for 24 h.", done: "{name} is shielded." },
  rally: { t: "Rally", d: "Teammates within 2 hexes hit 10% harder next time.", done: "Rally! Teammates near you hit harder." },
  baton: { t: "Baton", d: "Give a teammate 2 of your drops.", done: "Baton passed to {name}." },
  "aid-drop": { t: "Aid drop", d: "An aid station on an empty hex till midnight.", done: "Aid station dropped." },
  "weak-spot": { t: "Weak spot", d: "Your next hit counts as the boss's weak sport.", done: "Weak spot found: your next hit counts as his weak sport." },
  "draft-line": { t: "Draft line", d: "Today the draft bonus is doubled for the line behind you.", done: "Draft line set for today." },
  "second-wind": { t: "Second wind", d: "2 drops back, once a day. Free.", done: "Second wind: 2 drops back." },
  "ring-entry": { t: "Ring entry", d: "Onto a free arena hex up to 2 away, over any terrain.", done: "Into the ring!" },
  "fort-wall": { t: "Fort wall", d: "Your fort takes 20% less from their next 3 hits.", done: "Wall up: their next 3 hits are softer." },
  scout: { t: "Scout", d: "See 3 hexes round you till midnight.", done: "Scouting till midnight." },
  shove: { t: "Shove", d: "Push a rival next to you back, no bet.", done: "You shoved {name} back!" },
  "flag-grab": { t: "Flag grab", d: "Onto a flag next to you over any terrain. Whoever holds it is pushed back.", done: "Flag grabbed!" },
};
en.siege.cards.demo = {
  sprint: ["Play Sprint on yourself.", "Your next move covers 2 hexes for 1 drop."],
  shield: ["Drag Shield onto a teammate.", "Tonight's strike bounces off them."],
  rally: ["Play Rally: teammates within 2 hexes light up.", "Their next hit is 10% harder."],
  baton: ["Drag Baton onto a teammate.", "2 of your drops go to them."],
  "aid-drop": ["Drop an aid station on an empty hex.", "It's there for your club till midnight."],
  "weak-spot": ["Play Weak spot on yourself.", "Your next hit counts as the boss's weak sport."],
  "draft-line": ["Play Draft line at the front.", "The line behind you hits with double draft today."],
  "second-wind": ["Play Second wind (free, once a day).", "2 drops come back to you."],
  "ring-entry": ["Play Ring entry: a free ring hex up to 2 away lights up.", "Jump straight in, over water and hills."],
  "fort-wall": ["Put a wall on your fort.", "Their next 3 hits take 20% less."],
  scout: ["Play Scout on yourself.", "The fog lifts 3 hexes round you till midnight."],
  shove: ["Drag Shove onto a rival next to you.", "They're pushed back a hex, no bet needed."],
  "flag-grab": ["Drag Flag grab onto a flag next to you.", "You take it; whoever held it is pushed back."],
};
en.siege.cards.view = {
  cost: "Cost", drops: "{n} drops", on: "Played on", game: "Game", play: "Play",
  target: { none: "You", mate: "A teammate", hex: "A hex", foe: "A rival next to you" },
  siege: "Siege", war: "Club Wars", both: "Siege and Club Wars",
  dragBoard: "Drag it onto the board to play it.", dragHex: "Drag it onto a lit hex to play it.",
  dropBoard: "Let go over the board.", dropHex: "Let go over a lit hex.",
};
en.siege.specials = {
  overdrive: { t: "Overdrive", d: "Your next hit ×1.5, past the +60% cap.", done: "Overdrive: your next hit ×1.5." },
  "guard-breaker": { t: "Guard breaker", d: "Breaks the guard with the least HP left.", done: "A guard is down!" },
  "storm-call": { t: "Storm call", d: "Tonight the boss's strikes all miss the club.", done: "Storm called: tonight's strikes miss." },
  "siege-tower": { t: "Siege tower", d: "Your next hit ignores their defence and wall.", done: "Siege tower ready." },
  "double-time": { t: "Double time", d: "Your next 3 hexes cost nothing.", done: "Double time: 3 free hexes." },
};
en.siege.shop = { title: "Battle shop", note: "Two specials for this battle only. They cost more and hit harder.", buy: "Buy {name} for {n} drops" };
en.siege.wager = {
  title: "Push {name}?", note: "Bet some drops. {name} has {h} hours to bet theirs: the higher bet pushes through, a tie stays put, and both pay what they bet.",
  lock: "Lock in", less: "Fewer", more: "More", sent: "Sealed. {name} has {h} hours to answer.",
  through: "You bet {a}, they bet {b}: you pushed {name} back!", held: "You bet {a}, they bet {b}: {name} held.",
  inTitle: "{name} wants to push you", inNote: "Bet drops to hold your hex: more than theirs and you stay. {h} left. 0 lets them through.",
  inPill: "{name} wants to push you · {h}", answer: "Answer", youHeld: "You held off {name}!", youLost: "{name} pushed you back.", someone: "A rival",
};
en.siege.replay = {
  pill: "{n} new moves on the board", play: "Play", theirs: "theirs",
  move: "{name} moved", card: "{name} played {card}", buy: "{name} bought {card}", hit: "{name} hit for {dmg}",
  wager: "{name} made a bet", through: "{name}'s bet pushed through", held: "{name}'s bet was held",
};
// Strava: no km, no other player's sport or time (docs/STRAVA-AUDIT.md)
en.siege.yourHitNoKm = "Your last {sport} hits for {dmg}";
en.siege.mateTap = "{name}, your club";
en.siege.foeTap = "{name}, their club";
en.club.pctOf = "{n}% of {of} h";
en.club.relayPct = "{n}% of {of} km";
en.pg.onStrava = "Your workouts, distances and times are on Strava. Here they turn into XP, drops and coins.";
en.pg.viewOnStrava = "View on Strava";
en.pg.questXpShort = "Quest XP";
en.pp.sportLv = { swim: "Swim level", bike: "Bike level", run: "Run level", gym: "Gym level" };
en.ui.wd = { kcal: "Energy", base: "Base", gear: "Gear", fuel: "Fuel", plan: "plan {v}", stravaBonus: "Strava +10%" };
en.club.cr = {
  trophies: "Club trophies", place: "Club rank", placeOf: "#{n} of {of}", members: "Members", membersOf: "{n}/{max}",
  enter: "Club room", enterAria: "Go into the club room", leave: "Leave",
  role: { owner: "Leader", member: "Member" }, you: "You",
  rankAria: "{name}, {role}: {tier}, {n} trophies", trophiesN: "{n} trophies",
  note: "Trophies come from Ranked 1v1 duels in the stadium. The club’s trophies are its members’ added up.",
};

// the first-run guide (js/app/guide-view.js, js/core/guide.js): the coach's intros and what opens what
en.guide = {
  skip: "Skip", gotIt: "Got it", unlocked: "New: {name} is open!",
  next: { btn: "Next", level: "Next up: {name} at level {n}", workouts: "Next up: {name} after your first workout",
    club: "Next up: {name} once you're in a club", siege: "Next up: {name} after your first Siege board" },
  locked: { level: "{name} opens at level {n}. You're level {level}: keep training!", workouts: "{name} opens after your first workout.",
    club: "{name} opens once you're in a club. Find one in Chat.", siege: "{name} opens after your first Siege board." },
  settings: { title: "Coach's tips", replay: "Show the coach's tips again", done: "The coach will explain each part again the next time you open it." },
  journal: { name: "Your Journal", lines: [
    "Welcome! I'm your coach. This is your Journal: today's session is on top.",
    "The squares are your week. The flag under a day shows the sport you have that day.",
    "Train, then log it or sync Strava. Every workout earns XP, and new parts of the game open as you level up.",
  ] },
  chests: { name: "Reward chests", lines: [
    "Your first workout is in! Every workout earns XP and a reward chest.",
    "Open chests for coins, kit and bottles. Bigger efforts drop better chests.",
    "Level 2 opens your base. Keep going!",
  ] },
  base: { name: "Your base", lines: [
    "This is your base. It grows as you train.",
    "Hire builders and upgrade your rooms with the coins from your chests.",
    "The Battle tab opens at level 3 with 1v1 duels. The Siege opens once you're in a club.",
  ] },
  shop: { name: "The shop", lines: [
    "The shop is open: kit, outfits and gear for your athlete.",
    "Try things on in the wardrobe. What you wear shows everywhere: on your base, in the Siege and in Ranked.",
  ] },
  clubs: { name: "Chat and clubs", lines: [
    "Chat and clubs are open. Training is better with friends!",
    "Join or start a club in the Club tab. Your club takes on bosses together.",
    "Once you're in a club, the Siege opens in the Battle tab.",
  ] },
  siege: { name: "The Siege", lines: [
    "The Siege: your club against this week's boss.",
    "Train, get close, hit. Go in and a short video shows you how.",
  ] },
  war: { name: "Club Wars", lines: [
    "Club Wars: your club against another club.",
    "Train, get close, take the flags and hit their fort. A short video shows you how.",
  ] },
  ranked: { name: "Ranked", lines: [
    "This is Battle. 1v1 is you against one athlete of your rank.",
    "Take on a duel and train for it. Win and you take trophies; trophies move you up the tiers.",
    "Your trophies count for your club too, on the club board.",
  ] },
};
en.siege.hitSport = { swim: 'Swim', bike: 'Ride', run: 'Run' };
// walls edited where they stand (wall-edit.js), and the statue that is the base's hall
Object.assign(en.walls, {"addAria": "New wall: {style}", "how": "Pick a style to add a wall, then pull its arrows to build.", "name": "Wall", "nameN": "{n} walls", "hint": "Drag an arrow to build, drag the wall to move it", "hintRow": "Drag the row to move it", "hintFull": "All your walls are up. Drag this one to move it", "row": "Select row", "style1": "Style", "remove": "Remove", "noRow": "No walls next to this one yet", "noRoom": "No free spot for a wall here", "editOpen": "Edit your base", "edit": "Edit"});
en.cp.item['hall-statue'] = 'Champion statue';
// finding a club, who can join, join requests, promoting and removing (0056_club_door.sql)
Object.assign(en.club, {
  pitch: "A club is a team of up to {n} with its own room and chat. Everyone’s Ranked trophies add up to the club’s.",
  noneFound: "No club by that name. You could start it.",
  notifRequest: "{name} wants to join {club}", notifJoined: "You’re in {club}!",
  f: { search: "Search clubs by name", all: "All clubs", n: { one: "{n} club", other: "{n} clubs" }, loading: "Looking for clubs…", none: "No clubs yet. Start the first one!",
    ask: "Ask", asked: "Asked", full: "Full", private: "Invite only", yours: "Your club", door: { open: "Open", request: "By request" },
    joinAria: "Join {name}", askAria: "Ask to join {name}", cancelAria: "Take back your request to {name}", sent: "Sent. {name}’s leaders will answer." },
  door: { title: "Who can join", open: "Anyone", request: "By request", private: "Invite only",
    openNote: "Open: anyone can join straight away.", requestNote: "People ask to join. The leader or a co-leader answers in the club chat.", privateNote: "Invite only: nobody can ask to join." },
  req: { title: "Wants to join", accept: "Accept", decline: "Decline", accepted: "They’re in!", declined: "Request declined.", gone: "That request isn’t open any more." },
  m: { promote: "Make co-leader", demote: "Make member", lead: "Hand over the lead", remove: "Remove from the club",
    leadSure: "Make {name} the leader? You become a co-leader.", removeSure: "Remove {name} from the club?",
    done: { co_leader: "{name} is now a co-leader.", member: "{name} is now a member.", owner: "{name} now leads the club.", remove: "{name} is out of the club." } },
});
en.club.cr.role.co_leader = "Co-leader";
Object.assign(en.club.err, { gone: "That club has closed.", private: "That club is invite only.", too_many: "You’ve asked 5 clubs already. Wait for an answer first.", asked: "You asked them today already. Try again tomorrow.",
  not_leader: "Only the club’s leaders can do that.", bad_role: "That can’t be changed.", not_in_club: "They’ve left the club.", privacy: "Pick who can join." });
// Find a match (0057_ranked_match.sql)
en.ranked.m = {
  title: "Find a match", sub: "Someone near your rank, a surprise duel, 48 hours.", search: "Search", stop: "Stop searching",
  looking: { run: "Looking for a runner near your rank…", bike: "Looking for a rider near your rank…", swim: "Looking for a swimmer near your rank…" },
  lookingNote: "You can leave this screen. The search runs for 24 hours after you last had the app open.",
  found: "Duel found!", notif: "Duel found: you against {name}", locked: "Drawn by Find a match: it can’t be dropped.",
  how: "Find a match finds you a rival in the same sport. Most XP wins. It starts at midnight UTC and runs 48 hours. No coins, no backing out.",
};
en.chx.err.matched = "This duel was drawn by Find a match. It can’t be dropped.";
// the Ranks scoreboard
Object.assign(en.lb, { prizeShort: "1st place: 20% off at MOSKE", col: { name: "Athlete", level: "Lvl" }, lv: "Lvl {n}", ahead: "Just ahead", behind: "Chasing you" });

// the game's settings (game-settings.js)
en.gameSet = { username: "Username",
  title: "Game settings", hint: "Sound & feel", soundH: "Sound", feelH: "Feel", moreH: "More", volume: "{name} volume",
  music: "Music", musicNote: "In the village, the gel stand and the coffee shop", sfx: "Sound effects", sfxNote: "Moving things, chests, rewards",
  rest: "Rest timer", restNote: "The beeps when your rest is over", haptics: "Vibration", hapticsNote: "On this phone",
  motion: "Reduce motion", motionNote: "Fewer moving things on screen",
};

// how to play the board game: the four steps the little film acts out (card-demo.js PLAY), and the first turn's hints
en.siege.play = {
  siegeSteps: ["Train", "Spend", "Get close", "Hit"],
  siege: ["Work out. Every 20 minutes earns you a drop.", "Drops buy steps and cards.", "The closer you stand, the harder you hit.", "Then hit: your workout is the damage. Beat the boss together."],
  warSteps: ["Train", "Get close", "Flags", "Hit"],
  war: ["Work out. Every 20 minutes earns you a drop.", "Spend drops to get closer: the fog lifts and you hit harder.", "Stand on a flag: your whole club hits 8% harder.", "Then hit: your workout is the damage. Bring down their fort."],
  more: "Tricks and details", go: "Let's play",
};
en.siege.coach = { move: "Tap Move to get closer.", hex: "Tap a lit hex. Its number is the drops.", hit: "Now tap Hit: it sends your workout.", train: "Go train: your next workout gives you drops and a hit." };
en.siege.war2 = "Every row closer to their fort adds 5% to your hit. Every flag held on the middle row adds 8% to the whole club's hits.";

// privacy, consent, support (js/app/privacy-view.js)
en.privacy = {
  "title": "Privacy and support",
  "policy": "Privacy policy",
  "cancel": "Cancel",
  "faded": "This workout's details are on Strava. They show here while Strava is connected and you're online.",
  "c": {
    "title": "Before you connect Strava",
    "what": "What we read",
    "whatD": "Your activities, private ones too: sport, date, time, distance, climbing, pace, heart rate, power and segment times. Never your route map or your password.",
    "how": "How",
    "howD": "From Strava's own connection, when you finish an activity and when you sync. We never post or change anything on Strava.",
    "who": "Who sees it",
    "whoD": "Only you see your activities. Other players see game numbers such as XP, levels, trophies and damage. It never goes to an AI.",
    "keep": "How long",
    "keepD": "We keep the details for up to 7 days. After that only what the workout earned in the game stays, with its day and sport.",
    "stop": "Stopping and deleting",
    "stopD": "Disconnect in Settings at any time. Your Strava data is deleted at once and the app confirms it. Deleting your account deletes the game progress too.",
    "agree": "I agree to Sprint Ville reading my Strava activities this way."
  },
  "d": {
    "title": "Disconnect Strava?",
    "text": "Your Strava data is deleted from Sprint Ville for good. Your XP, coins, items and trophies stay. To delete those too, use Delete my account in Settings.",
    "done": "Your Strava data was deleted.",
    "doneD": "Strava has been told to end our access. The workouts you did still count for what they earned."
  },
  "s": {
    "title": "Contact support",
    "topic": "About",
    "body": "Your message",
    "reply": "Email for the answer",
    "replyNote": "We only use it to answer this message. Leave it empty if you need no answer.",
    "signIn": "Sign in to send us a message.",
    "send": "Send",
    "sent": "Sent. We'll get back to you.",
    "many": "That's 5 messages today. Try again tomorrow.",
    "failed": "That didn't send. Check your connection and try again.",
    "t": {
      "help": "Help with the app",
      "bug": "Something is broken",
      "privacy": "My data and privacy",
      "other": "Something else"
    }
  },
  "x": {
    "title": "Delete my account",
    "text": "This deletes your account for good: workouts, XP, coins, items, outfits, messages and your place in your club. Open bets are paid back. It cannot be undone.",
    "word": "DELETE",
    "type": "Type {word} to go on",
    "go": "Delete for good",
    "done": "Your account and all its data were deleted.",
    "failed": "That didn't work. Nothing more was deleted. Try again, or contact support."
  }
};
en.chx.tpl['xp-run'] = "Running week";
en.chx.tpl['xp-bike'] = "Weekend on the bike";
en.ranked.v = { title: "1v1", trophies: "Trophies", openN: "{n} duels", find: "Find match", looking: "Looking for a rival…", stop: "Stop", first: "Post the first duel",
  waiting: "Waiting for a rival", tomorrow: "Starts tomorrow", fight: "Fight", live: "Live", won: "Won", lost: "Lost" };
Object.assign(en.ranked, { fastest: "Fastest {dist}", wins: "Winner takes", winsFree: "Winner gets +{n} trophies", half: "You can bet up to half of your coins.", noneHere: "No duels with these stakes.",
  stakes: { all: "All", free: "Free", low: "Low stakes", high: "High stakes" },
  rule: { match: { t: "Find match", d: "A rival near your rank. 2 days." }, coins: { t: "Or post a duel", d: "Both bet the same. The winner takes it all, less {fee}%." },
    trophies: { t: "Trophies", d: "Win +{win}, lose −{loss}. Not turning up loses." }, strava: { t: "Most km or fastest 5 km", d: "From your Strava workouts." } },
  fine: { board: "You only see duels of your rank. Your first {n} duels are on the Bronze board.", limits: "{max} duels at once, and the same rival once a week.", caps: "At most 25 km of running, 150 km of riding or 5 km of swimming a day. Outdoors or in the pool, no treadmill or trainer.", seen: "Your rival sees your km and time rounded." } });
en.ranked.f.stake = "Your bet"; en.chx.kind.distance = "Most km"; en.ranked.m.how = "A rival near your rank. 2 days.";
en.baseShop = { floor: "{name} floor", floorHow: "Yours. Paint it in Edit, then Floor.", build: "Ready to build", decor: "Today's decor", train: "Train", recover: "Recover", stands: "Stands", builders: "Builders", locked: "Base Lv {n}", level: "Level",
  upgrade: "Upgrade", upgradeAria: "Upgrade {name}", inStash: "It's in your inventory. Make room on your base to place it." };
Object.assign(en.gear.err, { hall_low: "Upgrade your base first.", not_owned: "Build it first.", not_today: "That's not in the shop today.", shop_only: "That's only sold in its own shop." });
Object.assign(en.gear.tab, { base: "Essentials" });
en.clubRoom = { "sit": "Sit", "full": "Someone’s already sitting there.", "failed": "That didn’t save. The club room is back as it was." };
// the Battle tab (js/app/battle-view.js), and the MOSKE clothes in the gear shop
en.nav.battle = 'Battle';
en.battle = { duel: '1v1', war: 'PvP', siege: 'PvE' };
en.gear.tab.moske = 'MOSKE';
en.guide.ranked.name = '1v1 battles';
// Events (js/app/events-view.js): the dock's first tab
en.nav.journal = 'Journal';
en.nav.aiPlan = 'AI plan';
en.nav.aiPlanAria = 'Build my plan with AI';
en.main.aiPlan = 'AI training plan';
en.ev = { events: 'Events', training: 'Journal', waiting: 'A chest is waiting', signIn: 'Sign in to join a race.', none: 'The next race is on its way.', again: 'Try again',
  join: 'Join', handIn: 'Hand in your run', better: 'Hand in a faster run', leave: 'Leave this race', medal: 'Medal', bib: 'Your number: {n}', testers: 'Testers only',
  in: 'Starts in {n} days', tomorrow: 'Starts tomorrow', left: '{n} days left', last: 'Last day', ends: 'Ends tomorrow', late: 'Last chance to hand in', over: 'Finished',
  place: 'Place {n}', top: 'Top {n}%', shelf: 'My medals', board: 'Results', all: 'Everyone', club: 'My club', first: 'No one has finished yet.', you: 'You',
  fair: 'Fair time', ran: 'You ran', climb: 'Climb', hills: 'Course', how: 'How it works', reading: 'Reading your run…', hold: 'We\'re checking your run. Your place comes after that.', slower: 'That one was {time}. Your faster run stays.',
  check: 'Runs to check', ok: 'Counts', no: 'Doesn\'t count', credit: 'Heights: Mapzen Terrain Tiles on AWS, with data from SRTM, USGS, Copernicus and others.',
  rule: { 1: 'Run {km} km outdoors, anywhere, on any day of the race. Record it with your watch or phone.',
    2: 'Hand in the file: FIT, GPX or the zip it came in. On the Garmin Connect or Strava website, open the run and choose Export.',
    3: 'A longer run is fine: your fastest {km} km count. Pauses count as time.',
    4: 'Hills are made fair. Climbing takes time off, going down adds time, and the fair time decides your place.',
    5: 'Your finish can be at most {drop} m lower than your start.',
    6: 'Your name, time and climb show on the results. Your route is never kept.' },
  err: { generic: 'That didn\'t work. Try again.', offline: 'You\'re offline. Try again when you have signal.', map: 'The height map isn\'t answering. Try again in a minute.', file: 'That isn\'t a run we can read. Pick a FIT or GPX file.', big: 'That file is too big.', sport: 'That file isn\'t a run.',
    gps: 'That run has no GPS route, so it can\'t count.', short: 'That run is only {km} km.', downhill: 'Too much downhill: {drop} m lower at the finish. The most is {max} m.', fast: 'That\'s faster than the world record, so it can\'t count.',
    day: 'That run wasn\'t during the race.', taken: 'Someone else already handed in this run.', tries: 'That\'s 20 tries today. Try again tomorrow.', soon: 'This race hasn\'t started yet.', over: 'This race is over.', gone: 'This race isn\'t there any more.' } };
Object.assign(en.guide.journal, { name: 'Journal', lines: [
  'Welcome! I\'m your coach. This is your Journal: log your workouts here or sync Strava.',
  'Tap AI plan and I\'ll build your weeks. Events, at the top, has races you run where you live.',
  'Every workout earns XP, and new parts of the game open as you level up.' ] });
// the club race, Call the bluff (js/app/bluff-view.js): Battle, PvP
en.bl = { title: 'Call the bluff', motto: 'Call it.|Do it.|Catch them bluffing.', how: 'How it works', you: 'You', someone: 'Athlete', club: 'Club', yourClub: 'Your club', us: 'Your club', them: 'Rivals', bosses: 'Bosses', hidden: 'Hidden in the fog',
  gap: { up: "You're ahead by", down: 'To take the lead', level: 'Neck and neck' }, part: 'Your sport', pts: '{n} pts', points: 'points', bonus: 'bonus', sport: { swim: 'Swim', bike: 'Bike', run: 'Run' }, skip: 'Skip', close: 'Close',
  till: { call: '{t} to call', race: 'Fog in {t}', fog: 'Line in {t}', count: 'Result in {t}', done: 'Next call in {t}' },
  day: { call: 'Thursday', race: 'Friday', fog: 'Sunday', count: 'Sunday', done: 'Sunday night' },
  callIt: 'Call your weekend', go: 'Call it', called: 'Your call', secret: 'Secret until Friday.', change: 'Change it', in: 'Who\'s in', or: 'or', less: 'One less', more: 'One more',
  open: 'Open your box', train: { swim: 'Swim to open your box.', bike: 'Ride to open your box.', run: 'Run to open your box.' }, pick: 'Pick one', nobody: 'Nobody to give it to.',
  item: { banana: 'Banana', gel: 'Gel' }, what: { banana: 'For a rival you think will miss.', gel: 'For a teammate you think will make it.' },
  who: { banana: 'Who\'s bluffing?', gel: 'Who makes it?' }, sent: { banana: 'Your banana waits for {name}.', gel: 'Your gel is with {name}.' },
  doubted: '{name} thinks you\'ll miss. Prove it!', spot: { reserve: 'Reserve', out: 'Swapped out' },
  mySpot: { reserve: 'You\'re in reserve. Train: you step in on Sunday if a teammate hasn\'t.', out: 'A reserve took your place.' },
  emotes: 'Emotes', emote: { laugh: 'Laugh', doubt: 'Doubt', shh: 'Shh', flex: 'Flex', banana: 'Banana', gg: 'Good game' },
  notIn: 'You didn\'t call this time. Cheer your club on!', counting: 'Over the line! Counting the last workouts.', madeIt: 'Made it', caught: 'Caught bluffing', missed: 'Missed it',
  won: { us: 'You won!', them: 'They won', tie: 'A tie' }, replay: 'Replay', practice: 'Practice race', again: 'Race again',
  toFriday: 'On to Friday', toSunday: 'On to Sunday', didYou: 'Did you do what you called?', yesMade: 'Yes', noMissed: 'No',
  signIn: 'Sign in and join a club to race.', noClub: 'Join a club to race.', next: 'Calls open on Thursday.', retry: 'Try again',
  rule: [{ t: 'Thursday: call it', d: 'Pick a sport and say how many km you\'ll do by Sunday.' }, { t: 'Friday: do it', d: 'Your first workout opens a box.' },
    { t: 'Banana', d: 'For a rival who\'s bluffing. They slip if they miss, and jump it if they make it.' }, { t: 'Gel', d: 'A boost for a teammate who makes it.' },
    { t: 'Sunday: the finish', d: 'Fog from midday. Then you see who made it and who slipped.' }],
  sc: { made: 'Made it', jump: 'Jumped a banana', gel: 'With a gel', slip: 'Slipped' }, fine: 'More',
  fineprint: ['Only the sport you picked counts.', 'On the course: whoever of each club trained last. The others see your km rounded.', '1 point is 1 km of running, 3 km on the bike or 333 m of swimming. 30 points a day at most.', 'Your lowest call is about 90% of what you did in that sport last week.', 'Miss your call without a banana and you lose nothing.',
    'Win and you get 150 coins if you trained. Making your call is 50 coins.', 'Fog: Sunday 12:00 UTC. The line: 20:00. The result: 21:00.', 'No rival club of your size? You race a team of bosses.'],
  err: { generic: 'That didn\'t work. Try again.', closed: 'Calls are closed. The next one is on Thursday.', fog: 'The fog is in: no more items.', taken: 'Somebody already got them.', range: 'That call is too low or too high.', nobox: 'Work out first to open your box.', used: 'You\'ve used your box.', target: 'You can\'t pick that.', out: 'You\'re not in this race.', club: 'Join a club to race.', auth: 'Sign in and join a club to race.' } };
Object.assign(en.bl, {
  map: { forest: 'Dark Forest', summit: 'Summit Pass', blizzard: 'Blizzard Ridge', village: 'Seaside Village' },
  mapRule: { forest: "Fog all weekend: nobody sees the other club's km until the finish.", summit: "No numbers: only an arrow shows who's ahead.",
    blizzard: "Two 3-hour storms, told on Friday. The other club's km done in a storm only show when it ends.", village: "The race as always: you see the other club until Sunday's fog." },
  mapThis: 'This weekend', mapTell: 'Map', storms: 'Storms', stormNow: 'Storm! Their km land at {t}', ahead: { up: "You're ahead", down: "They're ahead", level: 'Neck and neck' },
});
Object.assign(en.bl.item, { fog: 'Fog bomb', flare: 'Flare', poker: 'Poker face', buddy: 'Training buddy', horn: 'Rally horn', envelope: 'Sealed envelope', mark: 'Rival mark', recall: 'Recall', relic: 'Map relic' });
Object.assign(en.bl.what, { fog: "Your club's km vanish from the other club for 12 h, then land at once.", flare: "Blows away the other club's fog bomb, right now.",
  poker: 'The other club sees your call as ? until the result.', buddy: 'You and a teammate both train within 3 h of each other: +5% of your calls each.',
  horn: 'Teammates who train in the next 4 h open another box.', envelope: 'Your km from now stay hidden from the other club, then drop at once.',
  mark: 'Pick a rival. Out-train them by the end: +10% of your call.', recall: 'Change your call once, up or down. Everyone sees that you did.' });
Object.assign(en.bl.who, { mark: 'Who do you mark?', buddy: 'Who trains with you?', envelope: 'Open it in', recall: 'Your new call' });
Object.assign(en.bl.sent, { fog: 'Your fog bomb is up', flare: 'Your flare blew their fog away', poker: 'Poker face on', buddy: 'You train with {name}', horn: 'Your horn is blowing',
  envelope: 'Your envelope is sealed', mark: "You've marked {name}", recall: 'You changed your call', relic: 'Your relic is on' });
Object.assign(en.bl.err, { nofog: "They're not in a fog bomb." });
Object.assign(en.bl, {
  relic: { forest: 'Lantern', summit: 'Rope', blizzard: 'Snow plough' },
  relicWhat: { forest: "Lifts the forest's fog: your club sees the other club for 6 h.", summit: 'Your club sees the real gap for 6 h.', blizzard: 'Your club sees through the storms for 6 h.' },
  play: 'Play it', hours: '{n} h', sealed: 'Sealed',
  fx: { fogUs: 'Your fog bomb hides your club till {t}', fogThem: 'Their club is in a fog bomb till {t}', horn: 'Rally horn! Train before {t} for another box', relic: 'Your {name} is on till {t}',
    poker: 'Poker face', envelope: 'Sealed till {t}', mark: 'Marked', buddy: 'Training buddy', recall: 'Changed their call' },
});
Object.assign(en.pg, { ranks: 'Ranks', rank1v1: '1v1', rankClub: 'Club', noClub: 'No club yet' });
Object.assign(en.bl.fx, { fogUs: "Your fog bomb: they see your club's km up to {at}. The rest shows at {t}.", fogThem: 'Fog bomb on their club: you see their km up to {at}. The rest shows at {t}, or now with a Flare.' });
Object.assign(en.bl, { seen: 'Last seen km: {t}', seenWhy: { fog: 'Fog bomb', storm: 'Storm' } });
Object.assign(en.bl, { whyUs: 'Why you won', whyThem: 'Why they won', kmIn: '({km} km)', worth: '{km} km = {n} points', ptsShort: 'pts',
  hint: { swim: 'Your last 3 weekends: {lo}–{hi} km swimming', bike: 'Your last 3 weekends: {lo}–{hi} km on the bike', run: 'Your last 3 weekends: {lo}–{hi} km running' },
  verb: { swim: 'Swim', bike: 'Ride', run: 'Run' },
  lead: { left: '{verb} {km} more to make your call (+10%)', last: 'Last hours: {verb} {km} more to make your call', made: 'Call made: +10% is yours. Every km still counts.' },
  why: { made1: '{names} made their call (+{n} pts)', made: '{names} all made their calls (+{n} pts)', caught: 'Caught! {name} called {call} and did {did} (−{n} pts)', jump: '{name} jumped the banana (+{n} pts)', missed: '{name} missed by {km}' },
  recalled: '{name} changed their call to {km}!' });
en.raceTut = {"title": "Club race tutorial", "skip": "Skip tutorial", "yourTurn": "Your turn ↓", "go": "Let's race", "again": "Play the tutorial", "hello": {"t": "The club race", "d": "Your club against another, every weekend. Call your km, do them, and catch their bluffs. Let me show you on a practice race."}, "sport": {"t": "Thursday: pick your sports", "d": "Tick what you'll train this weekend: swim, bike, run, or a mix. Only what you tick counts."}, "call": {"t": "Call your km", "d": "Pick your target km for the weekend. Nobody sees it until Sunday."}, "sealed": {"t": "Sealed!", "d": "Make your call by Sunday night and you get +10% on top. Press Next to jump to Friday."}, "train": {"t": "Friday to Sunday: train", "d": "Your real workouts move your racer. This line always tells you how many km are left to make your call."}, "bars": {"t": "Who's winning", "d": "Each bar fills toward that racer’s call. Numbers are points: 1 km run = 3 km ride = 333 m swim. The most points wins."}, "box": {"t": "Open your box", "d": "Every racer gets one box a weekend with a card in it. Tap it, or press Next, and play one!"}, "cards": {"t": "Cards in play", "d": "A banana bets a rival will miss: miss and they slip −20%, make it and they jump +10%. Fog hides your club’s km; a flare blows theirs away."}, "sunday": {"t": "On to Sunday", "d": "The last hours. Press Next to jump to Sunday night."}, "ask": {"t": "Did you make it?", "d": "In a real race Strava answers this for you. Here you choose: tap no to see a bluff caught, or Next for yes."}, "reveal": {"t": "The reveal", "d": "Your points, your bonus for the call, and the total that goes to your club."}, "why": {"t": "Why it went that way", "d": "Who got caught, who jumped a banana, who made their call. That decides the weekend."}, "bye": {"t": "You're ready!", "d": "That’s the club race. Call it Thursday, do it at the weekend, and watch for bananas. Good luck!"}};

// 0079: any mix of sports in the club race
Object.assign(en.bl, { mixHow: 'Tick every sport you\'ll train. More than one: you call in points.', mixOn: 'All you tick counts, in points: 1 km run = 3 km ride = 333 m swim.',
  worthMix: '{n} points: {list}', kmOf: '{km} km {sport}', orList: ' or ', unit: { km: 'km', pts: 'pts' } });
Object.assign(en.bl.train, { mix: 'Train to open your box.' }); Object.assign(en.bl.verb, { mix: 'Train' });
Object.assign(en.bl, { moreRacing: '{n} more racing', res: { title: 'Race results', open: 'Full results', back: 'Back to the race', made: 'Made the call', jump: 'Made it over a banana', slip: 'Slipped on a banana', missed: 'Missed the call', off: 'Not racing: {names}' } });
Object.assign(en.ranked, { arena: { new: 'New arena unlocked', go: 'Race here', where: 'Your {ladder} duels race here now',
  bronze: { bike: 'Country Lane', run: 'Park Path', swim: 'Buoy Lake' }, silver: { bike: 'Town Circuit', run: 'School Track', swim: 'Town Pool' },
  gold: { bike: 'Coastal Hairpins', run: 'City Marathon', swim: 'Club Pool' }, platinum: { bike: 'Wooden Velodrome', run: 'Indoor Track', swim: 'Competition Pool' },
  diamond: { bike: 'Mountain Finish', run: 'National Stadium', swim: 'Championship Pool' }, champion: { bike: 'Grand Boulevard', run: 'World Final Stadium', swim: 'World Final Pool' } } });
Object.assign(en.gameSet, { online: "Show when I'm online", onlineNote: 'Friends and your club see a green dot while you have the app open.' });
en.online = { now: 'Online now' };
en.drill.away = { swim: 'Your athlete is swimming on your base', bike: 'Your athlete is riding on your base', run: 'Your athlete is running on your base' };
// the race's how-to (race-howto.js)
en.rh = {"tabs": {"rules": "Rules", "cards": "Cards"}, "note": "Your club against another, every weekend. Call it, do it, and catch their bluffs.", "steps": ["Call", "Train", "Cards", "Finish"], "step": ["Thursday: tick your sports and call your km. Nobody sees it.", "Friday to Sunday: your real workouts move your racer.", "Your first workout opens a box. Play its card.", "Sunday night the fog lifts: made it +10%, caught −20%."], "cardsNote": "Every box has a banana, a gel and two more. Tap a card to see it played.", "you": "You", "rival": "Rival", "mate": "+ teammate", "beat": {"banana": ["Throw a banana under a rival you think is bluffing.", "They miss their call: they slip, −20%.", "They make it: they jump it, +10%."], "gel": ["Hand a gel to a teammate.", "They make their call: +5% on top."], "fog": ["Your club goes into the fog: they can't see your km.", "12 h later your km land all at once."], "flare": ["Their club is hiding in a fog bomb.", "Fire a flare: the fog's gone and you see their km."], "poker": ["Poker face: they see your call as ?", "The result shows it at last."], "buddy": ["You and a teammate train within 3 h of each other.", "You both get +5% of your calls."], "horn": ["Blow the rally horn.", "Teammates who train in the next 4 h open another box."], "envelope": ["Seal your km in an envelope.", "It opens later: they all drop at once."], "mark": ["Mark a rival.", "Out-train them by the end: +10% of your call."], "recall": ["Change your call once, up or down.", "Everyone sees that you did."], "relic": ["This map's relic: the {name}."]}};
// the Ranks road (rank-road-view.js)
en.road = {"claim": "Claim", "unlocks": "Unlocks", "soon": "Coming soon", "best": "Your best ladder: {n} trophies", "chestFrom": "From the Ranks road", "chestAria": "{tier} chest at {n} trophies", "map": {"forest": "Dark Forest", "summit": "Summit Pass", "blizzard": "Blizzard Ridge", "canyon": "Red Canyon", "volcano": "Volcano Rim", "night-city": "Night City"}, "err": {"generic": "Couldn't claim it. Try again.", "road_claimed": "Already claimed.", "road_not_yet": "Not there yet: win more duels."}};
en.van = {"boxes": "{n} to open", "rank": "Rank rewards: {n}"};
en.guide.war = { name: 'Club race', lines: ['The club race: your club against another, every weekend.', 'Call it. Do it. Catch them bluffing.'] };
en.siege.cards.shield.d = "Tonight's strike misses them.";
en.siege.lobby.title = 'The Siege';
en.island.name.fort = 'The Siege';

// 1v1: any distance, the bet, the ranks (js/app/duel-view.js, ranked-view.js)
Object.assign(en.ranked, { post: 'Post duel', kind: { distance: 'Most km', fastest: 'Fastest time' }, bonus: 'rank bonus', bet: 'Bet', leave: 'Call it off', have: 'You have', less: 'Bet less', more: 'Bet more',
  dist: { '400m': '400 m', '1k': '1 km', '5k': '5 km', '10k': '10 km', '15k': '15 km', half: '21 km', marathon: '42 km' },
  no: { age: 'You can bet once your account is 14 days old. Find match is open to you now.', verified: 'You can bet after 6 Strava workouts in 30 days. Find match is open to you now.' },
  st: { up: "You're ahead", down: '{name} is ahead', none: 'Nobody has trained yet', tie: "It's a tie", won: 'You won!', lost: 'You lost', void: 'Nobody trained. Coins returned.', few: 'Nobody took it. Coins returned.', off: 'Called off. Coins returned.',
    tomorrow: 'Get ready', take: 'Will you take it?', starts: 'Starts {date}', last: 'Last day', left: { one: '{n} day left', other: '{n} days left' }, result: 'Result on {date}', got: 'You got' },
  ranks: 'Ranks', startHere: 'You start here', youHere: 'You', winBonus: 'Every win', weekMax: 'Most in a week', topBet: 'Highest bet', bonusLeft: { one: 'Your next win pays the bonus.', other: 'Your next {n} wins pay the bonus.' } });
en.ranked.f.dist = 'Distance'; en.ch.dist['15k'] = '15 km'; en.chx.err.ranked_min = 'Put some coins on it first.';
en.ranked.rule.strava.t = 'Most km or fastest time';
en.ranked.rule.trophies = { t: 'Trophies and a bonus', d: 'Win +{win}, lose −{loss}. Your first {n} wins in 7 days also pay coins: more at a higher rank.' };
en.ranked.fine.times = "A run's fastest stretch over the distance counts, as Strava measures it. The bonus needs a rival who trained too.";
en.ranked.bonusDone = "This week's bonuses are done.";
// an upgrade costs carbs too (js/core/jobs.js)
en.gear.err.insufficient_carbs = 'Not enough carbs yet. Training earns them.'; Object.assign(en.jobs, { coins: 'coins', carbs: 'carbs' });
// the town round the gym (town-view.js)
en.scenery = { btn: 'Change scenery', title: 'Change scenery', ville: 'The Ville', greek: 'Greek harbour', 'ville-evening': 'The Ville at dusk', 'greek-evening': 'Greek harbour at dusk', 'ville-snow': 'The Ville in snow', 'greek-snow': 'Greek harbour in snow' };
en.town = { club: 'Club house', gear: 'Item shop', store: 'MOSKE store', van: 'Delivery van', build: 'Build', rebuild: 'Rebuild', takes: 'Takes {n} minutes', done: '{name} is ready', coins: 'coins' };
en.bl.queue = { title: 'Club queue', auto: 'Auto', size: '{n}v{n}', how: 'Auto races as many as call, up to 9. Clubs are matched on how their racers actually train, not on rank.' };
en.bl.err.owner = 'Only the club owner can change the queue.';
en.bl.rank = { pts: '{n} league points', next: '{n} to the next division' };
en.bl.board = { title: 'Boss board', how: 'This month\'s clubs that beat the bosses, by how much each racer won. The top clubs win special cosmetics. Boss races give no league points: only club against club does.', size: '{n}v{n}', mine: 'Your club: #{n} of {of}', none: 'No club has beaten the bosses this month yet.' };
en.club.cr.league = 'League';

en.cp.item.showcase = 'Trophy showcase';
en.baseShop.show = 'Show off';
en.cp.showcase = { title: 'Trophy showcase', about: 'Pick the {n} boss trophies people see on your showcase when they visit your base.', theirs: 'The boss trophies they have on show.', more: 'Upgrade the showcase for another slot (3 at most).', yours: 'Boss trophies', locked: 'Beat this boss in a club race', full: 'The showcase is full: it holds {n}. Take one off first.', remove: 'Take {name} off the showcase' };
en.flair = { title: 'Banner and crest frame', empty: 'You show no banner or frame yet.', how: 'The top 3 clubs on the monthly boss board win a banner and a crest frame for every member. Others see the ones you pick on your profile.', banner: 'Banner', frame: 'Crest frame', none: 'None', place: '{n}. place', failed: 'That did not save. Try again.', aria: 'Boss board banner: place {banner}. Crest frame: place {frame}.' };
en.testLevels.group.show = 'Showcase';
// the four 1v1 ladders (0078)
Object.assign(en.ranked, { pts: '{n} pts', ladder: { best: 'Your one best workout in {h} hours counts: the longest, or the fastest.', tri: 'Triathlon: {h} hours, and every swim, ride and run counts, in points (1 km run = 3 km ride = 333 m swim).', also: 'Also searching: {list}' } });
en.ranked.kind.best = 'Longest workout';
en.ranked.ladderName = { run: 'Run', bike: 'Bike', swim: 'Swim', tri: 'Triathlon' };
// the 15 December rework: the club is the only base (js/app/clubs-view.js mountClubTab, battle-view.js lobby)
Object.assign(en.nav, { club: 'Club', ranks: 'Ranks' });
en.lobby = { coins: '{n} coins', pass: 'Battle pass', chest: { one: 'Open your chest', other: 'Open your {n} chests' }, closet: 'Your closet', friends: 'Friends', trophies: 'Trophies' };
en.club.room = { aria: 'The room of {name}. Tap for its members.', members: 'Members' };
en.guide.locked.club = '{name} opens once you’re in a club. Find one in the Club tab.';
en.guide.chests.lines = ['Your first workout is in! Every workout earns XP, coins and a reward chest.', 'Open chests for coins, kit and outfits. Bigger efforts drop better chests.', 'Now race someone: 1v1 is in the Battle tab.'];
en.guide.shop.lines = ['The shop is open: kit, outfits and gear for your athlete.', 'Try things on in the closet. What you wear shows in your club, on your profile and in every race.'];
en.guide.clubs = { name: 'Clubs', lines: ['This is the Club tab. A club is a team with its own club house.', 'Join one or start your own. Then you race other clubs together every weekend.'] };
en.guide.ranked.lines = ['This is Battle. 1v1 is you against one athlete of your rank.', 'Pick your sport, then train. Only the workout counts.', 'Win and you climb the ranks. Your trophies count for your club too.'];

// ---- profiles, boards, reports (social) ----
en.rankName = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', sapphire: 'Sapphire', ruby: 'Ruby', elite: 'Elite', pro: 'Pro', titan: 'Titan', moske: 'MOSKE', challenger: 'Challenger' };
en.prof = {
  title: 'Profile', bd: { 'club-hall': 'Club hall', 'track-dawn': 'Track at dawn', lockers: 'Locker room', 'pool-blue': 'Blue pool', velodrome: 'Velodrome', 'rain-city': 'Rainy city', 'mountain-pass': 'Mountain pass', 'snow-village': 'Snow village', 'boss-lair': 'Boss lair', 'titan-arena': 'Titan arena', 'moske-hall': 'MOSKE hall', 'challenger-peak': 'Challenger peak' },
  ribbon: { sky: 'Sky', pine: 'Pine', coral: 'Coral', plum: 'Plum' },
};
Object.assign(en.prof, {
  edit: 'Change your lobby', stageAria: '{name}, level {n}', lvl: 'Level {n}', unranked: 'Not ranked yet', addCountry: 'Add your country', prizeAlt: 'Boss board banner, place {n}',
  levels: 'Levels', toNext: '{n} XP to the next level', wins: 'Wins', races: 'Club races won', bosses: 'Bosses beaten', medals: 'Medals', cups: 'Boss trophies', noCups: 'Beat a boss with your club to win its trophy.',
  onlyYou: 'Only you see this', week: 'Your last 7 days', sessions: 'Workouts', time: 'Time',
  tab: { backdrop: 'Backdrop', platform: 'Platform', banner: 'Banner', prizes: 'Club prizes' },
  howCoins: '{n} coins', howRank: 'Reach {rank} in 1v1 to unlock it.', howBoss: 'Beat a boss with your club to unlock it.', poor: 'Not enough coins yet. Training earns them.', buyAria: 'Buy {name} for {n} coins', bought: '{name} is yours',
  country: 'Your country', countryNote: 'You choose it. It shows on your profile and puts you on your country’s board.', countrySearch: 'Search a country', countryNone: 'Show no country', noMatch: 'No country with that name.',
});
en.board = { players: 'Players', clubs: 'Clubs', club: 'Club', rank: 'Rank', points: 'Points', trophies: 'Trophies', whoAria: 'Who', whatAria: 'What', spanAria: 'Since when',
  who: { friends: 'Friends', club: 'Club', country: 'Country', global: 'World' }, what: { run: 'Run', bike: 'Bike', swim: 'Swim', tri: 'Tri' }, span: { week: 'This week', season: 'Season', all: 'All time' },
  change: 'Change', clubsTitle: 'The best clubs', clubsHow: 'Points come from weekend races against other clubs.', note: 'Levels count XP from training. The sports count 1v1 trophies.',
  signIn: 'Sign in to see where you stand.', needCountry: 'Pick your country to see its board. You can change it any time.', pickCountry: 'Pick your country', needClub: 'Join a club to see who leads it.', findClub: 'Find a club',
  more: 'Show more', noClubs: 'No clubs yet. Start the first one!', alone: 'Add friends to race them up this board.', emptySpan: 'Nobody has trained yet. Be the first!', emptyDuels: 'Nobody has raced here yet. Start a 1v1!',
  notOn: 'You’re not on this board yet. One workout puts you on it.', notOnDuels: 'You’re not on this board yet. Finish a 1v1 in this sport.', members: { one: '{n} member', other: '{n} members' } };
en.safety = { report: 'Report', block: 'Block', unblock: 'Unblock', reportName: 'Report {name}', why: 'What’s wrong?', note: 'Tell us more (if you want)', send: 'Send report', reportNote: 'We read every report. They won’t know it was you.',
  reason: { messages: 'Rude or unwanted messages', name: 'Offensive name', photo: 'Offensive photo', cheating: 'Cheating', other: 'Something else' }, reported: 'Thanks, we’ll look at it', tooMany: 'That’s a lot of reports for one day. Try again tomorrow.', failed: 'That didn’t work. Try again.',
  blockSure: 'Block {name}? You won’t see their messages, they can’t write to you, and you stop being friends.', blocked: '{name} is blocked', unblocked: '{name} is unblocked', isBlocked: 'You blocked {name}.', pickMessage: 'Report their last message' };
en.gear.err.lobby_locked = 'You haven’t unlocked that one yet.';
// the phone apps: Apple Health and Health Connect (js/app/health.js)
en.health = {
  ios: "Apple Health", android: "Health Connect", why: "Workouts your watch or phone recorded come in on their own when you open the game: type, time, distance and calories. Only for your journal and the game, never for ads.",
  connect: "Connect {app}", sync: "Sync now", off: "Stop reading", on: "Connected", proof: "Recorded by your device", bonus: "Recorded +10%",
  synced: "{n} new workouts", synced1: "1 new workout", none: "Nothing new in the last 7 days", failed: "Couldn't read {app}. Check its permissions in your phone's settings.", missing: "{app} isn't on this phone yet.",
};
// the Journal after the 15 December rework: the day's card, and what a workout did (js/app/after-view.js)
en.jh = { restOk: 'On plan', restTitle: 'Rest and recover', restSub: 'Rest is part of the plan. Your streak is safe.', restPast: 'Well rested', restPastSub: 'A planned rest day. Your streak carried on.',
  free: 'Open day', freeTitle: 'Nothing planned yet', freePast: 'No workout', freeToday: 'Train and your workout lands here by itself. Or plan one now.', freeLater: 'Plan a session for this day.', freeLaterShort: 'Nothing planned',
  loadGone: 'Workout details stay for 7 days, so we can’t compare older weeks.' };
en.after = { title: 'What your workout did', chests: '{n} chests', chestWaits: 'Waiting for you', chestDone: 'Opened', coins: '+{n} coins', clubShare: 'and {n} to your club', duel: '1v1 against {name}', duelNone: 'Your 1v1',
  race: 'Club race against {name}', raceNone: 'Your club race', boss: 'Boss fight with your club', counts: 'This workout counts', ahead: 'You’re ahead', behind: 'They’re ahead', none: 'No battle on', find: 'Find a 1v1 for your next workout' };
// the first run (js/app/welcome.js)
en.welcome = { aria: 'Welcome to Sprint Ville', fightT: 'Your training fights for you', fight: 'Every workout scores in your battles. No workout, no win.',
  sportT: 'What do you train?', sport: 'Pick one or more.', s: { run: 'Run', bike: 'Bike', pool: 'Swim', gym: 'Gym' },
  logT: 'Get your workouts in', stravaT: 'With Strava', strava: 'Runs, rides and swims come in by themselves and count in every battle.', account: 'Create your account', accountWhy: 'You need one to connect Strava.',
  handT: 'By hand', hand: 'Plan your week and log gym sessions in the Journal.',
  goT: 'Pick your first fight', duelT: '1v1', duel: 'You against one athlete of your rank.', clubT: 'Join a club', club: 'Race other clubs and fight bosses together.', journal: 'Open my Journal',
  start: 'Let’s go', next: 'Next', later: 'Later', skip: 'Skip', back: 'Back', step: 'Step {n} of {of}' };
// words left over from the old game (own base, workshop, carbs), and workouts that come from any watch or phone
en.app.description = 'Sprint Ville: your training wins battles for you and your club.';
Object.assign(en.ui, { unlockRoom: en.ui.unlockMore });
Object.assign(en.gear, { invNoFuel: 'No fuel yet. Reward chests hold bottles.', fuelNote: 'One on at a time. A gel boosts your next workout, whenever it comes in; food boosts every session for a few hours.' });
en.gear.res.aria = '{coins} coins, stores up to {cap}';
Object.assign(en.gear.err, { unknown_item: 'That item isn’t in the shop.' });
en.boot = { loading: 'Opening the doors…', lite: 'Your last visit closed itself, so the room loads in light mode for a few days.' };
en.gameSet.musicNote = 'Background music';
en.baseShop.inStash = 'It’s in your inventory.';
Object.assign(en.coach, { verified: 'Recorded. That one counts. Recover well.', markedDone: 'Marked done. Record the next one with your watch or Strava to make it count.', default: 'Quests complete when your recorded workout comes in.' });
en.coach.moment.stravaNudge = 'Connect Strava. Recorded workouts earn XP and clear quests.';
en.xp.reason.proof = 'Not counted: record it with your watch, phone or Strava to earn XP.';
en.feat.ui.honest = 'Only recorded workouts count, never typed in or on a machine (lifts: logged in the app, with the gym check-in). Impossible numbers are ignored quietly.';
en.guide.journal.lines = ['Welcome! This is your Journal: your week, your workouts and what they won.', 'Events, at the top, has races you run where you live.'];
for (const id of ['base', 'siege', 'shop']) delete en.guide[id];
en.cp.vpAria = 'The room. Drag to look around, pinch or use the buttons to zoom. Tap something to use it.';
en.cp.display.about = 'Pick the {n} trophies people see.';
en.cp.showcase.about = 'Pick the {n} boss trophies people see.';
// ---- the club race, version 3: km (race-view.js, race-intro.js, race-replay.js, race-howto.js, race-tutorial.js, battle-view.js) ----
en.rc = {
  day: { thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' }, week: { call: 'Call', go: 'Start', race: 'Race', finish: 'Finish' },
  time: { dh: '{d} d {h} h', h: '{h} h', m: '{m} min' },
  sport: { run: 'Run', bike: 'Bike', swim: 'Swim', tri: 'Triathlon' }, queueName: '{sport} {n}v{n}', oldRace: 'Club race {n}v{n}', vsBosses: 'vs bosses',
  line: { left: '{t} left.', count: 'Counting the last workouts.', ready: 'The calls are in. The race starts in {t}.',
    lead: { us: 'You lead by {n}.', them: 'They lead by {n}.', tie: 'All level.' }, won: { us: 'You won by {n}!', them: 'They won by {n}.', tie: 'A tie.' },
    tri: { us: 'You hold {n} sports to {m}.', them: 'They hold {n} sports to {m}.', tie: 'All level.' }, triLevel: { us: '{n} sports each, but your lead is bigger.', them: '{n} sports each, but their lead is bigger.', tie: 'All level.' },
    triWon: { us: 'You won {n} sports to {m}!', them: 'They won {n} sports to {m}.', tie: 'A tie.' }, triWonLevel: { us: '{n} sports each. Your lead was bigger: you won!', them: '{n} sports each. Their lead was bigger: they won.', tie: 'A tie.' } },
  sportsHeld: 'sports', held: { us: 'You lead', them: 'They lead', tie: 'Level' }, calledTogether: 'Called together', trained: 'Trained {n}', tactics: 'tactics',
  hidden: { sunday: 'Their last hours are hidden. Last seen {t}.', fog: 'They hide in a fog bomb. Last seen {t}.' },
  part: { title: 'Your part', called: 'Called', done: 'Done', togo: 'To go', made: 'Call made' }, bonus: '+{n}%',
  counts: { run: 'You ran {did} km: it counts as {n}.', bike: 'You rode {did} km: it counts as {n}.', swim: 'You swam {did} km: it counts as {n}.', pts: '{did}: {n}' },
  room: '{n} more still count ({max} a person).', full: 'You\'ve reached the cap: {max} a person.', extra: 'Also counts for your club: {list}.',
  doubted: '{name} put a banana in front of you. Miss your call and you lose {n}%.', gelled: 'A teammate gave you a gel: +{n}% if you make your call.', boxHow: 'Your first km open your box.',
  end: { made: 'You made your call: +{n}% km.', jump: 'You made your call over a banana: +{n}% km.', slip: 'You missed your call and slipped on a banana: −{n}% km.', missed: 'You missed your call. Your km still counted.' },
  calls: 'Calls', ofCall: 'of {n}', calledDone: 'Called {called}, done {done}', uncalled: 'not called, still counts', poker: 'Poker face: call hidden. Done {done}.',
  nudge: 'Nudge', nudged: 'Nudged', react: 'React', recalled: '{name} changed their call to {n}',
  watch: 'Spectate the race', watchEnd: 'Watch the race again',
  happened: 'What happened', nothing: 'Nobody has trained yet. The first km show up here.', replay: 'Watch the 3D replay', swaps: 'Lead changes: {n}', chartAria: 'Your club {us}, the other club {them}. Lead changes: {n}.',
  story: { made: '{name} made their call: +{n}%', madeYou: 'You made your call: +{n}%', jump: '{name} jumped a banana: +{n}%', jumpYou: 'You jumped a banana: +{n}%', slip: '{name} slipped on a banana: −{n}%', slipYou: 'You slipped on a banana: −{n}%',
    banana: '{name} has a banana waiting: −{n}% if they miss', bananaYou: 'A banana waits for you: −{n}% if you miss', swap: { us: 'You took the lead on {day}', them: 'They took the lead on {day}' } },
  weekend: 'This weekend', rule: { one: 'More km wins.', tri: 'Win two of three: swim, bike, run.' }, foeBoss: 'Against the bosses.', record: 'Your club\'s record', wl: '{w}–{l}', best: 'Speciality',
  change: 'Change the race', queue: 'What do you race?', foe: { club: 'Another club', boss: 'Bosses' }, queueWarn: 'Another sport: calls that don\'t fit are dropped, and those members are told.', keep: 'Cancel', save: 'Save',
  yourCall: 'Your call', callOne: { run: 'How far will you run?', bike: 'How far will you ride?', swim: 'How far will you swim?' }, callTri: 'Call your km', callTriHow: 'One sport is enough.', lock: 'Friday to Sunday. Calls lock in {t}.',
  deal: 'Make your call and your km count {n}% more.', secret: 'Secret until the calls lock, in {t}.',
  whosIn: 'Who\'s in', few: 'With fewer than 3 you race bosses.', lessThan: 'As it stands you race {n}v{n}.', fullTeam: 'Full team. Anyone else is a reserve.', hasCalled: 'Called', notYet: 'Not yet',
  past: 'Last races', res: { us: 'Won', them: 'Lost', tie: 'Tie' }, boardHow: 'This month\'s clubs that beat the bosses, by how far. The top clubs win special cosmetics. Only club against club gives league points.',
  offline: 'We couldn\'t load the race.', sitOut: 'Your club didn\'t call this weekend. The next call is on Thursday.',
  next: { lock: 'Lock the calls', go: 'Start the race', sunday: 'On to Sunday', yes: 'Yes, all of it', no: 'No, I missed' },
  intro: { ready: 'The calls are in', race: 'Go!', tap: 'Tap to skip' },
  film: { first: { us: 'You go in front', them: 'They go in front' }, lead: { us: 'You take the lead!', them: 'They take the lead' }, swap: { us: '{sport}: you take it!', them: '{sport}: they take it' }, now: { us: 'You\'re in front', them: 'They\'re in front', tie: 'All level' } },
  how: { title: 'The club race', note: 'Your club against another, every weekend. More km wins.',
    steps: [{ t: 'Call', d: 'Thursday: say how many km you\'ll do.' }, { t: 'Train', d: 'Friday to Sunday: every km counts for your club.' }, { t: 'Play', d: 'Your first km open a box. Play its card.' }, { t: 'Win', d: 'Sunday night: more km wins. Triathlon: two of three sports.' }],
    made: 'Call made', slip: 'Slip', lead: 'You lead',
    fine: ['Each person counts up to 30 km running, 90 km riding and 10 km swimming.', 'Km are rounded up: whole km, swimming to half a km. Nobody sees your time, pace, route or heart rate.', 'Make your call: +10% of your km. Miss it and you lose nothing, unless a banana lies in front of you: −20%.',
      'Cards and calls together move a club by 15% at most, 30% against the bosses.', 'Triathlon with one sport each and one level: the bigger lead, in percent, wins.', 'Your lowest call is about 90% of last week\'s pace in that sport.',
      'Calls lock on Thursday at 20:00 UTC. The race runs from Friday 00:00 to Sunday 20:00 UTC. From Sunday 12:00 you don\'t see their new km.', 'No club of your size and level? You race a team of bosses.', 'Win and you get 150 coins if you trained. Making your call is 50 more.'] },
  tab: { wait: 'Call open', called: 'Called', ready: 'Starts soon', up: 'Leading', down: 'Behind', level: 'Level', won: 'Won', lost: 'Lost', tie: 'Tie', live: 'Live' },
  boss: { title: 'Race the bosses', what: 'The same club race, against a team of bosses. They\'re set to your club\'s level.', when: 'You get them when no club fits yours, or when your owner picks them.', cards: 'Against bosses, tactics count double: up to 30%.', trophy: 'Beat them for trophies and a place on the boss board.',
    on: 'Your club races the bosses this weekend.', off: 'Your club looks for another club.', pick: 'Race the bosses', unpick: 'Race another club', owner: 'Your club\'s owner picks the rival.', open: 'Open the race', now: 'On now' },
};
en.battle = { duel: '1v1', war: 'Club race', siege: 'Boss' };
Object.assign(en.bl, { title: 'Club race', secret: 'Secret until the calls lock.' });
Object.assign(en.bl.what, { banana: 'For a rival you think will miss: −20% of their km. If they make it, they get 10% more.', gel: 'For a teammate you think will make it: 5% more km.', fog: "Your club's km vanish from the other club for 12 h, then land at once.",
  buddy: 'You and a teammate both train within 3 h of each other: +5% of your km each.', mark: 'Pick a rival. Out-train them by the end: +10% of your km.' });
Object.assign(en.bl.err, { nudged: 'They were nudged a moment ago.', closed: 'Too late for that now.', owner: 'Only the club owner can change the race.' });
en.raceTut = { title: 'Club race tutorial', skip: 'Skip tutorial', again: 'Play the tutorial',
  hello: { t: 'The club race', d: 'Your club against another, every weekend. More km wins. Let\'s run one through in a minute.' }, sport: { t: 'One sport a weekend', d: 'Your club races run, bike, swim or triathlon. Everyone trains for the same score.' },
  call: { t: 'Thursday: call your km', d: 'Say what you\'ll do from Friday to Sunday. Pick a number you can really make.' }, sealed: { t: 'Called', d: 'Make it and your km count 10% more. Next locks the calls.' },
  board: { t: 'The scoreboard', d: 'Who\'s winning, in one look: more blue in the bar means you lead.' }, part: { t: 'Your part', d: 'What you called, what you\'ve done and what\'s left. Your real workouts fill it.' },
  box: { t: 'Open your box', d: 'Your first km open it. Play one card: a banana for a rival, a gel for a teammate.' }, team: { t: 'Your team', d: 'Everyone\'s call and km. Nudge whoever is behind.' },
  sunday: { t: 'Sunday', d: 'In the last hours you don\'t see their new km. Next takes you there.' }, ask: { t: 'Did you make it?', d: 'In a real race your workouts answer this. Here you choose.' },
  result: { t: 'The result', d: 'More km wins. Cards and calls move a club by 15% at most.' }, bye: { t: 'You\'re ready!', d: 'Call on Thursday, train at the weekend, and watch for bananas.' } };
Object.assign(en.rh.beat, { banana: ['Throw a banana under a rival you think will miss.', 'They miss their call: they slip, −20% km.', 'They make it: they jump it, +10% km.'], buddy: ['You and a teammate train within 3 h of each other.', 'You both get +5% of your km.'], mark: ['Mark a rival.', 'Out-train them by the end: +10% of your km.'] });
Object.assign(en.ranked.st, { upBy: 'You lead by {n}', downBy: '{name} leads by {n}', upBit: 'You\'re just ahead', downBit: '{name} is just ahead' });
en.raceTut.go = 'Let’s race';
en.rh.more = 'More rules';
// ---- the club's base (js/app/club-base-view.js, club-social-view.js, chess-view.js; 0083) ----
en.floorPaint.layer.items = 'Items';
Object.assign(en.cp.item, { 'mission-board-locker': 'Whiteboard' });
Object.assign(en.bottle['recovery-mix'], { does: 'Every workout gives 20% more XP for 24 hours.', effect: '+20% XP · 24 h', drunk: '+20% XP for 24 hours!' });
Object.assign(en.bottle['build-brew'], { does: 'Every workout gives 30% more XP for 24 hours.', effect: '+30% XP · 24 h', blurb: 'Strong, dark and a little bitter. Big days start here.', drunk: '+30% XP for 24 hours!' });
delete en.bottle.why.idle; delete en.bottle.whyLong.idle;
en.gear.fuel['recovery-mix'] = { name: 'Recovery Mix', blurb: 'Short, insulated and ice cold. Back on your feet in one gulp.' };
en.gear.fuel['build-brew'] = { name: 'Build Brew', blurb: 'Strong, dark and a little bitter. Big days start here.' };
Object.assign(en.club.err, { not_leader: 'Only leaders and co-leaders can do that.', bad_amount: 'Pick an amount first.', give_week: 'You’ve given the most you can this week.', bank_low: 'The club bank hasn’t got enough coins yet.',
  unknown_item: 'The shop doesn’t sell that.', owned: 'The club has that already.', level_low: 'The club’s level isn’t high enough yet.', top: 'Your club is at the top level.', closed_floor: 'That part of the floor isn’t open yet.', not_owned: 'The club doesn’t have that yet.',
  buff_on: 'One is still working.', buff_week: 'That was your last one this week.', saved_full: 'Your list is full. Take a club off it first.', note_empty: 'Write something first.', note_long: 'That’s too long for a note.', slow_down: 'Easy: wait a moment and try again.',
  not_in_club: 'They’re not in your club any more.', chess_on: 'You two have a game going already.', not_turn: 'It isn’t your turn.', bad_move: 'That move didn’t go through. Try again.', not_yet: 'Not yet: they have three days to move.' });
en.clubBase = {
  edit: 'Edit layout', editHow: 'Tap one to put it in the room, then drag it where you want it.', editNone: 'Everything the club has is out. Buy more in the shop.',
  ago: { now: 'just now', m: '{n} min ago', h: '{n} h ago', d: '{n} d ago' },
  bank: { title: 'Club bank', aria: 'Club bank: {n} coins', share: '{pct}% of what everyone earns lands here by itself. This week: {n}.', give: 'Give coins', giveBtn: 'Give {n}', have: 'You have {n}. You can give {left} more this week.', full: 'You’ve given the most you can this week. Thank you!', thanks: 'Thanks! {n} coins for the club.',
    givers: 'Top givers', week: 'This week', all: 'All time', noGivers: 'Nobody has given yet. Be the first.', recent: 'In and out', nothing: 'Nothing yet.', gave: '{name} gave', level: 'Club level {n}' },
  level: { title: 'Club level', opens: 'Level {n} opens', size: 'A bigger floor: {n} × {n} tiles', walls: 'New walls and better machines', free: 'comes with it', of: '{n} of {of} coins', up: 'Go to level {n}', leaders: 'A leader or co-leader can raise the level.', top: 'Level 10: your club has it all.', done: 'Your club is level {n}!' },
  shop: { title: 'Club shop', machines: 'Machines', lounge: 'Lounge', decor: 'Decor', floors: 'Floors', owned: 'In the club', leaders: 'Leaders and co-leaders buy with the club bank.', buyAria: 'Buy {name} for {n} coins', got: '{name} is yours. Put it down with Edit layout.', gotFloor: '{name}: paint it with Edit layout.' },
  buff: { how: 'Drink one and every km you do counts a little more in races, until it wears off.', km: 'per km in races · {n} h', week: '{n} of {of} this week.', one: 'One at a time: have the next when this wears off.', total: 'Working now: {pct} per km.', on: '{pct} per km for {n} hours', h: '{n} h left', m: '{n} min left',
    name: { 'gel-honey': 'Honey gel', 'gel-beet': 'Beet gel', 'gel-race': 'Race gel', 'coffee-espresso': 'Espresso', 'coffee-flat-white': 'Flat white', 'coffee-cold-brew': 'Cold brew' } },
  bag: { title: 'Your things', closet: 'Outfits and kit', items: 'Gels, bottles and gear' },
  visit: { title: 'Club', about: 'About {name}', home: 'My club', go: 'Visit', private: 'Private club: members only.', save: 'Save club', unsave: 'Saved', saved: '{name} is on your list', unsaved: '{name} is off your list', list: 'Saved clubs', friend: 'Friend' },
  board: { title: 'Whiteboard', ph: 'Leave a note for the club', pin: 'Pin to the top', add: 'Put it up', none: 'The board is clean. Write the first note.', remove: 'Take this note down', report: 'Report this note', reportSure: 'Report this note? You won’t see it any more and we’ll look at it.', reported: 'Thanks, we’ll look at it.' },
  say: { title: 'Say something', q1: 'Nice work!', q2: 'Who’s training today?', q3: 'Let’s go!', q4: 'Good luck!', q5: 'Rest day', q6: 'Fancy a game of chess?', ph: 'Say it to the club', send: 'Say it', note: 'It shows over your head for a moment and stays in the club chat.' },
  start: { title: 'False start', go: 'Tap to start', how: 'Three red lights, then green. Tap on green.', wait: 'Wait…', now: 'GO!', false: 'False start!', again: 'Tap to go again', best: 'Fastest today', none: 'Nobody has run it today.' },
  chess: { title: 'Chess', new: 'New game', who: 'Play with', vs: 'You and {name}', none: 'No games yet. Ask a clubmate.', slow: 'No rush: make your move whenever you like. After three days without one, you can claim the win.',
    yours: 'Your move', theirs: 'Waiting for {name}', watch: 'Their game, you’re watching', check: 'Check! Your move', turnTag: 'Your move', promo: 'Your pawn becomes', resign: 'Resign', resignSure: 'Give up this game?', askDraw: 'Offer a draw', takeDraw: 'Take the draw', offered: 'You offered {name} a draw.', time: 'Claim the win',
    won: 'You won: {why}', lost: 'You lost: {why}', draw: 'Draw: {why}', wonBy: '{name} won: {why}', white: 'white', black: 'black',
    how: { mate: 'checkmate', stalemate: 'stalemate', resign: 'gave up', agreed: 'agreed', time: 'out of time', repetition: 'same position three times', fifty: 'fifty quiet moves', material: 'not enough pieces' },
    man: { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' } },
};

// 16 Dec: a workout counts when it was recorded, whoever recorded it (0085); no builders, no base of your own
Object.assign(en.ch, { ruleLine: '{what}, {when}, recorded workouts only · {pay}' });
Object.assign(en.chx, { honest: 'Coins only, never bought or cashed out. Only recorded workouts count, never on a planned rest day, never gym.' });
Object.assign(en.chx.term, { strava: 'Only workouts recorded with a watch, a phone or Strava count: never typed in by hand, never on a planned rest day, never gym.' });
Object.assign(en.chx.err, { verified: 'Staking needs 6 recorded workouts in the last 30 days.' });
Object.assign(en.ranked, { honest: 'Only recorded workouts count: the XP they earn, or the days you train. Every workout counts at the same intensity. No boosts, no gear.' });
Object.assign(en.ranked.rule.strava, { d: 'From your recorded workouts.' });
Object.assign(en.ranked.fine, { times: 'A run\'s fastest stretch over the distance counts, as your watch or Strava measured it. The bonus needs a rival who trained too.' });
Object.assign(en.ranked.no, { verified: 'You can bet after 6 recorded workouts in 30 days. Find match is open to you now.' });
Object.assign(en.ui.wd, { stravaBonus: 'Recorded +10%' }); Object.assign(en.xp, { verified: 'Recorded workout: +10% XP' });
Object.assign(en.gear, { invNoStash: 'Nothing here yet. Chests and the shop fill it up.' });
Object.assign(en.loop.base, { back: 'Go to your club' });
Object.assign(en.drill.away, { swim: 'Your athlete is swimming in the club', bike: 'Your athlete is riding in the club', run: 'Your athlete is running in the club' });
en.club.invite = { t: 'Train as a team', d: 'A club house you build together, a race against another club every weekend.', btn: 'Sign in to find a club' };
